'use client'

import { useEffect, useState, useRef, useMemo } from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
  getCliente, updateCliente, deleteCliente, getChecklistProgreso, toggleChecklistStep,
  getHistorialPagos, addHistorialPago, togglePagoConfirmado, updateHistorialPago, deleteHistorialPago,
  type Cliente, type EstadoCliente, type DemoEstado, type Situacion, type EstadoPago, type HistorialPago,
  type MetodoCobro,
} from '@/lib/firestore'
import { CHECKLIST_STEPS } from '@/lib/checklist-steps'
import { SITUACIONES } from '@/lib/cliente-ui'
import { getMpRejectionReason, isRejectedPago } from '@/lib/mp-status'

const ESTADOS: EstadoCliente[] = [
  'prospecto', 'contactado', 'demo', 'negociacion', 'cerrado', 'entregado',
]

const ESTADOS_PAGO: { value: EstadoPago; label: string; color: string }[] = [
  { value: 'AL_DIA',    label: 'Al día',    color: '#4ade80' },
  { value: 'PENDIENTE', label: 'Pendiente', color: '#f59e0b' },
  { value: 'VENCIDO',   label: 'Vencido',   color: '#f87171' },
]

function formatARS(n: number) {
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(n)
}

function formatFechaDisplay(fechaStr?: string) {
  if (!fechaStr) return '—'
  const parts = fechaStr.split('-')
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`
  }
  return fechaStr
}

/* Normaliza la url guardada y arma el link al panel de plan del sitio del cliente */
function siteBase(url: string) {
  return url.startsWith('http') ? url.replace(/\/$/, '') : `https://${url.replace(/\/$/, '')}`
}
function planUrl(url: string) {
  return `${siteBase(url)}/admin`
}

const ESTADO_LABELS: Record<EstadoCliente, string> = {
  prospecto:   'Prospecto',
  contactado:  'Contactado',
  demo:        'Demo',
  negociacion: 'Negociación',
  cerrado:     'Cerrado',
  entregado:   'Entregado',
}

type EditableField = 'nombre' | 'rubro' | 'contacto' | 'telefono' | 'instagram' | 'notas' | 'estado' | 'demo' | 'situacion' | 'plan' | 'url' | 'fechaPresentacionDemo' | 'fechaInicioProyecto' | 'montoMensual' | 'montoPagoUnico' | 'diaVencimiento' | 'estadoPago' | 'passwordAdmin' | 'metodoCobro' | 'mpPreapprovalId'

export default function ClienteDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const [cliente,         setCliente]         = useState<Cliente | null>(null)
  const [progreso,        setProgreso]        = useState<Record<number, boolean>>({})
  const [pagos,           setPagos]           = useState<HistorialPago[]>([])
  const [loading,         setLoading]         = useState(true)

  const sortedPagos = useMemo(() => {
    return [...pagos].sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''))
  }, [pagos])
  const [saving,          setSaving]          = useState(false)
  const [saved,           setSaved]           = useState(false)
  const [saveError,       setSaveError]       = useState('')
  const [form,            setForm]            = useState<Partial<Cliente>>({})
  const [montoMensualInput, setMontoMensualInput] = useState('')
  const [showPass,        setShowPass]        = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleting,        setDeleting]        = useState(false)

  async function handleDeleteCliente() {
    if (!cliente?.id) return
    setDeleting(true)
    try {
      await deleteCliente(cliente.id)
      router.replace('/admin/clientes')
    } catch (err) {
      console.error('Error al eliminar cliente:', err)
      alert('No se pudo eliminar el cliente. Intentalo de nuevo.')
    } finally {
      setDeleting(false)
    }
  }
  
  // Formulario nuevo pago
  const todayIso = new Date().toISOString().split('T')[0]
  const [pagoForm, setPagoForm] = useState({
    monto: '',
    fecha: todayIso,
    concepto: 'Cuota Mensual',
    medioPago: 'Transferencia',
    confirmado: true,
  })
  const [savingPago, setSavingPago] = useState(false)
  const [editingPagoId, setEditingPagoId] = useState<string | null>(null)
  const [editingConcepto, setEditingConcepto] = useState('')
  const [savingConceptoId, setSavingConceptoId] = useState<string | null>(null)

  const notasTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const montoTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastSavedMontoRef = useRef<number | undefined>(undefined)

  useEffect(() => {
    async function load() {
      try {
        const [c, p, h] = await Promise.all([
          getCliente(id),
          getChecklistProgreso(id),
          getHistorialPagos(id),
        ])
        if (!c) { router.replace('/admin/clientes'); return }
        setCliente(c)
        setForm(c)
        setMontoMensualInput(c.montoMensual !== undefined && c.montoMensual !== null ? String(c.montoMensual) : '')
        lastSavedMontoRef.current = Number(c.montoMensual ?? 0)
        setProgreso(p)
        setPagos(h)
      } catch {
        router.replace('/admin/clientes')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id, router])

  useEffect(() => {
    return () => {
      if (notasTimer.current) clearTimeout(notasTimer.current)
      if (montoTimer.current) clearTimeout(montoTimer.current)
    }
  }, [])

  function parseMonto(raw: string): number {
    const trimmed = raw.trim()
    if (!trimmed) return 0
    const n = Number(trimmed)
    return Number.isFinite(n) && n >= 0 ? n : 0
  }

  async function saveField(field: EditableField, value: any): Promise<boolean> {
    setSaving(true)
    setSaveError('')
    try {
      const parsedValue = (field === 'montoMensual' || field === 'montoPagoUnico' || field === 'diaVencimiento')
        ? (typeof value === 'number' ? value : parseFloat(value) || 0)
        : value
      await updateCliente(id, { [field]: parsedValue })
      setCliente(prev => prev ? { ...prev, [field]: parsedValue } : prev)
      setSaved(true)
      setTimeout(() => setSaved(false), 1800)
      return true
    } catch (err) {
      console.error('Error al guardar campo:', field, err)
      setSaveError('Error al guardar. Revisá tu conexión.')
      setTimeout(() => setSaveError(''), 4000)
      return false
    } finally {
      setSaving(false)
    }
  }

  async function commitMontoMensual(rawValue: string) {
    if (montoTimer.current) {
      clearTimeout(montoTimer.current)
      montoTimer.current = null
    }
    const parsed = parseMonto(rawValue)
    if (parsed === lastSavedMontoRef.current) return
    const ok = await saveField('montoMensual', parsed)
    if (ok) {
      lastSavedMontoRef.current = parsed
    }
  }

  function handleNotasChange(value: string) {
    setForm(f => ({ ...f, notas: value }))
    if (notasTimer.current) clearTimeout(notasTimer.current)
    notasTimer.current = setTimeout(() => saveField('notas', value), 900)
  }

  async function handleChecklistToggle(stepId: number) {
    const next = !progreso[stepId]
    setProgreso(p => ({ ...p, [stepId]: next }))
    try {
      await toggleChecklistStep(id, stepId, next)
    } catch {
      // revert optimistic update on failure
      setProgreso(p => ({ ...p, [stepId]: !next }))
    }
  }

  async function handleAddPago(e: React.FormEvent) {
    e.preventDefault()
    if (!pagoForm.monto || !pagoForm.fecha) return
    setSavingPago(true)
    try {
      const montoNum = parseFloat(pagoForm.monto) || 0
      const newId = await addHistorialPago({
        clienteId: id,
        monto: montoNum,
        fecha: pagoForm.fecha,
        concepto: pagoForm.concepto || 'Cuota Mensual',
        medioPago: pagoForm.medioPago || 'Transferencia',
        confirmado: pagoForm.confirmado,
      })
      // Push directo a la web del cliente a través del servidor (evita CORS)
      fetch('/api/admin/push-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add',
          clientUrl: cliente?.url || 'https://pajaros-en-la-cabeza.vercel.app',
          paymentData: {
            id: newId,
            clienteId: id,
            amount: montoNum,
            date: pagoForm.fecha,
            concept: pagoForm.concepto || 'Cuota Mensual',
            medioPago: pagoForm.medioPago || 'Transferencia',
            confirmed: pagoForm.confirmado,
          }
        })
      })
        .then(async (r) => {
          if (!r.ok) {
            const data = await r.json().catch(() => ({}))
            alert(`Sincronización fallida con la web del cliente: ${data.error || 'Código ' + r.status}`)
          }
        })
        .catch(err => console.warn('Push a web del cliente falló:', err))

      setPagos(prev =>
        [
          {
            id: newId,
            clienteId: id,
            monto: montoNum,
            fecha: pagoForm.fecha,
            concepto: pagoForm.concepto || 'Cuota Mensual',
            medioPago: pagoForm.medioPago || 'Transferencia',
            confirmado: pagoForm.confirmado,
          },
          ...prev,
        ].sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''))
      )
      setPagoForm({
        monto: '',
        fecha: todayIso,
        concepto: 'Cuota Mensual',
        medioPago: 'Transferencia',
        confirmado: true,
      })
    } catch (err) {
      console.error('Error al guardar pago:', err)
      alert('Error al registrar el pago. Asegurate de haber iniciado sesión en el panel.')
    } finally {
      setSavingPago(false)
    }
  }

  async function handleTogglePago(pagoId: string, actual: boolean) {
    try {
      const nuevoEstado = !actual;
      await togglePagoConfirmado(pagoId, nuevoEstado);
      const nuevosPagos = pagos.map(p => p.id === pagoId ? { ...p, confirmado: nuevoEstado } : p);
      setPagos(nuevosPagos);

      if (cliente?.id) {
        const hayPendientes = nuevosPagos.some(p => !p.confirmado);
        const nuevoEstadoPago = hayPendientes ? 'PENDIENTE' : 'AL_DIA';
        await updateCliente(cliente.id, { estadoPago: nuevoEstadoPago }).catch(() => {});
        setCliente(prev => prev ? { ...prev, estadoPago: nuevoEstadoPago } : null);

        // Sincronizar el cambio de estado del pago en la web del cliente
        if (cliente.url) {
          const pagoToggled = nuevosPagos.find(p => p.id === pagoId)
          if (pagoToggled) {
            fetch('/api/admin/push-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: 'add',
                clientUrl: cliente.url,
                paymentData: {
                  amount: pagoToggled.monto,
                  date: pagoToggled.fecha,
                  concept: pagoToggled.concepto || 'Cuota Mensual',
                  medioPago: pagoToggled.medioPago || 'Transferencia',
                  confirmed: pagoToggled.confirmado,
                }
              })
            })
            .then(async (r) => {
              if (!r.ok) {
                const data = await r.json().catch(() => ({}))
                alert(`No se pudo sincronizar el cambio de estado con la web del cliente: ${data.error || 'Código ' + r.status}`)
              }
            })
            .catch(err => console.warn('Fallo al sincronizar toggle en cliente:', err))
          }
        }
      }
    } catch (err) {
      console.error('Error al actualizar pago:', err);
    }
  }

  function startEditConcepto(pago: HistorialPago) {
    if (!pago.id) return
    setEditingPagoId(pago.id)
    setEditingConcepto(pago.concepto || '')
  }

  function cancelEditConcepto() {
    setEditingPagoId(null)
    setEditingConcepto('')
  }

  async function handleSaveConcepto(pago: HistorialPago) {
    if (!pago.id) return
    const nuevoConcepto = editingConcepto.trim()
    if (!nuevoConcepto) {
      cancelEditConcepto()
      return
    }
    if (nuevoConcepto === (pago.concepto || '').trim()) {
      cancelEditConcepto()
      return
    }
    setSavingConceptoId(pago.id)
    try {
      await updateHistorialPago(pago.id, { concepto: nuevoConcepto })
      setPagos(prev => prev.map(item => item.id === pago.id ? { ...item, concepto: nuevoConcepto } : item))
      setEditingPagoId(null)
      setEditingConcepto('')
      setSaved(true)
      setTimeout(() => setSaved(false), 1800)

      fetch('/api/admin/push-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add',
          clientUrl: cliente?.url || '',
          paymentData: {
            id: pago.id,
            clienteId: id,
            amount: pago.monto,
            date: pago.fecha,
            concept: nuevoConcepto,
            medioPago: pago.medioPago || 'Transferencia',
            confirmed: pago.confirmado,
          },
        }),
      }).catch(() => {})
    } catch (err) {
      console.error('Error al actualizar concepto del pago:', err)
      alert('No se pudo actualizar el concepto del pago.')
    } finally {
      setSavingConceptoId(null)
    }
  }

  async function handleDeletePago(pagoId: string) {
    if (!confirm('¿Eliminar este registro de pago?')) return
    const pagoToDelete = pagos.find(p => p.id === pagoId)
    try {
      // Eliminar el pago en el proyecto del cliente también (vía backend)
      if (cliente?.url && pagoToDelete) {
        fetch('/api/admin/push-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'delete',
            clientUrl: cliente.url,
            paymentData: {
              date: pagoToDelete.fecha,
              amount: pagoToDelete.monto,
            }
          })
        })
        .then(async (r) => {
          if (!r.ok) {
            const data = await r.json().catch(() => ({}))
            alert(`No se pudo eliminar el pago en la web del cliente: ${data.error || 'Código ' + r.status}`)
          }
        })
        .catch(err => console.warn('Fallo al solicitar eliminación en cliente:', err))
      }

      await deleteHistorialPago(pagoId)
      setPagos(prev => prev.filter(p => p.id !== pagoId))
    } catch (err) {
      console.error('Error al eliminar pago:', err)
    }
  }

  const [syncing, setSyncing] = useState(false)
  const [syncMsg, setSyncMsg] = useState('')

  async function handleSyncFromClientWeb() {
    if (!cliente?.id || !cliente?.url) return
    setSyncing(true)
    setSyncMsg('Sincronizando...')
    try {
      const res = await fetch('/api/admin/sync-client', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clienteId: cliente.id, url: cliente.url || form.url || '' }),
      })
      const data = await res.json()
      if (data.success) {
        // Aplicar actualizaciones y nuevos pagos con la sesión autenticada del navegador
        if (data.updates && Object.keys(data.updates).length > 0) {
          const safeUpdates = { ...data.updates }
          if (Number(cliente.montoMensual) > 0) {
            delete safeUpdates.montoMensual
          }
          if (Number(cliente.montoPagoUnico) > 0) {
            delete safeUpdates.montoPagoUnico
          }
          if (Object.keys(safeUpdates).length > 0) {
            await updateCliente(cliente.id, safeUpdates).catch(() => {})
          }
        }
        if (data.paymentsToImport && Array.isArray(data.paymentsToImport) && data.paymentsToImport.length > 0) {
          const currentPagos = await getHistorialPagos(cliente.id).catch(() => [])
          for (const p of data.paymentsToImport) {
            const exists = currentPagos.some(ep => ep.fecha === p.date && ep.monto === p.amount)
            if (!exists) {
              await addHistorialPago({
                clienteId: cliente.id,
                monto: p.amount,
                fecha: p.date || new Date().toISOString().split('T')[0],
                concepto: p.concept || (p as any).concepto || 'Cobro Automático Web',
                medioPago: 'MercadoPago / Web',
                confirmado: p.confirmed ?? true,
              }).catch(() => {})
            }
          }
        }
        setSyncMsg(data.message || '¡Sincronización exitosa!')
        // Recargar cliente e historial
        const [c, h] = await Promise.all([
          getCliente(cliente.id),
          getHistorialPagos(cliente.id),
        ])
        if (c) {
          setCliente(c)
          setForm(c)
          setMontoMensualInput(c.montoMensual !== undefined && c.montoMensual !== null ? String(c.montoMensual) : '')
          lastSavedMontoRef.current = Number(c.montoMensual ?? 0)
        }
        setPagos(h)

        // Registrar todos los pagos en el PaymentsStore de KevDev
        if (h && h.length > 0) {
          h.forEach(p => {
            fetch('/api/admin/push-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: 'add',
                clientUrl: cliente?.url || 'https://pajaros-en-la-cabeza.vercel.app',
                paymentData: {
                  id: p.id,
                  clienteId: cliente.id,
                  date: p.fecha,
                  amount: p.monto,
                  concept: p.concepto || 'Cuota Mensual',
                  medioPago: p.medioPago || 'Transferencia',
                  confirmed: p.confirmado ?? true,
                }
              })
            }).catch(() => {})
          })
        }
      } else {
        setSyncMsg(data.error || 'No se pudo conectar con la web.')
      }
    } catch {
      setSyncMsg('Error de red al sincronizar.')
    } finally {
      setSyncing(false)
      setTimeout(() => setSyncMsg(''), 4000)
    }
  }

  if (loading) {
    return <p style={{ color: 'var(--color-muted)', fontFamily: 'var(--font-ui)', fontSize: '0.875rem' }}>Cargando...</p>
  }

  if (!cliente) return null

  const completados  = CHECKLIST_STEPS.filter(s => progreso[s.id]).length
  const progressPct  = Math.round((completados / CHECKLIST_STEPS.length) * 100)

  const inputStyle = {
    background: 'rgba(221,232,255,0.04)',
    border: '1px solid var(--color-border)',
    borderRadius: 8,
    padding: '8px 12px',
    fontFamily: 'var(--font-ui)',
    fontSize: '0.875rem',
    color: 'var(--color-star)',
    outline: 'none',
    width: '100%',
  }

  return (
    <div style={{ maxWidth: 800, display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-star)', margin: '0 0 4px' }}>
            {cliente.nombre}
          </h1>
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6875rem', color: 'var(--color-muted)', margin: 0, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            {cliente.rubro}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          {cliente.url && (
            <button
              onClick={handleSyncFromClientWeb}
              disabled={syncing}
              title="Sincronizar plan y pagos guardados en la web del cliente"
              style={{
                fontFamily: 'var(--font-ui)', fontSize: '0.8125rem', color: 'var(--color-accent)',
                background: 'var(--color-accent-dim)', border: '1px solid var(--color-accent)', borderRadius: 8,
                padding: '8px 14px', whiteSpace: 'nowrap', cursor: syncing ? 'wait' : 'pointer',
              }}
            >
              {syncing ? '⌛ Sincronizando...' : '⚡ Sincronizar desde Web'}
            </button>
          )}
          {cliente.situacion === 'EN PRODUCCION' && cliente.url && (
            <a
              href={planUrl(cliente.url)}
              target="_blank"
              rel="noreferrer"
              style={{
                fontFamily: 'var(--font-ui)', fontSize: '0.8125rem', color: 'var(--color-accent)',
                textDecoration: 'none', border: '1px solid var(--color-border)', borderRadius: 8,
                padding: '8px 14px', whiteSpace: 'nowrap',
              }}
            >
              Ver plan ↗
            </a>
          )}
          {syncMsg && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6875rem', color: '#4ade80' }}>
              {syncMsg}
            </span>
          )}
          {saved && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6875rem', color: '#4ade80', letterSpacing: '0.06em' }}>
              Guardado
            </span>
          )}
          {saveError && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6875rem', color: '#f87171', letterSpacing: '0.04em' }}>
              {saveError}
            </span>
          )}
          <select
            value={form.estado ?? cliente.estado}
            onChange={e => {
              const v = e.target.value as EstadoCliente
              setForm(f => ({ ...f, estado: v }))
              saveField('estado', v)
            }}
            style={{ ...inputStyle, width: 'auto' }}
          >
            {ESTADOS.map(e => <option key={e} value={e}>{ESTADO_LABELS[e]}</option>)}
          </select>
          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            title="Eliminar cliente"
            style={{
              background: 'rgba(239, 68, 68, 0.1)',
              color: '#f87171',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: 8,
              padding: '8px 14px',
              fontFamily: 'var(--font-ui)',
              fontSize: '0.8125rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              whiteSpace: 'nowrap',
            }}
          >
            🗑️ Eliminar
          </button>
        </div>
      </div>

      {/* Data card */}
      <section style={{ background: 'var(--color-depth)', border: '1px solid var(--color-border)', borderRadius: 12, padding: 20 }}>
        <h2 style={{ fontFamily: 'var(--font-ui)', fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', margin: '0 0 16px' }}>
          Datos del cliente
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          {(
            [
              { field: 'nombre',    label: 'Nombre'    },
              { field: 'rubro',     label: 'Rubro'     },
              { field: 'contacto',  label: 'Contacto'  },
              { field: 'telefono',  label: 'Teléfono'  },
              { field: 'instagram', label: 'Instagram' },
              { field: 'plan',      label: 'Plan'      },
              { field: 'url',       label: 'URL'        },
            ] as { field: EditableField; label: string }[]
          ).map(({ field, label }) => (
            <label key={field} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.6875rem', color: 'var(--color-faint)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                {label}
              </span>
              <input
                value={(form[field] as string) ?? ''}
                onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))}
                onBlur={e => saveField(field, e.target.value)}
                style={inputStyle}
              />
            </label>
          ))}

          {/* Contraseña Admin con Ojo */}
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.6875rem', color: 'var(--color-faint)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Contraseña Admin
            </span>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                type={showPass ? 'text' : 'password'}
                placeholder="ej: admin123"
                value={form.passwordAdmin ?? ''}
                onChange={e => setForm(f => ({ ...f, passwordAdmin: e.target.value }))}
                onBlur={e => saveField('passwordAdmin', e.target.value)}
                style={{ ...inputStyle, paddingRight: 36, fontFamily: 'var(--font-mono)' }}
              />
              <button
                type="button"
                onClick={() => setShowPass(v => !v)}
                title={showPass ? 'Ocultar contraseña' : 'Ver contraseña'}
                style={{
                  position: 'absolute',
                  right: 8,
                  background: 'none',
                  border: 'none',
                  color: 'var(--color-muted)',
                  cursor: 'pointer',
                  fontSize: '0.9375rem',
                  padding: 4,
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                {showPass ? '🙈' : '👁️'}
              </button>
            </div>
          </label>

          {/* Fecha presentación demo */}
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.6875rem', color: 'var(--color-faint)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Fecha presentación demo
            </span>
            <input
              type="date"
              value={(form.fechaPresentacionDemo as string) ?? ''}
              onChange={e => setForm(f => ({ ...f, fechaPresentacionDemo: e.target.value }))}
              onBlur={e => saveField('fechaPresentacionDemo', e.target.value)}
              style={inputStyle}
            />
          </label>

          {/* Fecha inicio proyecto */}
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.6875rem', color: 'var(--color-faint)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Fecha inicio proyecto
            </span>
            <input
              type="date"
              value={(form.fechaInicioProyecto as string) ?? ''}
              onChange={e => setForm(f => ({ ...f, fechaInicioProyecto: e.target.value }))}
              onBlur={e => saveField('fechaInicioProyecto', e.target.value)}
              style={inputStyle}
            />
          </label>

          {/* Demo */}
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.6875rem', color: 'var(--color-faint)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Demo
            </span>
            <select
              value={(form.demo as string) ?? ''}
              onChange={e => {
                const v = e.target.value as DemoEstado
                setForm(f => ({ ...f, demo: v }))
                saveField('demo', v)
              }}
              style={inputStyle}
            >
              <option value="">—</option>
              <option value="SIN HACER">SIN HACER</option>
              <option value="PRESENTADA">PRESENTADA</option>
              <option value="HECHA">HECHA</option>
            </select>
          </label>

          {/* Situacion */}
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.6875rem', color: 'var(--color-faint)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Situacion
            </span>
            <select
              value={(form.situacion as string) ?? ''}
              onChange={e => {
                const v = e.target.value as Situacion
                setForm(f => ({ ...f, situacion: v }))
                saveField('situacion', v)
              }}
              style={inputStyle}
            >
              {SITUACIONES.map(s => <option key={s} value={s}>{s || '—'}</option>)}
            </select>
          </label>

          {/* Monto Mensual */}
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.6875rem', color: 'var(--color-faint)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Monto Mensual (ARS)
            </span>
            <input
              type="number"
              placeholder="ej: 25000"
              value={montoMensualInput}
              onChange={e => {
                const val = e.target.value
                setMontoMensualInput(val)
                setForm(f => ({ ...f, montoMensual: parseMonto(val) }))
                if (montoTimer.current) clearTimeout(montoTimer.current)
                montoTimer.current = setTimeout(() => {
                  commitMontoMensual(val)
                }, 600)
              }}
              onBlur={e => commitMontoMensual(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  e.currentTarget.blur()
                }
              }}
              style={inputStyle}
            />
          </label>

          {/* Estado de Pago */}
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.6875rem', color: 'var(--color-faint)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Estado de Pago
            </span>
            <select
              value={form.estadoPago ?? ''}
              onChange={e => {
                const v = e.target.value as EstadoPago
                setForm(f => ({ ...f, estadoPago: v }))
                saveField('estadoPago', v)
              }}
              style={inputStyle}
            >
              <option value="">— Sin definir —</option>
              {ESTADOS_PAGO.map(ep => (
                <option key={ep.value} value={ep.value}>{ep.label}</option>
              ))}
            </select>
          </label>

          {/* Método de Cobro */}
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.6875rem', color: 'var(--color-faint)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Método de Cobro
            </span>
            <select
              value={form.metodoCobro ?? cliente.metodoCobro ?? 'MANUAL'}
              onChange={e => {
                const v = e.target.value as MetodoCobro
                setForm(f => ({ ...f, metodoCobro: v }))
                saveField('metodoCobro', v)
              }}
              style={inputStyle}
            >
              <option value="MANUAL">🏦 Manual / Transferencia</option>
              <option value="MP_SUSCRIPCION">💳 Mercado Pago (Suscripción Automática)</option>
              <option value="MP_LINK">🔗 Mercado Pago (Link de Pago)</option>
            </select>
          </label>
        </div>

        {/* Banner de Suscripción Mercado Pago */}
        {(cliente.metodoCobro === 'MP_SUSCRIPCION' || cliente.mpPreapprovalId) && (
          <div style={{
            marginTop: 12,
            background: 'rgba(56, 189, 248, 0.08)',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            borderRadius: 8,
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: '1.25rem' }}>💳</span>
              <div>
                <p style={{ fontFamily: 'var(--font-ui)', fontSize: '0.875rem', fontWeight: 700, color: '#38bdf8', margin: 0 }}>
                  Cobro Automático por Mercado Pago (Suscripción)
                </p>
                <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6875rem', color: 'var(--color-muted)', margin: '2px 0 0' }}>
                  ID de suscripción: {cliente.mpPreapprovalId || 'Registrada en Mercado Pago'}
                </p>
              </div>
            </div>
            <span style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.6875rem',
              color: '#4ade80',
              background: 'rgba(74, 222, 128, 0.12)',
              border: '1px solid rgba(74, 222, 128, 0.3)',
              padding: '3px 10px',
              borderRadius: 99,
              fontWeight: 700,
            }}>
              ● Débito Automático Activo
            </span>
          </div>
        )}

        {/* Notas */}
        <label style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 12 }}>
          <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.6875rem', color: 'var(--color-faint)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
            Notas / Observaciones {saving && <span style={{ color: 'var(--color-accent)' }}>(guardando...)</span>}
          </span>
          <textarea
            value={form.notas ?? ''}
            onChange={e => handleNotasChange(e.target.value)}
            rows={4}
            placeholder="Anotaciones generales del cliente (Shift/Ctrl+Enter para salto de línea)..."
            style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}
          />
        </label>
      </section>

      {/* Historial de Pagos y Plan */}
      <section style={{ background: 'var(--color-depth)', border: '1px solid var(--color-border)', borderRadius: 12, padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
          <div>
            <h2 style={{ fontFamily: 'var(--font-ui)', fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', margin: 0 }}>
              Historial de Pagos y Control de Plan
            </h2>
            <p style={{ fontFamily: 'var(--font-ui)', fontSize: '0.75rem', color: 'var(--color-faint)', margin: '4px 0 0' }}>
              Registrá los cobros realizados y consultá la recaudación histórica de este cliente.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{
              fontFamily: 'var(--font-mono)', fontSize: '0.75rem',
              color: 'var(--color-star)', background: 'rgba(221,232,255,0.06)',
              padding: '4px 10px', borderRadius: 99, border: '1px solid var(--color-border)'
            }}>
              Total cobrado: {formatARS(pagos.filter(p => p.confirmado).reduce((sum, p) => sum + p.monto, 0))}
            </span>
          </div>
        </div>

        {/* Formulario nuevo pago */}
        <form onSubmit={handleAddPago} style={{
          background: 'rgba(221,232,255,0.02)',
          border: '1px dashed var(--color-border)',
          borderRadius: 8,
          padding: 14,
          marginBottom: 16,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
          gap: 10,
          alignItems: 'end'
        }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: '0.6875rem', color: 'var(--color-faint)', textTransform: 'uppercase' }}>Fecha *</span>
            <input type="date" required value={pagoForm.fecha} onChange={e => setPagoForm(f => ({ ...f, fecha: e.target.value }))} style={inputStyle} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: '0.6875rem', color: 'var(--color-faint)', textTransform: 'uppercase' }}>Monto ($) *</span>
            <input type="number" step="any" placeholder="ej: 25000" required value={pagoForm.monto} onChange={e => setPagoForm(f => ({ ...f, monto: e.target.value }))} style={inputStyle} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: '0.6875rem', color: 'var(--color-faint)', textTransform: 'uppercase' }}>Concepto</span>
            <input placeholder="ej: Cuota Mayo" value={pagoForm.concepto} onChange={e => setPagoForm(f => ({ ...f, concepto: e.target.value }))} style={inputStyle} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: '0.6875rem', color: 'var(--color-faint)', textTransform: 'uppercase' }}>Medio de pago</span>
            <select value={pagoForm.medioPago} onChange={e => setPagoForm(f => ({ ...f, medioPago: e.target.value }))} style={inputStyle}>
              <option value="Transferencia">Transferencia</option>
              <option value="MercadoPago">MercadoPago</option>
              <option value="Efectivo">Efectivo</option>
              <option value="Tarjeta">Tarjeta</option>
            </select>
          </label>
          <button type="submit" disabled={savingPago} style={{
            background: 'var(--color-accent)', color: 'var(--color-on-accent)',
            border: 'none', borderRadius: 8, padding: '8px 14px',
            fontFamily: 'var(--font-ui)', fontSize: '0.8125rem', fontWeight: 600, cursor: savingPago ? 'not-allowed' : 'pointer'
          }}>
            {savingPago ? 'Guardando...' : '+ Registrar pago'}
          </button>
        </form>

        {/* Tabla de historial de pagos */}
        {sortedPagos.length === 0 ? (
          <p style={{ fontFamily: 'var(--font-ui)', fontSize: '0.8125rem', color: 'var(--color-faint)', margin: 0 }}>
            Sin pagos registrados para este cliente.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', minWidth: 680, borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                  {['Fecha', 'Concepto', 'Medio / Origen', 'Monto', 'Ref / ID', 'Estado', 'Acciones'].map(h => (
                    <th key={h} style={{ padding: '8px 12px', textAlign: h === 'Acciones' ? 'center' : 'left', fontFamily: 'var(--font-ui)', fontSize: '0.6875rem', color: 'var(--color-muted)', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sortedPagos.map(p => {
                  const isWebhook = p.origen === 'WEBHOOK' || p.metodo === 'pasarela'
                  const isRejected = isRejectedPago(p)
                  const rejectionReason = isRejected ? (p.motivoRechazo || getMpRejectionReason(p.statusDetail, p.estado)) : ''
                  return (
                    <tr key={p.id} style={{ borderBottom: '1px solid var(--color-border)', background: isRejected ? 'rgba(248, 113, 113, 0.04)' : undefined }}>
                      <td style={{ padding: '10px 12px', fontFamily: 'var(--font-mono)', fontSize: '0.8125rem', color: 'var(--color-star)', whiteSpace: 'nowrap', minWidth: 105 }}>
                        {formatFechaDisplay(p.fecha)}
                      </td>
                      <td style={{ padding: '10px 12px', fontFamily: 'var(--font-ui)', fontSize: '0.8125rem', color: 'var(--color-star)' }}>
                        {editingPagoId === p.id ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <input
                              autoFocus
                              value={editingConcepto}
                              disabled={savingConceptoId === p.id}
                              onChange={e => setEditingConcepto(e.target.value)}
                              onKeyDown={e => {
                                if (e.key === 'Enter') {
                                  e.preventDefault()
                                  handleSaveConcepto(p)
                                } else if (e.key === 'Escape') {
                                  e.preventDefault()
                                  cancelEditConcepto()
                                }
                              }}
                              style={{ ...inputStyle, padding: '4px 8px', fontSize: '0.8125rem', minWidth: 160 }}
                            />
                            <button
                              type="button"
                              disabled={savingConceptoId === p.id}
                              onClick={() => handleSaveConcepto(p)}
                              title="Guardar concepto"
                              style={{
                                background: 'rgba(74, 222, 128, 0.14)',
                                color: '#4ade80',
                                border: '1px solid rgba(74, 222, 128, 0.35)',
                                borderRadius: 6,
                                padding: '4px 8px',
                                fontSize: '0.75rem',
                                cursor: savingConceptoId === p.id ? 'wait' : 'pointer',
                                lineHeight: 1,
                              }}
                            >
                              ✓
                            </button>
                            <button
                              type="button"
                              disabled={savingConceptoId === p.id}
                              onClick={cancelEditConcepto}
                              title="Cancelar edición"
                              style={{
                                background: 'transparent',
                                color: 'var(--color-muted)',
                                border: '1px solid var(--color-border)',
                                borderRadius: 6,
                                padding: '4px 8px',
                                fontSize: '0.75rem',
                                cursor: 'pointer',
                                lineHeight: 1,
                              }}
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span
                              onClick={() => p.id && startEditConcepto(p)}
                              title="Clic para editar concepto"
                              style={{ cursor: p.id ? 'pointer' : 'default' }}
                            >
                              {p.concepto || '—'}
                            </span>
                            {p.id && (
                              <button
                                type="button"
                                onClick={() => startEditConcepto(p)}
                                title="Editar concepto"
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  color: 'var(--color-muted)',
                                  cursor: 'pointer',
                                  fontSize: '0.75rem',
                                  padding: '2px 4px',
                                  lineHeight: 1,
                                  opacity: 0.75,
                                }}
                              >
                                ✏️
                              </button>
                            )}
                          </div>
                        )}
                        {isRejected && (
                          <div style={{ marginTop: 4, display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.75rem', color: '#f87171', fontWeight: 500 }}>
                              Motivo: {rejectionReason}
                            </span>
                            {p.statusDetail && (
                              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6875rem', color: 'var(--color-muted)' }}>
                                {p.statusDetail}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '10px 12px', fontFamily: 'var(--font-ui)', fontSize: '0.75rem', color: 'var(--color-muted)', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span>{p.medioPago || 'Transferencia'}</span>
                          {isWebhook && (
                            <span style={{ fontSize: '0.625rem', color: '#38bdf8', background: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.3)', padding: '1px 6px', borderRadius: 99, fontFamily: 'var(--font-mono)' }}>
                              ⚡ Pasarela
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ padding: '10px 12px', fontFamily: 'var(--font-mono)', fontSize: '0.875rem', fontWeight: 600, color: isRejected ? '#f87171' : 'var(--color-star)', whiteSpace: 'nowrap' }}>
                        {formatARS(p.monto)}
                      </td>
                      <td style={{ padding: '10px 12px', fontFamily: 'var(--font-mono)', fontSize: '0.6875rem', color: 'var(--color-faint)', whiteSpace: 'nowrap' }}>
                        {p.referencia || '—'}
                      </td>
                      <td style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}>
                        {isRejected ? (
                          <span
                            title={p.statusDetail || rejectionReason}
                            style={{
                              background: 'rgba(248, 113, 113, 0.12)',
                              color: '#f87171',
                              border: '1px solid rgba(248, 113, 113, 0.35)',
                              borderRadius: 99,
                              padding: '2px 8px',
                              fontSize: '0.6875rem',
                              fontFamily: 'var(--font-mono)',
                              whiteSpace: 'nowrap',
                              display: 'inline-block',
                            }}
                          >
                            ✕ Rechazado
                          </span>
                        ) : (
                          <button
                            onClick={() => p.id && handleTogglePago(p.id, p.confirmado)}
                            style={{
                              background: p.confirmado ? 'rgba(74, 222, 128, 0.12)' : 'rgba(245, 158, 11, 0.12)',
                              color: p.confirmado ? '#4ade80' : '#f59e0b',
                              border: `1px solid ${p.confirmado ? '#4ade8040' : '#f59e0b40'}`,
                              borderRadius: 99, padding: '2px 8px', fontSize: '0.6875rem', fontFamily: 'var(--font-mono)',
                              cursor: 'pointer', whiteSpace: 'nowrap'
                            }}
                          >
                            {p.confirmado ? '✓ Confirmado' : '⏳ Pendiente'}
                          </button>
                        )}
                      </td>
                      <td style={{ padding: '10px 12px', textAlign: 'center', width: 60 }}>
                        <button
                          onClick={() => p.id && handleDeletePago(p.id)}
                          title="Eliminar registro"
                          style={{
                            background: 'none', border: 'none', color: '#f87171',
                            cursor: 'pointer', fontSize: '0.8rem', padding: '4px 8px', borderRadius: 4,
                            transition: 'background 0.15s'
                          }}
                          onMouseEnter={e => e.currentTarget.style.background = 'rgba(248,113,113,0.1)'}
                          onMouseLeave={e => e.currentTarget.style.background = 'none'}
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Checklist */}
      <section style={{ background: 'var(--color-depth)', border: '1px solid var(--color-border)', borderRadius: 12, padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
          <h2 style={{ fontFamily: 'var(--font-ui)', fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', margin: 0 }}>
            Checklist de venta
          </h2>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--color-accent)' }}>
            {completados}/{CHECKLIST_STEPS.length} — {progressPct}%
          </span>
        </div>

        {/* Progress bar */}
        <div style={{ height: 4, background: 'rgba(221,232,255,0.06)', borderRadius: 99, marginBottom: 20, overflow: 'hidden' }}>
          <div style={{
            height: '100%',
            width: `${progressPct}%`,
            background: 'var(--color-accent)',
            borderRadius: 99,
            transition: 'width 0.4s cubic-bezier(0.22,1,0.36,1)',
          }} />
        </div>

        {/* Steps */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {CHECKLIST_STEPS.map(step => {
            const done = !!progreso[step.id]
            return (
              <button
                key={step.id}
                onClick={() => handleChecklistToggle(step.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 8px',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  borderRadius: 8,
                  textAlign: 'left',
                  transition: 'background 0.15s',
                  width: '100%',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(221,232,255,0.03)' }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
              >
                {/* Checkbox */}
                <span style={{
                  width: 18,
                  height: 18,
                  borderRadius: 4,
                  border: `2px solid ${done ? 'var(--color-accent)' : 'var(--color-border)'}`,
                  background: done ? 'var(--color-accent-dim)' : 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  transition: 'all 0.2s',
                  fontSize: '0.6875rem',
                  color: 'var(--color-accent)',
                }}>
                  {done && '✓'}
                </span>
                <span style={{ flex: 1 }}>
                  <span style={{
                    fontFamily: 'var(--font-ui)',
                    fontSize: '0.875rem',
                    color: done ? 'var(--color-faint)' : 'var(--color-star)',
                    textDecoration: done ? 'line-through' : 'none',
                    transition: 'all 0.2s',
                  }}>
                    {step.texto}
                  </span>
                </span>
                <span style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.625rem',
                  color: 'var(--color-faint)',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  flexShrink: 0,
                }}>
                  {step.etapa}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Modal de Confirmación de Eliminación */}
      {showDeleteModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 999,
          background: 'rgba(5, 8, 22, 0.75)', backdropFilter: 'blur(6px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
        }}>
          <div style={{
            background: 'var(--color-depth)', border: '1px solid var(--color-border)',
            borderRadius: 16, padding: 24, maxWidth: 440, width: '100%',
            boxShadow: '0 20px 40px rgba(0,0,0,0.5)', display: 'flex', flexDirection: 'column', gap: 16,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 42, height: 42, borderRadius: '50%',
                background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#f87171', fontSize: '1.25rem', flexShrink: 0,
              }}>
                ⚠️
              </div>
              <div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.125rem', fontWeight: 700, color: 'var(--color-star)', margin: 0 }}>
                  ¿Eliminar cliente?
                </h3>
                <p style={{ fontFamily: 'var(--font-ui)', fontSize: '0.8125rem', color: 'var(--color-muted)', margin: '2px 0 0' }}>
                  Confirmá si querés eliminar permanentemente este cliente.
                </p>
              </div>
            </div>

            <div style={{
              background: 'rgba(221,232,255,0.03)', border: '1px solid var(--color-border)',
              borderRadius: 10, padding: 12, fontFamily: 'var(--font-ui)', fontSize: '0.875rem',
            }}>
              <div style={{ color: 'var(--color-muted)', fontSize: '0.75rem', marginBottom: 2 }}>Cliente:</div>
              <strong style={{ color: 'var(--color-star)', fontSize: '1rem' }}>{cliente.nombre}</strong>
              {cliente.rubro && (
                <div style={{ color: 'var(--color-faint)', fontSize: '0.75rem', marginTop: 2 }}>
                  Rubro: {cliente.rubro}
                </div>
              )}
            </div>

            <p style={{ fontFamily: 'var(--font-ui)', fontSize: '0.8125rem', color: '#f87171', margin: 0, lineHeight: 1.4 }}>
              Esta acción eliminará la ficha completa del cliente y te redirigirá a la lista de clientes. No se puede deshacer.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setShowDeleteModal(false)}
                style={{
                  background: 'transparent', border: '1px solid var(--color-border)',
                  borderRadius: 8, padding: '8px 16px', color: 'var(--color-muted)',
                  fontFamily: 'var(--font-ui)', fontSize: '0.875rem', cursor: 'pointer',
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteCliente}
                style={{
                  background: '#ef4444', color: '#ffffff',
                  border: 'none', borderRadius: 8, padding: '8px 18px',
                  fontFamily: 'var(--font-ui)', fontSize: '0.875rem', fontWeight: 600,
                  cursor: deleting ? 'not-allowed' : 'pointer',
                  opacity: deleting ? 0.7 : 1,
                  display: 'flex', alignItems: 'center', gap: 6,
                }}
              >
                {deleting ? 'Eliminando...' : 'Sí, eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
