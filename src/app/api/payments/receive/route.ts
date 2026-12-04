import { NextResponse } from 'next/server'
import {
  collection,
  addDoc,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore'
import { db, ensureServerAuth } from '@/lib/firebase'

export const dynamic = 'force-dynamic'

const DEFAULT_SECRET = 'kevdev_payments_sec_2026_key'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-kevdev-secret',
}

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders })
}

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get('Authorization') || ''
    const secretHeader = req.headers.get('x-kevdev-secret') || ''
    const body = await req.json().catch(() => ({}))

    const providedSecret =
      secretHeader ||
      (authHeader.startsWith('Bearer ') ? authHeader.substring(7) : authHeader) ||
      body.secret ||
      ''

    const expectedSecret = process.env.KEVDEV_PAYMENTS_SECRET || DEFAULT_SECRET

    if (!providedSecret || providedSecret !== expectedSecret) {
      return NextResponse.json(
        { error: 'No autorizado. Clave de seguridad (x-kevdev-secret) inválida o ausente.' },
        { status: 401, headers: corsHeaders }
      )
    }

    const { clienteId, monto, concepto, fecha, medioPago, metodo, referencia, confirmado, metodoCobro, mpPreapprovalId } = body

    if (!clienteId || !monto || isNaN(Number(monto))) {
      return NextResponse.json(
        { error: 'Faltan parámetros requeridos: clienteId (string) y monto (número).' },
        { status: 400, headers: corsHeaders }
      )
    }

    await ensureServerAuth()

    let targetClienteId = String(clienteId).trim()
    let clienteNombre = 'Cliente Remoto'

    // 1. Buscar coincidencia directa por ID de documento
    try {
      const snap = await getDoc(doc(db, 'clientes', targetClienteId))
      if (snap.exists()) {
        clienteNombre = snap.data()?.nombre || targetClienteId
      } else {
        // 2. Buscar por URL o nombre si el ID pasado es un slug
        const allClisSnap = await getDocs(collection(db, 'clientes'))
        const matched = allClisSnap.docs.find(d => {
          const data = d.data()
          const urlStr = (data.url || '').toLowerCase()
          const nameStr = (data.nombre || '').toLowerCase()
          const searchStr = targetClienteId.toLowerCase()
          return urlStr.includes(searchStr) || nameStr.includes(searchStr) || d.id === targetClienteId
        })
        if (matched) {
          targetClienteId = matched.id
          clienteNombre = matched.data()?.nombre
        }
      }
    } catch (err) {
      console.warn('Advertencia buscando cliente:', err)
    }

    const fechaFinal = fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha)
      ? fecha
      : new Date().toISOString().split('T')[0]

    // 3. Verificación de idempotencia (evita duplicados si Mercado Pago reenvía el webhook)
    if (referencia) {
      try {
        const dupQuery = query(
          collection(db, 'historialPagos'),
          where('referencia', '==', String(referencia))
        )
        const dupSnap = await getDocs(dupQuery)
        if (!dupSnap.empty) {
          const existingDoc = dupSnap.docs[0]
          return NextResponse.json(
            {
              success: true,
              pagoId: existingDoc.id,
              clienteId: targetClienteId,
              clienteNombre,
              monto: Number(monto),
              message: 'Pago ya registrado previamente (idempotente). No se duplica.',
            },
            { status: 200, headers: corsHeaders }
          )
        }
      } catch (checkErr) {
        console.warn('Advertencia comprobando duplicados de pago:', checkErr)
      }
    }

    // 4. Registrar el nuevo pago en Firestore
    const newPagoData = {
      clienteId: targetClienteId,
      monto: Number(monto),
      fecha: fechaFinal,
      concepto: concepto || 'Pago por Pasarela / Webhook',
      medioPago: medioPago || 'MercadoPago',
      metodo: metodo || 'pasarela',
      referencia: referencia || `TX-${Date.now()}`,
      confirmado: confirmado !== false,
      origen: metodo === 'manual' ? 'MANUAL' : 'WEBHOOK',
      creadoEn: serverTimestamp(),
    }

    const pagoRef = await addDoc(collection(db, 'historialPagos'), newPagoData)

    // 5. Actualizar el estado de la cuenta del cliente a 'AL_DIA'
    if (confirmado !== false && targetClienteId) {
      try {
        const clientUpdate: Record<string, unknown> = {
          estadoPago: 'AL_DIA',
          ultimoPago: fechaFinal,
          actualizadoEn: serverTimestamp(),
        }
        if (typeof metodoCobro === 'string' && ['MP_SUSCRIPCION', 'MANUAL', 'MP_LINK'].includes(metodoCobro)) {
          clientUpdate.metodoCobro = metodoCobro
        }
        if (typeof mpPreapprovalId === 'string' && mpPreapprovalId.trim()) {
          clientUpdate.mpPreapprovalId = mpPreapprovalId.trim()
        }
        await updateDoc(doc(db, 'clientes', targetClienteId), clientUpdate)
      } catch (updErr) {
        console.warn('Advertencia actualizando estadoPago en cliente:', updErr)
      }
    }

    return NextResponse.json(
      {
        success: true,
        pagoId: pagoRef.id,
        clienteId: targetClienteId,
        clienteNombre,
        monto: Number(monto),
        message: 'Pago recibido y registrado exitosamente en KevDev',
      },
      { status: 201, headers: corsHeaders }
    )
  } catch (error: any) {
    console.error('Error procesando webhook de pago en KevDev:', error)
    return NextResponse.json(
      { error: 'Error interno al registrar el pago: ' + (error?.message || 'Desconocido') },
      { status: 500, headers: corsHeaders }
    )
  }
}
