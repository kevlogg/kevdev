import { NextResponse } from 'next/server'
import { getMercadoPagoAccessToken, paymentClient, verifyMercadoPagoSignature } from '@/lib/mercadopago'
import { getMpRejectionReason } from '@/lib/mp-status'
import { sendVaultAccessEmail } from '@/lib/resend'
import { mercadopagoWebhookPayloadSchema } from '@/schemas/mercadopago'
import { checkOrderExists, createOrderRecord } from '@/lib/dal/orders'
import { updateUserPurchaseHistory } from '@/lib/dal/users'
import {
  collection,
  getDocs,
  addDoc,
  doc,
  updateDoc,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore'
import { db, ensureServerAuth } from '@/lib/firebase'
import type { Cliente } from '@/lib/firestore'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  try {
    const url = new URL(req.url)
    const rawBody = await req.json().catch(() => ({}))
    const parsedPayload = mercadopagoWebhookPayloadSchema.safeParse(rawBody)

    const body = parsedPayload.success ? parsedPayload.data : {}

    // 1. Extract data ID from body or query param
    const dataId =
      body?.data?.id ||
      body?.id ||
      url.searchParams.get('data.id') ||
      url.searchParams.get('id')

    if (!dataId) {
      return NextResponse.json({ status: 'ignored', reason: 'No data.id present in webhook payload' }, { status: 200 })
    }

    // 2. Validate HMAC Cryptographic Signature
    const signatureHeader = req.headers.get('x-signature')
    const requestIdHeader = req.headers.get('x-request-id')

    const isValidSignature = verifyMercadoPagoSignature({
      signatureHeader,
      requestIdHeader,
      dataId: String(dataId),
    })

    if (!isValidSignature) {
      console.warn(`[MercadoPago Webhook] Invalid or unconfigured signature for data.id: ${dataId}. Proceeding with server-side API verification.`)
    }

    // Filter event type
    const eventType = String(body.type || body.action || url.searchParams.get('type') || '')

    // Handle preapproval (subscription activation/update) webhooks
    if (eventType.includes('preapproval')) {
      const mpAccessToken = getMercadoPagoAccessToken()
      if (!mpAccessToken) {
        return NextResponse.json({ status: 'ignored', reason: 'MP_ACCESS_TOKEN not configured' }, { status: 200 })
      }
      try {
        const preRes = await fetch(
          `https://api.mercadopago.com/preapproval/${encodeURIComponent(String(dataId))}`,
          {
            headers: { Authorization: `Bearer ${mpAccessToken}` },
            cache: 'no-store',
          }
        )
        if (!preRes.ok) {
          return NextResponse.json({ status: 'ignored', reason: `Preapproval fetch failed (${preRes.status})` }, { status: 200 })
        }
        const sub = (await preRes.json()) as Record<string, unknown>
        if (sub.status !== 'authorized') {
          return NextResponse.json({ status: 'ignored', preapprovalStatus: sub.status }, { status: 200 })
        }

        await ensureServerAuth()
        const clisSnap = await getDocs(collection(db, 'clientes'))
        const clientes: Cliente[] = clisSnap.docs.map(d => ({ id: d.id, ...d.data() } as Cliente))
        const fullSearchText = `${sub.reason || ''} ${sub.back_url || ''} ${sub.external_reference || ''} ${sub.payer_first_name || ''} ${sub.payer_last_name || ''} ${sub.payer_email || ''} ${sub.id || ''}`
        const matched = matchClienteForMercadoPago(clientes, {
          text: fullSearchText,
          extRef: String(sub.external_reference || ''),
          subscriptionId: String(sub.id || ''),
        })

        if (!matched || !matched.id) {
          return NextResponse.json({ status: 'ignored', reason: 'No matching client for preapproval' }, { status: 200 })
        }

        await updateDoc(doc(db, 'clientes', matched.id), {
          metodoCobro: 'MP_SUSCRIPCION',
          mpPreapprovalId: String(sub.id),
          actualizadoEn: serverTimestamp(),
        })

        return NextResponse.json({
          status: 'success',
          type: 'client_preapproval',
          preapprovalId: String(sub.id),
          clienteId: matched.id,
        }, { status: 200 })
      } catch (err) {
        console.error('[MercadoPago Webhook] Error processing preapproval:', err)
        return NextResponse.json({ status: 'ignored', reason: 'Error processing preapproval' }, { status: 200 })
      }
    }

    // Resolve authorized_payment webhook to underlying payment ID
    let resolvedDataId = String(dataId)
    if (eventType.includes('authorized_payment')) {
      const mpAccessToken = getMercadoPagoAccessToken()
      if (!mpAccessToken) {
        return NextResponse.json({ status: 'ignored', reason: 'MP_ACCESS_TOKEN not configured' }, { status: 200 })
      }
      try {
        const authPayRes = await fetch(
          `https://api.mercadopago.com/authorized_payments/${encodeURIComponent(String(dataId))}`,
          {
            headers: { Authorization: `Bearer ${mpAccessToken}` },
            cache: 'no-store',
          }
        )
        if (!authPayRes.ok) {
          return NextResponse.json({ status: 'ignored', reason: `authorized_payment fetch failed (${authPayRes.status})` }, { status: 200 })
        }
        const authPayment = (await authPayRes.json()) as { payment?: { id?: string | number } }
        const resolvedPaymentId = authPayment?.payment?.id ? String(authPayment.payment.id) : ''
        if (!resolvedPaymentId) {
          return NextResponse.json({ status: 'ignored', reason: 'authorized_payment without payment.id' }, { status: 200 })
        }
        resolvedDataId = resolvedPaymentId
      } catch (err) {
        console.error('[MercadoPago Webhook] Error resolving authorized_payment:', err)
        return NextResponse.json({ status: 'ignored', reason: 'Error resolving authorized_payment' }, { status: 200 })
      }
    } else if (eventType && !eventType.includes('payment')) {
      return NextResponse.json({ status: 'ignored', reason: `Event type ${eventType} ignored` }, { status: 200 })
    }

    // 3. Query real payment status from Mercado Pago API
    const paymentId = resolvedDataId
    let payment: Record<string, unknown> | null = null

    try {
      payment = (await paymentClient.get({ id: paymentId })) as unknown as Record<string, unknown>
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Error desconocido'
      console.error(`[MercadoPago Webhook] Error fetching payment ID ${paymentId}:`, err)
      return NextResponse.json({ error: `No se pudo obtener el pago de Mercado Pago: ${errorMessage}` }, { status: 500 })
    }

    if (!payment || (payment.status !== 'approved' && payment.status !== 'rejected')) {
      console.log(`[MercadoPago Webhook] Payment ${paymentId} status is '${payment?.status}'. No action required.`)
      return NextResponse.json({ status: 'received', paymentStatus: payment?.status }, { status: 200 })
    }

    // 3.1 Check if this payment corresponds to a KevDev Client Subscription
    const clientProcessed = await processClientSubscriptionPayment(payment, paymentId)
    if (clientProcessed) {
      return NextResponse.json({
        status: 'success',
        type: 'client_subscription',
        paymentStatus: payment.status,
        message: payment.status === 'rejected'
          ? 'Intento de cobro rechazado registrado en KevDev.'
          : 'Pago de suscripción de cliente registrado con éxito en KevDev.',
        paymentId,
      }, { status: 200 })
    }

    if (payment.status !== 'approved') {
      console.log(`[MercadoPago Webhook] Payment ${paymentId} status is '${payment.status}'. No action required.`)
      return NextResponse.json({ status: 'received', paymentStatus: payment.status }, { status: 200 })
    }

    // 4. Idempotency Check using DAL
    const isAlreadyProcessed = await checkOrderExists(paymentId)
    if (isAlreadyProcessed) {
      console.log(`[MercadoPago Webhook] Order ${paymentId} already processed (idempotency hit).`)
      return NextResponse.json({ status: 'already_processed', message: 'Orden ya fue registrada previamente.' }, { status: 200 })
    }

    // 5. Extract payment details & order bump info
    const metadata = (payment.metadata || {}) as Record<string, unknown>
    const payer = (payment.payer || {}) as Record<string, unknown>
    const additionalInfo = (payment.additional_info || {}) as Record<string, unknown>
    const items = (additionalInfo.items || []) as Array<Record<string, unknown>>

    const customerEmail = String(
      metadata.customer_email ||
      payer.email ||
      ''
    ).trim().toLowerCase()

    const hasOrderBump = Boolean(
      metadata.include_bump ||
      items.some((it) => it.id === 'bump-15-blueprints-json')
    )

    const amountPaid = Number(payment.transaction_amount || 0)

    // Determine Base URL
    const hostHeader = req.headers.get('host')
    const protoHeader = req.headers.get('x-forwarded-proto') || 'https'
    const fallbackBase = process.env.NEXT_PUBLIC_BASE_URL || 'https://kevdev.com'
    let baseUrl = fallbackBase
    if (hostHeader) {
      const scheme = hostHeader.includes('localhost') ? 'http' : protoHeader
      baseUrl = `${scheme}://${hostHeader}`
    }

    const accessUrl = `${baseUrl}/vault/whatsapp-closer/access`
    const notebookUrl =
      process.env.NOTEBOOKLM_PUBLIC_URL ||
      'https://notebooklm.google.com/notebook/whatsapp-closer-tutor-demo'

    // 6. Save Order to Firestore via DAL
    await createOrderRecord({
      paymentId,
      customerEmail,
      amountPaid,
      hasOrderBump,
      product: 'whatsapp-ai-closer',
      paymentMethod: String(payment.payment_method_id || 'mercadopago'),
      externalReference: String(payment.external_reference || ''),
    })

    // 7. Register/Update User in Firestore via DAL
    if (customerEmail) {
      await updateUserPurchaseHistory({
        email: customerEmail,
        product: 'whatsapp-ai-closer',
        hasOrderBump,
        transactionId: paymentId,
        amount: amountPaid,
      })
    }

    // 8. Trigger Transactional Email via Resend
    if (customerEmail) {
      await sendVaultAccessEmail({
        email: customerEmail,
        amountPaid,
        hasOrderBump,
        accessUrl,
        notebookUrl,
        transactionId: paymentId,
      })
    }

    return NextResponse.json(
      {
        status: 'success',
        message: 'Orden registrada y correo de acceso enviado con éxito.',
        transactionId: paymentId,
      },
      { status: 200 }
    )
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Error interno al procesar el webhook.'
    console.error('[API /api/webhooks/mercadopago Error]:', error)
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    )
  }
}

function normalizeSearchToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '')
}

function extractDomainSlug(url: string): string {
  return (url || '')
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/^www\./, '')
    .split('.')[0]
}

function matchClienteForMercadoPago(
  clientes: Cliente[],
  opts: { text: string; extRef?: string; subscriptionId?: string }
): Cliente | undefined {
  const fullSearch = (opts.text || '').toLowerCase()
  const fullSearchNorm = normalizeSearchToken(fullSearch)
  const extRefLower = (opts.extRef || '').toLowerCase()
  const extRefNorm = normalizeSearchToken(extRefLower)
  const subscriptionId = (opts.subscriptionId || '').trim()

  return clientes.find(c => {
    // 1. Coincidencia directa e infalible por ID de suscripción única de Mercado Pago
    if (c.mpPreapprovalId && subscriptionId && c.mpPreapprovalId.toLowerCase() === subscriptionId.toLowerCase()) {
      return true
    }
    if (c.mpPreapprovalId && fullSearch.includes(c.mpPreapprovalId.toLowerCase())) {
      return true
    }

    // 2. Coincidencia por external reference
    const cName = (c.nombre || '').toLowerCase().trim()
    const cNameNorm = normalizeSearchToken(cName)
    const cUrl = extractDomainSlug(c.url || '')
    const cUrlNorm = normalizeSearchToken(cUrl)

    if (extRefLower && cNameNorm && extRefNorm.includes(cNameNorm)) return true
    if (extRefLower && cUrl && (extRefLower.includes(cUrl) || (cUrlNorm && extRefNorm.includes(cUrlNorm)))) return true

    // 3. Coincidencia por nombre o dominio en la descripción de la suscripción
    if (cName && cName.length >= 3 && (fullSearch.includes(cName) || (cNameNorm.length >= 3 && fullSearchNorm.includes(cNameNorm)))) return true
    if (cUrl && cUrl.length >= 4 && (fullSearch.includes(cUrl) || (cUrlNorm.length >= 4 && fullSearchNorm.includes(cUrlNorm)))) return true

    return false
  })
}

/**
 * Detecta y procesa automáticamente cobros de suscripción o mantenimiento de clientes KevDev
 */
async function processClientSubscriptionPayment(
  payment: Record<string, unknown>,
  paymentId: string
): Promise<boolean> {
  const desc = String(payment.description || '')
  const extRef = String(payment.external_reference || '')
  const payer = (payment.payer || {}) as Record<string, unknown>
  const payerEmail = String(payer.email || '')
  const poi = (payment.point_of_interaction || {}) as Record<string, unknown>
  const txData = (poi.transaction_data || {}) as Record<string, unknown>
  const subscriptionId = String(txData.subscription_id || '')
  const fullSearch = `${desc} ${extRef} ${payerEmail} ${subscriptionId}`

  // Descartar compras de productos del Vault (infoproductos)
  if (desc.includes('WhatsApp AI Closer') || desc.includes('Blueprints') || extRef.startsWith('VAULT-')) {
    return false
  }

  try {
    await ensureServerAuth()
    const clisSnap = await getDocs(collection(db, 'clientes'))
    const clientes: Cliente[] = clisSnap.docs.map(d => ({ id: d.id, ...d.data() } as Cliente))

    // Buscar coincidencia con algún cliente de KevDev con jerarquía estricta
    const matched = matchClienteForMercadoPago(clientes, {
      text: fullSearch,
      extRef,
      subscriptionId,
    })

    if (!matched || !matched.id) return false

    const isApproved = payment.status === 'approved'
    const isRejected = payment.status === 'rejected'
    const statusDetail = String(payment.status_detail || '')
    const motivoRechazo = isRejected ? getMpRejectionReason(statusDetail, String(payment.status || '')) : ''

    const fechaPago = String(payment.date_approved || payment.date_created || new Date().toISOString()).split('T')[0]
    const monto = Number(payment.transaction_amount) || 0

    // Comprobar idempotencia: si ya existe en historialPagos, no duplicar
    const dupQuery = query(
      collection(db, 'historialPagos'),
      where('referencia', '==', String(paymentId))
    )
    const dupSnap = await getDocs(dupQuery)

    const subscriptionFields = subscriptionId ? { mpPreapprovalId: subscriptionId } : {}

    if (dupSnap.empty) {
      await addDoc(collection(db, 'historialPagos'), {
        clienteId: matched.id,
        monto,
        fecha: fechaPago,
        concepto: desc || (isRejected ? 'Cuota Mensual (Intento rechazado)' : 'Cuota Mensual (Suscripción Mercado Pago)'),
        medioPago: 'MercadoPago',
        metodo: 'pasarela',
        referencia: String(paymentId),
        confirmado: isApproved,
        estado: isApproved ? 'approved' : 'rejected',
        ...(isRejected ? { statusDetail, motivoRechazo } : {}),
        origen: 'WEBHOOK',
        creadoEn: serverTimestamp(),
      })

      if (isApproved) {
        await updateDoc(doc(db, 'clientes', matched.id), {
          estadoPago: 'AL_DIA',
          metodoCobro: 'MP_SUSCRIPCION',
          ultimoPago: fechaPago,
          ...subscriptionFields,
          actualizadoEn: serverTimestamp(),
        })
        console.log(`[MercadoPago Webhook] Cobro de suscripción registrado para ${matched.nombre} ($${monto})`)
      } else {
        await updateDoc(doc(db, 'clientes', matched.id), {
          ...(matched.estadoPago === 'AL_DIA' || !matched.estadoPago ? { estadoPago: 'PENDIENTE' } : {}),
          metodoCobro: 'MP_SUSCRIPCION',
          ...subscriptionFields,
          actualizadoEn: serverTimestamp(),
        })
        console.log(`[MercadoPago Webhook] Intento rechazado registrado para ${matched.nombre}: ${statusDetail || 'rejected'}`)
      }
    } else {
      const existingDoc = dupSnap.docs[0]
      const existingData = existingDoc.data()
      if (isApproved && existingData.estado === 'rejected') {
        await updateDoc(doc(db, 'historialPagos', existingDoc.id), {
          confirmado: true,
          estado: 'approved',
          statusDetail: '',
          motivoRechazo: '',
        })
        await updateDoc(doc(db, 'clientes', matched.id), {
          estadoPago: 'AL_DIA',
          metodoCobro: 'MP_SUSCRIPCION',
          ultimoPago: fechaPago,
          ...subscriptionFields,
          actualizadoEn: serverTimestamp(),
        })
      } else if (
        matched.metodoCobro !== 'MP_SUSCRIPCION' ||
        (subscriptionId && matched.mpPreapprovalId !== subscriptionId)
      ) {
        await updateDoc(doc(db, 'clientes', matched.id), {
          metodoCobro: 'MP_SUSCRIPCION',
          ...subscriptionFields,
          actualizadoEn: serverTimestamp(),
        })
      }
    }

    return true
  } catch (err) {
    console.error('[MercadoPago Webhook] Error al procesar suscripción de cliente:', err)
    return false
  }
}

