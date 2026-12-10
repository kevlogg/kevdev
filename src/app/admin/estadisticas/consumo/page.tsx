'use client'

import { useEffect, useState, useMemo, useCallback, Fragment } from 'react'
import Link from 'next/link'
import type {
  BillingAccountConfig,
  CloudBillingConfig,
  ProjectUsageRecord,
} from '@/lib/cloud-billing'

function formatUSD(n: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n)
}

function formatARS(n: number) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(n)
}

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split('-')
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
  const idx = Number(m) - 1
  if (!y || idx < 0 || idx > 11) return ym
  return `${months[idx]} ${y}`
}

function getCurrentMonth(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}

function getPrevMonth(ym: string): string {
  const [yStr, mStr] = ym.split('-')
  let y = Number(yStr)
  let m = Number(mStr) - 1
  if (m <= 0) {
    m = 12
    y -= 1
  }
  return `${y}-${String(m).padStart(2, '0')}`
}

function parseCsvLine(line: string): string[] {
  const out: string[] = []
  let cur = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim())
      cur = ''
    } else {
      cur += ch
    }
  }
  out.push(cur.trim())
  return out
}

function parseGcpBillingCsv(
  text: string,
  billingAccountId: string,
  billingAccountLabel: string,
  fallbackMonth: string
): ProjectUsageRecord[] {
  const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0)
  if (lines.length < 2) return []

  const headers = parseCsvLine(lines[0]).map(h => h.toLowerCase().replace(/\s+/g, ' ').trim())
  const findCol = (candidates: string[]) =>
    headers.findIndex(h => candidates.some(c => h === c || h.includes(c)))

  const idxProjectId = findCol(['project id', 'id del proyecto', 'project_id'])
  const idxProjectName = findCol(['project name', 'nombre del proyecto', 'project_name'])
  const idxService = findCol(['service description', 'descripción del servicio', 'service', 'servicio'])
  const idxMonth = findCol(['invoice month', 'mes de facturación', 'month', 'mes'])
  const idxDate = findCol(['usage start date', 'fecha de inicio', 'date'])
  const idxCost = findCol(['cost ($)', 'cost', 'costo', 'subtotal ($)', 'subtotal'])
  const idxCredits = findCol(['credits ($)', 'credits', 'créditos', 'discounts'])
  const idxCurrency = findCol(['currency', 'moneda'])

  if (idxCost === -1) return []

  const grouped = new Map<string, ProjectUsageRecord>()
  const nowIso = new Date().toISOString()

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i])
    if (cols.length < 2) continue

    const projectId = (idxProjectId >= 0 ? cols[idxProjectId] : '') || 'sin-proyecto'
    const projectName = (idxProjectName >= 0 ? cols[idxProjectName] : '') || projectId
    if (!projectId && !projectName) continue

    let month = fallbackMonth
    if (idxMonth >= 0 && cols[idxMonth]) {
      const rawM = cols[idxMonth].replace(/[^0-9-]/g, '')
      if (/^\d{6}$/.test(rawM)) {
        month = `${rawM.slice(0, 4)}-${rawM.slice(4, 6)}`
      } else if (/^\d{4}-\d{2}/.test(rawM)) {
        month = rawM.slice(0, 7)
      }
    } else if (idxDate >= 0 && cols[idxDate]) {
      const m = cols[idxDate].match(/(\d{4})-(\d{2})/)
      if (m) month = `${m[1]}-${m[2]}`
    }

    const parseNum = (v?: string) => {
      if (!v) return 0
      const clean = v.replace(/[^0-9.-]/g, '')
      return Number(clean) || 0
    }

    const cost = parseNum(cols[idxCost])
    const credits = idxCredits >= 0 ? parseNum(cols[idxCredits]) : 0
    const net = cost + credits
    const service = (idxService >= 0 ? cols[idxService] : '') || 'General'
    const currency = (idxCurrency >= 0 ? cols[idxCurrency] : '') || 'USD'

    const key = `${month}__${billingAccountId}__${projectId}`
    let rec = grouped.get(key)
    if (!rec) {
      rec = {
        id: key,
        month,
        projectId,
        projectName,
        billingAccountId,
        billingAccountLabel,
        cost: 0,
        credits: 0,
        netCost: 0,
        currency,
        services: [],
        source: 'csv',
        updatedAt: nowIso,
      }
      grouped.set(key, rec)
    }
    rec.cost += cost
    rec.credits += credits
    rec.netCost += net
    const svc = rec.services.find(s => s.service === service)
    if (svc) svc.cost += net
    else rec.services.push({ service, cost: net })
  }

  return Array.from(grouped.values()).map(r => ({
    ...r,
    cost: Math.round(r.cost * 10000) / 10000,
    credits: Math.round(r.credits * 10000) / 10000,
    netCost: Math.round(r.netCost * 10000) / 10000,
    services: r.services
      .map(s => ({ ...s, cost: Math.round(s.cost * 10000) / 10000 }))
      .sort((a, b) => b.cost - a.cost),
  }))
}

const ACCOUNT_COLORS = ['#22d3ee', '#a855f7', '#10b981', '#f59e0b']

export default function ConsumoCloudPage() {
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [records, setRecords] = useState<ProjectUsageRecord[]>([])
  const [config, setConfig] = useState<CloudBillingConfig>({ accounts: [], usdToArsRate: 0 })
  const [errors, setErrors] = useState<string[]>([])
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonth())
  const [selectedAccount, setSelectedAccount] = useState<string>('ALL')
  const [expandedRow, setExpandedRow] = useState<string | null>(null)

  // Panels: config / import / manual
  const [activeTool, setActiveTool] = useState<'none' | 'config' | 'csv' | 'manual'>('none')
  const [saving, setSaving] = useState(false)
  const [statusMsg, setStatusMsg] = useState<string>('')

  // Editable config state
  const [editAccounts, setEditAccounts] = useState<BillingAccountConfig[]>([])
  const [editUsdRate, setEditUsdRate] = useState<string>('0')

  // CSV import state
  const [csvAccountId, setCsvAccountId] = useState<string>('')
  const [csvMonthFallback, setCsvMonthFallback] = useState<string>(getCurrentMonth())

  // Manual entry state
  const [manualMonth, setManualMonth] = useState<string>(getCurrentMonth())
  const [manualProjectId, setManualProjectId] = useState<string>('')
  const [manualProjectName, setManualProjectName] = useState<string>('')
  const [manualAccountId, setManualAccountId] = useState<string>('')
  const [manualCost, setManualCost] = useState<string>('')

  const loadData = useCallback(async (withBigQueryRefresh = true) => {
    if (withBigQueryRefresh) setRefreshing(true)
    try {
      const res = await fetch(
        `/api/admin/cloud-billing?months=6&refresh=${withBigQueryRefresh ? '1' : '0'}`,
        { cache: 'no-store' }
      )
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setRecords(Array.isArray(data.records) ? data.records : [])
      const cfg: CloudBillingConfig = data.config || { accounts: [], usdToArsRate: 0 }
      setConfig(cfg)
      setEditAccounts(
        cfg.accounts.length > 0
          ? cfg.accounts
          : [
              { id: 'cuenta-1', label: 'Cuenta Principal (kevdev)', billingAccountId: '', bigqueryTable: '', currency: 'USD' },
              { id: 'cuenta-2', label: 'Cuenta Secundaria', billingAccountId: '', bigqueryTable: '', currency: 'USD' },
            ]
      )
      setEditUsdRate(String(cfg.usdToArsRate || 0))
      if (!csvAccountId && cfg.accounts[0]) {
        setCsvAccountId(cfg.accounts[0].billingAccountId || cfg.accounts[0].id)
      }
      if (!manualAccountId && cfg.accounts[0]) {
        setManualAccountId(cfg.accounts[0].billingAccountId || cfg.accounts[0].id)
      }
      setErrors(Array.isArray(data.errors) ? data.errors : [])
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Error cargando consumo'])
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [csvAccountId, manualAccountId])

  useEffect(() => {
    loadData(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const availableMonths = useMemo(() => {
    const set = new Set<string>([getCurrentMonth()])
    records.forEach(r => set.add(r.month))
    return Array.from(set).sort((a, b) => b.localeCompare(a))
  }, [records])

  const accountOptions = useMemo(() => {
    const map = new Map<string, string>()
    config.accounts.forEach(a => {
      const key = a.billingAccountId || a.id
      if (key) map.set(key, a.label)
    })
    records.forEach(r => {
      if (r.billingAccountId && !map.has(r.billingAccountId)) {
        map.set(r.billingAccountId, r.billingAccountLabel || r.billingAccountId)
      }
    })
    return Array.from(map.entries()).map(([id, label], idx) => ({
      id,
      label,
      color: ACCOUNT_COLORS[idx % ACCOUNT_COLORS.length],
    }))
  }, [config.accounts, records])

  const filteredRecords = useMemo(() => {
    return records.filter(r => {
      if (selectedAccount !== 'ALL' && r.billingAccountId !== selectedAccount) return false
      return true
    })
  }, [records, selectedAccount])

  const currentMonthRecords = useMemo(
    () => filteredRecords.filter(r => r.month === selectedMonth).sort((a, b) => b.netCost - a.netCost),
    [filteredRecords, selectedMonth]
  )

  const prevMonth = useMemo(() => getPrevMonth(selectedMonth), [selectedMonth])

  const prevMonthMap = useMemo(() => {
    const map = new Map<string, number>()
    filteredRecords
      .filter(r => r.month === prevMonth)
      .forEach(r => {
        const key = `${r.billingAccountId}__${r.projectId}`
        map.set(key, (map.get(key) || 0) + r.netCost)
      })
    return map
  }, [filteredRecords, prevMonth])

  const totalCurrentMonth = useMemo(
    () => currentMonthRecords.reduce((acc, r) => acc + r.netCost, 0),
    [currentMonthRecords]
  )

  const totalPrevMonth = useMemo(
    () =>
      filteredRecords
        .filter(r => r.month === prevMonth)
        .reduce((acc, r) => acc + r.netCost, 0),
    [filteredRecords, prevMonth]
  )

  const momDeltaPct = useMemo(() => {
    if (totalPrevMonth <= 0) return null
    return ((totalCurrentMonth - totalPrevMonth) / totalPrevMonth) * 100
  }, [totalCurrentMonth, totalPrevMonth])

  const totalByAccount = useMemo(() => {
    const map = new Map<string, { id: string; label: string; total: number; color: string }>()
    accountOptions.forEach(opt => {
      map.set(opt.id, { id: opt.id, label: opt.label, total: 0, color: opt.color })
    })
    records
      .filter(r => r.month === selectedMonth)
      .forEach(r => {
        const prev = map.get(r.billingAccountId)
        if (prev) {
          prev.total += r.netCost
        } else {
          map.set(r.billingAccountId, {
            id: r.billingAccountId,
            label: r.billingAccountLabel || r.billingAccountId,
            total: r.netCost,
            color: ACCOUNT_COLORS[map.size % ACCOUNT_COLORS.length],
          })
        }
      })
    return Array.from(map.values())
  }, [accountOptions, records, selectedMonth])

  const monthlySeries = useMemo(() => {
    const months = [...availableMonths].sort((a, b) => a.localeCompare(b)).slice(-6)
    return months.map(m => {
      const mRecs = filteredRecords.filter(r => r.month === m)
      const total = mRecs.reduce((s, r) => s + r.netCost, 0)
      return { month: m, label: formatMonthLabel(m), total }
    })
  }, [availableMonths, filteredRecords])

  const maxMonthlyTotal = useMemo(
    () => Math.max(0.01, ...monthlySeries.map(m => m.total)),
    [monthlySeries]
  )

  const handleSaveConfig = async () => {
    setSaving(true)
    setStatusMsg('')
    try {
      const res = await fetch('/api/admin/cloud-billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_config',
          config: {
            accounts: editAccounts,
            usdToArsRate: Number(editUsdRate) || 0,
          },
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Error guardando configuración')
      setStatusMsg('✅ Configuración guardada. Consultando BigQuery...')
      setActiveTool('none')
      await loadData(true)
    } catch (err) {
      setStatusMsg(`❌ ${err instanceof Error ? err.message : 'Error'}`)
    } finally {
      setSaving(false)
    }
  }

  const handleCsvUpload = async (file: File) => {
    setSaving(true)
    setStatusMsg('')
    try {
      const text = await file.text()
      const acc = accountOptions.find(a => a.id === csvAccountId) || {
        id: csvAccountId || 'cuenta-1',
        label: csvAccountId || 'Cuenta GCP',
      }
      const parsed = parseGcpBillingCsv(text, acc.id, acc.label, csvMonthFallback)
      if (parsed.length === 0) {
        throw new Error('No se encontraron filas válidas de costos en el CSV. Verificá que sea un CSV exportado de Facturación de Google Cloud.')
      }
      const res = await fetch('/api/admin/cloud-billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'import_records', records: parsed }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Error importando CSV')
      setStatusMsg(`✅ Importados ${data.count} proyectos/meses desde CSV.`)
      setActiveTool('none')
      await loadData(false)
    } catch (err) {
      setStatusMsg(`❌ ${err instanceof Error ? err.message : 'Error'}`)
    } finally {
      setSaving(false)
    }
  }

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!manualProjectId.trim()) return
    setSaving(true)
    setStatusMsg('')
    try {
      const acc = accountOptions.find(a => a.id === manualAccountId) || {
        id: manualAccountId || 'cuenta-1',
        label: manualAccountId || 'Cuenta GCP',
      }
      const val = Number(manualCost) || 0
      const res = await fetch('/api/admin/cloud-billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'import_records',
          records: [
            {
              month: manualMonth,
              projectId: manualProjectId.trim(),
              projectName: manualProjectName.trim() || manualProjectId.trim(),
              billingAccountId: acc.id,
              billingAccountLabel: acc.label,
              cost: val,
              credits: 0,
              netCost: val,
              currency: 'USD',
              services: [],
              source: 'manual',
            },
          ],
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Error guardando registro')
      setManualProjectId('')
      setManualProjectName('')
      setManualCost('')
      setStatusMsg('✅ Registro guardado.')
      setActiveTool('none')
      await loadData(false)
    } catch (err) {
      setStatusMsg(`❌ ${err instanceof Error ? err.message : 'Error'}`)
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteRecord = async (id?: string) => {
    if (!id) return
    try {
      await fetch('/api/admin/cloud-billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete_record', id }),
      })
      await loadData(false)
    } catch {
      // ignore
    }
  }

  const cardStyle: React.CSSProperties = {
    background: 'rgba(15, 23, 42, 0.65)',
    backdropFilter: 'blur(16px)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    borderRadius: 20,
    padding: '1.5rem',
    boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.5)',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  }

  const inputStyle: React.CSSProperties = {
    background: 'rgba(2, 6, 23, 0.6)',
    border: '1px solid rgba(255, 255, 255, 0.14)',
    borderRadius: 10,
    padding: '0.55rem 0.75rem',
    color: '#fff',
    fontFamily: 'var(--font-mono)',
    fontSize: '0.8rem',
    width: '100%',
  }

  const usdRate = config.usdToArsRate || 0

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem', paddingBottom: '4rem' }}>
      {/* ── 1. NAVEGACIÓN SUPERIOR DE PANELES ─────────────────────────────────── */}
      <div style={{ display: 'flex', gap: '0.75rem', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: '1rem', flexWrap: 'wrap' }}>
        <Link
          href="/admin/estadisticas/web"
          style={{
            padding: '0.65rem 1.25rem',
            borderRadius: 12,
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            color: 'var(--color-muted)',
            fontFamily: 'var(--font-ui)',
            fontSize: '0.875rem',
            fontWeight: 500,
            textDecoration: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <span>🌐</span> Estadísticas Web & Telemetría
        </Link>
        <Link
          href="/admin/estadisticas/clientes"
          style={{
            padding: '0.65rem 1.25rem',
            borderRadius: 12,
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            color: 'var(--color-muted)',
            fontFamily: 'var(--font-ui)',
            fontSize: '0.875rem',
            fontWeight: 500,
            textDecoration: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <span>💼</span> Salud Financiera de Clientes
        </Link>
        <Link
          href="/admin/estadisticas/consumo"
          style={{
            padding: '0.65rem 1.25rem',
            borderRadius: 12,
            background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.18), rgba(34, 211, 238, 0.12))',
            border: '1px solid rgba(16, 185, 129, 0.45)',
            color: '#34d399',
            fontFamily: 'var(--font-ui)',
            fontSize: '0.875rem',
            fontWeight: 700,
            textDecoration: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            boxShadow: '0 0 16px rgba(16, 185, 129, 0.15)',
          }}
        >
          <span>☁️</span> Consumo Firebase & GCP
        </Link>
      </div>

      {/* ── 2. HEADER Y CONTROLES ──────────────────────────────────────────────── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 700, color: '#fff', margin: 0 }}>
            Consumo Real por App (Firebase & Google Cloud)
          </h1>
          <p style={{ color: 'var(--color-muted)', fontSize: '0.875rem', margin: '0.35rem 0 0' }}>
            Unificado de todas tus cuentas de facturación en un solo panel mensual y mes a mes.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            value={selectedMonth}
            onChange={e => setSelectedMonth(e.target.value)}
            style={{
              background: 'rgba(15, 23, 42, 0.85)',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              borderRadius: 10,
              padding: '0.5rem 0.85rem',
              color: '#fff',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.8rem',
            }}
          >
            {availableMonths.map(m => (
              <option key={m} value={m}>
                {formatMonthLabel(m)}
              </option>
            ))}
          </select>

          <select
            value={selectedAccount}
            onChange={e => setSelectedAccount(e.target.value)}
            style={{
              background: 'rgba(15, 23, 42, 0.85)',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              borderRadius: 10,
              padding: '0.5rem 0.85rem',
              color: '#fff',
              fontFamily: 'var(--font-ui)',
              fontSize: '0.8rem',
            }}
          >
            <option value="ALL">Todas las cuentas ({accountOptions.length})</option>
            {accountOptions.map(a => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>

          <button
            onClick={() => loadData(true)}
            disabled={refreshing}
            style={{
              padding: '0.5rem 0.9rem',
              borderRadius: 10,
              border: '1px solid rgba(34, 211, 238, 0.35)',
              background: 'rgba(34, 211, 238, 0.12)',
              color: '#22d3ee',
              fontFamily: 'var(--font-ui)',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: refreshing ? 'wait' : 'pointer',
            }}
          >
            {refreshing ? 'Sincronizando...' : '↻ Sincronizar BigQuery'}
          </button>

          <button
            onClick={() => setActiveTool(t => (t === 'csv' ? 'none' : 'csv'))}
            style={{
              padding: '0.5rem 0.9rem',
              borderRadius: 10,
              border: '1px solid rgba(255, 255, 255, 0.15)',
              background: activeTool === 'csv' ? 'rgba(168, 85, 247, 0.2)' : 'rgba(255, 255, 255, 0.05)',
              color: '#e2e8f0',
              fontFamily: 'var(--font-ui)',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            📄 Importar CSV
          </button>

          <button
            onClick={() => setActiveTool(t => (t === 'manual' ? 'none' : 'manual'))}
            style={{
              padding: '0.5rem 0.9rem',
              borderRadius: 10,
              border: '1px solid rgba(255, 255, 255, 0.15)',
              background: activeTool === 'manual' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255, 255, 255, 0.05)',
              color: '#e2e8f0',
              fontFamily: 'var(--font-ui)',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            + Carga Manual
          </button>

          <button
            onClick={() => setActiveTool(t => (t === 'config' ? 'none' : 'config'))}
            style={{
              padding: '0.5rem 0.9rem',
              borderRadius: 10,
              border: '1px solid rgba(255, 255, 255, 0.15)',
              background: activeTool === 'config' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(255, 255, 255, 0.05)',
              color: '#e2e8f0',
              fontFamily: 'var(--font-ui)',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            ⚙️ Configurar Cuentas
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          style={{
            padding: '0.85rem 1.25rem',
            borderRadius: 12,
            background: statusMsg.startsWith('❌') ? 'rgba(239, 68, 68, 0.12)' : 'rgba(16, 185, 129, 0.12)',
            border: `1px solid ${statusMsg.startsWith('❌') ? 'rgba(239, 68, 68, 0.35)' : 'rgba(16, 185, 129, 0.35)'}`,
            color: '#fff',
            fontSize: '0.85rem',
          }}
        >
          {statusMsg}
        </div>
      )}

      {errors.length > 0 && (
        <div
          style={{
            padding: '0.85rem 1.25rem',
            borderRadius: 12,
            background: 'rgba(245, 158, 11, 0.1)',
            border: '1px solid rgba(245, 158, 11, 0.35)',
            color: '#fcd34d',
            fontSize: '0.8rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.25rem',
          }}
        >
          <strong>Avisos de conexión BigQuery:</strong>
          {errors.map((e, i) => (
            <span key={i}>{e}</span>
          ))}
        </div>
      )}

      {/* ── 3. PANELES DE CONFIGURACIÓN / IMPORTACIÓN / CARGA MANUAL ──────────── */}
      {activeTool === 'config' && (
        <div style={cardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h2 style={{ margin: 0, fontSize: '1.1rem', color: '#fff' }}>
              Configurar Cuentas de Facturación de Google Cloud
            </h2>
            <button
              onClick={() =>
                setEditAccounts(prev => [
                  ...prev,
                  { id: `cuenta-${prev.length + 1}`, label: `Cuenta ${prev.length + 1}`, billingAccountId: '', bigqueryTable: '', currency: 'USD' },
                ])
              }
              style={{
                padding: '0.4rem 0.75rem',
                borderRadius: 8,
                border: '1px solid rgba(34, 211, 238, 0.4)',
                background: 'rgba(34, 211, 238, 0.1)',
                color: '#22d3ee',
                fontSize: '0.75rem',
                cursor: 'pointer',
              }}
            >
              + Agregar cuenta
            </button>
          </div>

          <div
            style={{
              padding: '0.85rem 1rem',
              borderRadius: 12,
              background: 'rgba(34, 211, 238, 0.06)',
              border: '1px solid rgba(34, 211, 238, 0.2)',
              fontSize: '0.78rem',
              color: '#cbd5e1',
              lineHeight: 1.55,
            }}
          >
            <strong>Cómo conectar automáticamente tus 2 cuentas de Google Cloud:</strong>
            <ol style={{ margin: '0.35rem 0 0 1.2rem', padding: 0 }}>
              <li>En cada cuenta de facturación en <strong>Google Cloud Console → Facturación → Exportación de facturación → BigQuery</strong>, activá <em>Costo de uso estándar</em> hacia un dataset (puede ser en <code>kevdev-1234</code> o en cualquier proyecto).</li>
              <li>Si el dataset está en otro proyecto/cuenta, dale rol <code>Visualizador de datos de BigQuery</code> y <code>Usuario de trabajos de BigQuery</code> a <code>firebase-adminsdk-fbsvc@kevdev-1234.iam.gserviceaccount.com</code> (o pegá el JSON de una Service Account de esa cuenta abajo).</li>
              <li>Pegá el nombre completo de la tabla (ej: <code>kevdev-1234.billing_export.gcp_billing_export_v1_XXXXXX_XXXXXX_XXXXXX</code>).</li>
            </ol>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {editAccounts.map((acc, idx) => (
              <div
                key={acc.id || idx}
                style={{
                  padding: '1rem',
                  borderRadius: 12,
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '0.75rem',
                }}
              >
                <div>
                  <label style={{ fontSize: '0.72rem', color: 'var(--color-muted)' }}>Nombre visible</label>
                  <input
                    style={inputStyle}
                    value={acc.label}
                    onChange={e =>
                      setEditAccounts(prev => prev.map((a, i) => (i === idx ? { ...a, label: e.target.value } : a)))
                    }
                    placeholder="Ej: Cuenta Principal"
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', color: 'var(--color-muted)' }}>ID Cuenta de Facturación</label>
                  <input
                    style={inputStyle}
                    value={acc.billingAccountId}
                    onChange={e =>
                      setEditAccounts(prev =>
                        prev.map((a, i) => (i === idx ? { ...a, billingAccountId: e.target.value } : a))
                      )
                    }
                    placeholder="01ABCD-234567-89EFGH"
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', color: 'var(--color-muted)' }}>Tabla BigQuery Export (opcional)</label>
                  <input
                    style={inputStyle}
                    value={acc.bigqueryTable || ''}
                    onChange={e =>
                      setEditAccounts(prev =>
                        prev.map((a, i) => (i === idx ? { ...a, bigqueryTable: e.target.value } : a))
                      )
                    }
                    placeholder="proyecto.dataset.gcp_billing_export_v1_..."
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', color: 'var(--color-muted)' }}>JSON Service Account (solo si otra org)</label>
                  <input
                    style={inputStyle}
                    type="password"
                    value={acc.serviceAccountJson || ''}
                    onChange={e =>
                      setEditAccounts(prev =>
                        prev.map((a, i) => (i === idx ? { ...a, serviceAccountJson: e.target.value } : a))
                      )
                    }
                    placeholder="Opcional: pegar JSON de credenciales"
                  />
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <label style={{ fontSize: '0.8rem', color: 'var(--color-muted)' }}>Cotización USD → ARS (opcional, 0 = solo USD):</label>
              <input
                style={{ ...inputStyle, width: 130 }}
                type="number"
                value={editUsdRate}
                onChange={e => setEditUsdRate(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                onClick={() => setActiveTool('none')}
                style={{
                  padding: '0.55rem 1rem',
                  borderRadius: 10,
                  border: '1px solid rgba(255,255,255,0.12)',
                  background: 'transparent',
                  color: 'var(--color-muted)',
                  cursor: 'pointer',
                }}
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveConfig}
                disabled={saving}
                style={{
                  padding: '0.55rem 1.25rem',
                  borderRadius: 10,
                  border: 'none',
                  background: '#10b981',
                  color: '#000',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {saving ? 'Guardando...' : 'Guardar y Sincronizar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTool === 'csv' && (
        <div style={cardStyle}>
          <h2 style={{ margin: 0, fontSize: '1.1rem', color: '#fff' }}>
            Importar CSV desde Google Cloud Billing Console
          </h2>
          <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--color-muted)' }}>
            En Google Cloud Console → <strong>Facturación → Tabla de costos</strong> (o <strong>Informes</strong>), exportá el CSV de cualquiera de tus dos cuentas y subilo acá para cargar meses actuales o históricos al instante.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
            <div>
              <label style={{ fontSize: '0.72rem', color: 'var(--color-muted)' }}>Cuenta de Facturación</label>
              <select
                style={inputStyle}
                value={csvAccountId}
                onChange={e => setCsvAccountId(e.target.value)}
              >
                {accountOptions.length === 0 ? (
                  <option value="cuenta-1">Cuenta Principal</option>
                ) : (
                  accountOptions.map(a => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))
                )}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '0.72rem', color: 'var(--color-muted)' }}>Mes por defecto (si el CSV no trae columna mes)</label>
              <input
                style={inputStyle}
                type="month"
                value={csvMonthFallback}
                onChange={e => setCsvMonthFallback(e.target.value)}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.72rem', color: 'var(--color-muted)' }}>Archivo CSV</label>
              <input
                style={inputStyle}
                type="file"
                accept=".csv,text/csv"
                disabled={saving}
                onChange={e => {
                  const f = e.target.files?.[0]
                  if (f) handleCsvUpload(f)
                }}
              />
            </div>
          </div>
        </div>
      )}

      {activeTool === 'manual' && (
        <form onSubmit={handleManualSubmit} style={cardStyle}>
          <h2 style={{ margin: 0, fontSize: '1.1rem', color: '#fff' }}>Carga / Ajuste Manual</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
            <div>
              <label style={{ fontSize: '0.72rem', color: 'var(--color-muted)' }}>Mes</label>
              <input style={inputStyle} type="month" value={manualMonth} onChange={e => setManualMonth(e.target.value)} required />
            </div>
            <div>
              <label style={{ fontSize: '0.72rem', color: 'var(--color-muted)' }}>Cuenta de Facturación</label>
              <select style={inputStyle} value={manualAccountId} onChange={e => setManualAccountId(e.target.value)}>
                {accountOptions.length === 0 ? (
                  <option value="cuenta-1">Cuenta Principal</option>
                ) : (
                  accountOptions.map(a => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))
                )}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '0.72rem', color: 'var(--color-muted)' }}>Project ID (Firebase)</label>
              <input
                style={inputStyle}
                value={manualProjectId}
                onChange={e => setManualProjectId(e.target.value)}
                placeholder="ej: kevdev-1234"
                required
              />
            </div>
            <div>
              <label style={{ fontSize: '0.72rem', color: 'var(--color-muted)' }}>Nombre App</label>
              <input
                style={inputStyle}
                value={manualProjectName}
                onChange={e => setManualProjectName(e.target.value)}
                placeholder="ej: KevDev Web"
              />
            </div>
            <div>
              <label style={{ fontSize: '0.72rem', color: 'var(--color-muted)' }}>Consumo Neto (USD)</label>
              <input
                style={inputStyle}
                type="number"
                step="0.01"
                value={manualCost}
                onChange={e => setManualCost(e.target.value)}
                placeholder="0.00"
                required
              />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={() => setActiveTool('none')}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: 10,
                border: '1px solid rgba(255,255,255,0.12)',
                background: 'transparent',
                color: 'var(--color-muted)',
                cursor: 'pointer',
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{
                padding: '0.5rem 1.2rem',
                borderRadius: 10,
                border: 'none',
                background: '#10b981',
                color: '#000',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      )}

      {/* ── 4. KPI CARDS ───────────────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '1.25rem' }}>
        <div style={cardStyle}>
          <span style={{ fontSize: '0.78rem', color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Consumo Total · {formatMonthLabel(selectedMonth)}
          </span>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#fff', fontFamily: 'var(--font-mono)' }}>
            {loading ? '...' : formatUSD(totalCurrentMonth)}
          </div>
          {usdRate > 0 && (
            <span style={{ fontSize: '0.8rem', color: '#34d399', fontFamily: 'var(--font-mono)' }}>
              ≈ {formatARS(totalCurrentMonth * usdRate)}
            </span>
          )}
          <span style={{ fontSize: '0.75rem', color: momDeltaPct === null ? 'var(--color-muted)' : momDeltaPct > 0 ? '#f87171' : '#34d399' }}>
            {momDeltaPct === null
              ? `Mes anterior (${formatMonthLabel(prevMonth)}): ${formatUSD(totalPrevMonth)}`
              : `${momDeltaPct > 0 ? '▲' : '▼'} ${Math.abs(momDeltaPct).toFixed(1)}% vs ${formatMonthLabel(prevMonth)} (${formatUSD(totalPrevMonth)})`}
          </span>
        </div>

        <div style={cardStyle}>
          <span style={{ fontSize: '0.78rem', color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Apps / Proyectos Activos
          </span>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#22d3ee', fontFamily: 'var(--font-mono)' }}>
            {loading ? '...' : currentMonthRecords.length}
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--color-muted)' }}>
            {currentMonthRecords[0]
              ? `Mayor consumo: ${currentMonthRecords[0].projectName} (${formatUSD(currentMonthRecords[0].netCost)})`
              : 'Sin registros en este mes'}
          </span>
        </div>

        {totalByAccount.map(acc => (
          <div key={acc.id} style={cardStyle}>
            <span style={{ fontSize: '0.78rem', color: 'var(--color-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              {acc.label}
            </span>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: acc.color, fontFamily: 'var(--font-mono)' }}>
              {loading ? '...' : formatUSD(acc.total)}
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--color-muted)' }}>
              {totalCurrentMonth > 0
                ? `${((acc.total / totalCurrentMonth) * 100).toFixed(1)}% del total mensual`
                : '0% del total mensual'}
            </span>
          </div>
        ))}
      </div>

      {/* ── 5. EVOLUCIÓN MES A MES ─────────────────────────────────────────────── */}
      <div style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: '1.05rem', color: '#fff' }}>Evolución Mes a Mes (Últimos 6 meses)</h2>
          <span style={{ fontSize: '0.75rem', color: 'var(--color-muted)', fontFamily: 'var(--font-mono)' }}>
            {selectedAccount === 'ALL' ? 'Todas las cuentas unificadas' : selectedAccount}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.max(1, monthlySeries.length)}, 1fr)`, gap: '0.85rem', alignItems: 'end', height: 180, paddingTop: '1.25rem' }}>
          {monthlySeries.map(item => {
            const pct = Math.max(4, (item.total / maxMonthlyTotal) * 100)
            const isSelected = item.month === selectedMonth
            return (
              <button
                key={item.month}
                onClick={() => setSelectedMonth(item.month)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.45rem',
                  height: '100%',
                  justifyContent: 'flex-end',
                }}
              >
                <span style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: isSelected ? '#34d399' : '#cbd5e1', fontWeight: isSelected ? 700 : 500 }}>
                  {formatUSD(item.total)}
                </span>
                <div
                  style={{
                    width: '100%',
                    maxWidth: 64,
                    height: `${pct}%`,
                    borderRadius: '10px 10px 4px 4px',
                    background: isSelected
                      ? 'linear-gradient(180deg, #34d399, #059669)'
                      : 'linear-gradient(180deg, rgba(34,211,238,0.55), rgba(34,211,238,0.18))',
                    border: isSelected ? '1px solid #34d399' : '1px solid rgba(34,211,238,0.3)',
                    transition: 'all 0.25s ease',
                  }}
                />
                <span style={{ fontSize: '0.75rem', color: isSelected ? '#fff' : 'var(--color-muted)', fontWeight: isSelected ? 700 : 400 }}>
                  {item.label}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* ── 6. DETALLE POR APP / PROYECTO ──────────────────────────────────────── */}
      <div style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.05rem', color: '#fff' }}>
            Consumo por Proyecto · {formatMonthLabel(selectedMonth)}
          </h2>
          <span style={{ fontSize: '0.75rem', color: 'var(--color-muted)' }}>
            Hacé clic en un proyecto para ver el desglose por servicio (Firestore, Cloud Run, Storage, etc.)
          </span>
        </div>

        {currentMonthRecords.length === 0 ? (
          <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: 'var(--color-muted)', fontSize: '0.875rem' }}>
            Todavía no hay datos cargados para <strong>{formatMonthLabel(selectedMonth)}</strong>.
            <br />
            Configurá tus 2 cuentas de BigQuery Export en <strong>⚙️ Configurar Cuentas</strong> o subí un export en <strong>📄 Importar CSV</strong>.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: 'var(--color-muted)', textAlign: 'left' }}>
                  <th style={{ padding: '0.7rem 0.5rem' }}>App / Proyecto</th>
                  <th style={{ padding: '0.7rem 0.5rem' }}>Cuenta Facturación</th>
                  <th style={{ padding: '0.7rem 0.5rem', textAlign: 'right' }}>Bruto</th>
                  <th style={{ padding: '0.7rem 0.5rem', textAlign: 'right' }}>Créditos</th>
                  <th style={{ padding: '0.7rem 0.5rem', textAlign: 'right' }}>Neto Real</th>
                  <th style={{ padding: '0.7rem 0.5rem', textAlign: 'right' }}>vs {formatMonthLabel(prevMonth)}</th>
                  <th style={{ padding: '0.7rem 0.5rem', textAlign: 'center' }}>Origen</th>
                  <th style={{ padding: '0.7rem 0.5rem' }}></th>
                </tr>
              </thead>
              <tbody>
                {currentMonthRecords.map(r => {
                  const rowKey = r.id || `${r.month}__${r.billingAccountId}__${r.projectId}`
                  const isOpen = expandedRow === rowKey
                  const prevVal = prevMonthMap.get(`${r.billingAccountId}__${r.projectId}`)
                  const delta = prevVal && prevVal > 0 ? ((r.netCost - prevVal) / prevVal) * 100 : null

                  return (
                    <Fragment key={rowKey}>
                      <tr
                        onClick={() => setExpandedRow(isOpen ? null : rowKey)}
                        style={{
                          borderBottom: '1px solid rgba(255,255,255,0.06)',
                          cursor: 'pointer',
                          background: isOpen ? 'rgba(255,255,255,0.04)' : 'transparent',
                        }}
                      >
                        <td style={{ padding: '0.8rem 0.5rem' }}>
                          <div style={{ fontWeight: 600, color: '#fff' }}>{r.projectName}</div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--color-muted)', fontFamily: 'var(--font-mono)' }}>
                            {r.projectId}
                          </div>
                        </td>
                        <td style={{ padding: '0.8rem 0.5rem', color: '#cbd5e1' }}>
                          {r.billingAccountLabel || r.billingAccountId}
                        </td>
                        <td style={{ padding: '0.8rem 0.5rem', textAlign: 'right', fontFamily: 'var(--font-mono)', color: '#cbd5e1' }}>
                          {formatUSD(r.cost)}
                        </td>
                        <td style={{ padding: '0.8rem 0.5rem', textAlign: 'right', fontFamily: 'var(--font-mono)', color: '#34d399' }}>
                          {r.credits !== 0 ? formatUSD(r.credits) : '—'}
                        </td>
                        <td style={{ padding: '0.8rem 0.5rem', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#fff' }}>
                          {formatUSD(r.netCost)}
                          {usdRate > 0 && (
                            <div style={{ fontSize: '0.7rem', color: '#34d399', fontWeight: 500 }}>
                              {formatARS(r.netCost * usdRate)}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '0.8rem 0.5rem', textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: delta === null ? 'var(--color-muted)' : delta > 0 ? '#f87171' : '#34d399' }}>
                          {delta === null ? '—' : `${delta > 0 ? '+' : ''}${delta.toFixed(1)}%`}
                        </td>
                        <td style={{ padding: '0.8rem 0.5rem', textAlign: 'center' }}>
                          <span
                            style={{
                              fontSize: '0.7rem',
                              padding: '0.2rem 0.55rem',
                              borderRadius: 99,
                              background:
                                r.source === 'bigquery'
                                  ? 'rgba(34, 211, 238, 0.15)'
                                  : r.source === 'csv'
                                    ? 'rgba(168, 85, 247, 0.15)'
                                    : 'rgba(255, 255, 255, 0.08)',
                              color:
                                r.source === 'bigquery'
                                  ? '#22d3ee'
                                  : r.source === 'csv'
                                    ? '#c084fc'
                                    : '#cbd5e1',
                              fontFamily: 'var(--font-mono)',
                            }}
                          >
                            {r.source}
                          </span>
                        </td>
                        <td style={{ padding: '0.8rem 0.5rem', textAlign: 'right' }}>
                          {r.source !== 'bigquery' && (
                            <button
                              onClick={e => {
                                e.stopPropagation()
                                handleDeleteRecord(r.id)
                              }}
                              title="Eliminar registro"
                              style={{
                                background: 'none',
                                border: 'none',
                                color: 'var(--color-muted)',
                                cursor: 'pointer',
                                fontSize: '0.8rem',
                              }}
                            >
                              🗑
                            </button>
                          )}
                        </td>
                      </tr>
                      {isOpen && (
                        <tr style={{ background: 'rgba(2, 6, 23, 0.45)' }}>
                          <td colSpan={8} style={{ padding: '0.85rem 1rem' }}>
                            {r.services && r.services.length > 0 ? (
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
                                {r.services.map(svc => (
                                  <div
                                    key={svc.service}
                                    style={{
                                      padding: '0.45rem 0.75rem',
                                      borderRadius: 10,
                                      background: 'rgba(255,255,255,0.04)',
                                      border: '1px solid rgba(255,255,255,0.08)',
                                      fontSize: '0.78rem',
                                      display: 'flex',
                                      gap: '0.5rem',
                                    }}
                                  >
                                    <span style={{ color: '#cbd5e1' }}>{svc.service}:</span>
                                    <span style={{ color: '#fff', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                                      {formatUSD(svc.cost)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <span style={{ fontSize: '0.78rem', color: 'var(--color-muted)' }}>
                                Sin desglose de servicios para este registro.
                              </span>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
