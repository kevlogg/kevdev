import { NextRequest, NextResponse } from 'next/server'
import {
  getCloudBillingConfig,
  saveCloudBillingConfig,
  maskConfigForClient,
  queryBigQueryForAccount,
  getStoredSnapshots,
  upsertSnapshots,
  deleteSnapshot,
  type CloudBillingConfig,
  type ProjectUsageRecord,
} from '@/lib/cloud-billing'

export async function GET(req: NextRequest) {
  try {
    const monthsBack = Number(req.nextUrl.searchParams.get('months') || '6')
    const refresh = req.nextUrl.searchParams.get('refresh') !== '0'

    const config = await getCloudBillingConfig()
    const snapshots = await getStoredSnapshots()

    const bqErrors: string[] = []
    const bqRecords: ProjectUsageRecord[] = []

    if (refresh && config.accounts.length > 0) {
      const results = await Promise.all(
        config.accounts
          .filter(a => Boolean(a.bigqueryTable))
          .map(a => queryBigQueryForAccount(a, monthsBack))
      )

      for (const r of results) {
        if (r.error) bqErrors.push(r.error)
        if (r.records.length > 0) bqRecords.push(...r.records)
      }

      if (bqRecords.length > 0) {
        await upsertSnapshots(bqRecords).catch(err =>
          console.warn('[cloud-billing] Failed caching BigQuery snapshots:', err)
        )
      }
    }

    // Merge BigQuery live records over stored snapshots by key
    const mergedMap = new Map<string, ProjectUsageRecord>()
    for (const snap of snapshots) {
      const key = `${snap.month}__${snap.billingAccountId}__${snap.projectId}`
      mergedMap.set(key, snap)
    }
    for (const live of bqRecords) {
      const key = `${live.month}__${live.billingAccountId}__${live.projectId}`
      mergedMap.set(key, live)
    }

    const records = Array.from(mergedMap.values()).sort((a, b) => {
      if (b.month !== a.month) return b.month.localeCompare(a.month)
      return b.netCost - a.netCost
    })

    return NextResponse.json({
      config: maskConfigForClient(config),
      records,
      errors: bqErrors,
    })
  } catch (err) {
    console.error('[api/admin/cloud-billing GET]', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error interno' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const action = body?.action as string

    if (action === 'save_config') {
      const config = body.config as CloudBillingConfig
      await saveCloudBillingConfig(config)
      const saved = await getCloudBillingConfig()
      return NextResponse.json({ ok: true, config: maskConfigForClient(saved) })
    }

    if (action === 'import_records') {
      const records = Array.isArray(body.records) ? (body.records as ProjectUsageRecord[]) : []
      if (records.length === 0) {
        return NextResponse.json({ error: 'No se recibieron registros para importar' }, { status: 400 })
      }
      const nowIso = new Date().toISOString()
      const normalized: ProjectUsageRecord[] = records.map(r => ({
        id: `${r.month}__${r.billingAccountId}__${r.projectId}`,
        month: String(r.month).slice(0, 7),
        projectId: String(r.projectId || 'sin-proyecto').trim(),
        projectName: String(r.projectName || r.projectId || 'Sin nombre').trim(),
        billingAccountId: String(r.billingAccountId || 'default').trim(),
        billingAccountLabel: String(r.billingAccountLabel || 'Cuenta GCP').trim(),
        cost: Number(r.cost) || 0,
        credits: Number(r.credits) || 0,
        netCost: Number(r.netCost ?? (Number(r.cost) || 0) + (Number(r.credits) || 0)),
        currency: String(r.currency || 'USD'),
        services: Array.isArray(r.services) ? r.services : [],
        source: r.source === 'csv' ? 'csv' : 'manual',
        updatedAt: nowIso,
      }))
      await upsertSnapshots(normalized)
      return NextResponse.json({ ok: true, count: normalized.length })
    }

    if (action === 'delete_record') {
      const id = String(body.id || '').trim()
      if (!id) {
        return NextResponse.json({ error: 'Falta id' }, { status: 400 })
      }
      await deleteSnapshot(id)
      return NextResponse.json({ ok: true })
    }

    return NextResponse.json({ error: 'Acción no válida' }, { status: 400 })
  } catch (err) {
    console.error('[api/admin/cloud-billing POST]', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error interno' },
      { status: 500 }
    )
  }
}
