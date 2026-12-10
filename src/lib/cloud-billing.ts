import { applicationDefault, cert } from 'firebase-admin/app'
import { adminDb } from './firebase-admin'

export interface BillingAccountConfig {
  id: string
  label: string // e.g. "Cuenta Principal" / "Cuenta Clientes"
  billingAccountId: string // e.g. "01ABCD-234567-89EFGH"
  bigqueryTable?: string // e.g. "kevdev-1234.billing_export.gcp_billing_export_v1_01ABCD_234567_89EFGH"
  bigqueryProjectId?: string // project where the query job runs (defaults to table's project or kevdev-1234)
  currency?: string // "USD" | "ARS"
  serviceAccountJson?: string // optional JSON if BigQuery dataset lives in another GCP org/account
}

export interface ServiceBreakdown {
  service: string
  cost: number
}

export interface ProjectUsageRecord {
  id?: string
  month: string // "YYYY-MM"
  projectId: string
  projectName: string
  billingAccountId: string
  billingAccountLabel: string
  cost: number
  credits: number
  netCost: number
  currency: string
  services: ServiceBreakdown[]
  source: 'bigquery' | 'csv' | 'manual'
  updatedAt: string
}

export interface CloudBillingConfig {
  accounts: BillingAccountConfig[]
  usdToArsRate?: number
  updatedAt?: string
}

const CONFIG_DOC = 'adminConfig/cloudBilling'
const SNAPSHOTS_COL = 'cloudBillingSnapshots'

export async function getCloudBillingConfig(): Promise<CloudBillingConfig> {
  try {
    const snap = await adminDb.doc(CONFIG_DOC).get()
    if (!snap.exists) {
      return { accounts: [], usdToArsRate: 0 }
    }
    const data = snap.data() as CloudBillingConfig
    return {
      accounts: Array.isArray(data.accounts) ? data.accounts : [],
      usdToArsRate: typeof data.usdToArsRate === 'number' ? data.usdToArsRate : 0,
      updatedAt: data.updatedAt,
    }
  } catch (err) {
    console.warn('[cloud-billing] Error reading config:', err)
    return { accounts: [], usdToArsRate: 0 }
  }
}

export async function saveCloudBillingConfig(config: CloudBillingConfig): Promise<void> {
  // Preserve existing serviceAccountJson if masked in UI
  const existing = await getCloudBillingConfig()
  const existingById = new Map(existing.accounts.map(a => [a.id, a]))

  const sanitizedAccounts = config.accounts.map(acc => {
    const prev = existingById.get(acc.id)
    const saJson =
      acc.serviceAccountJson === '__MASKED__' && prev?.serviceAccountJson
        ? prev.serviceAccountJson
        : acc.serviceAccountJson?.trim() || undefined
    return {
      id: acc.id,
      label: acc.label.trim() || 'Cuenta GCP',
      billingAccountId: acc.billingAccountId.trim(),
      bigqueryTable: acc.bigqueryTable?.trim() || '',
      bigqueryProjectId: acc.bigqueryProjectId?.trim() || '',
      currency: acc.currency || 'USD',
      ...(saJson ? { serviceAccountJson: saJson } : {}),
    }
  })

  await adminDb.doc(CONFIG_DOC).set({
    accounts: sanitizedAccounts,
    usdToArsRate: Number(config.usdToArsRate) || 0,
    updatedAt: new Date().toISOString(),
  })
}

export function maskConfigForClient(config: CloudBillingConfig): CloudBillingConfig {
  return {
    ...config,
    accounts: config.accounts.map(a => ({
      ...a,
      serviceAccountJson: a.serviceAccountJson ? '__MASKED__' : '',
    })),
  }
}

async function getAccessTokenForAccount(acc: BillingAccountConfig): Promise<string> {
  if (acc.serviceAccountJson && acc.serviceAccountJson !== '__MASKED__') {
    const parsed = JSON.parse(acc.serviceAccountJson)
    const credential = cert(parsed)
    const token = await credential.getAccessToken()
    return token.access_token
  }

  const rawPrivateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL
  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'kevdev-1234'

  if (clientEmail && rawPrivateKey && rawPrivateKey.includes('BEGIN PRIVATE KEY')) {
    const credential = cert({
      projectId,
      clientEmail,
      privateKey: rawPrivateKey.replace(/\\n/g, '\n'),
    })
    const token = await credential.getAccessToken()
    return token.access_token
  }

  const token = await applicationDefault().getAccessToken()
  return token.access_token
}

interface BigQueryRow {
  f: Array<{ v: string | null }>
}

export async function queryBigQueryForAccount(
  acc: BillingAccountConfig,
  monthsBack = 6
): Promise<{ records: ProjectUsageRecord[]; error?: string }> {
  if (!acc.bigqueryTable) {
    return { records: [] }
  }

  const cleanTable = acc.bigqueryTable.replace(/`/g, '').trim()
  const tableParts = cleanTable.split('.')
  const runProjectId =
    acc.bigqueryProjectId?.trim() ||
    (tableParts.length === 3 ? tableParts[0] : '') ||
    process.env.FIREBASE_ADMIN_PROJECT_ID ||
    'kevdev-1234'

  const sql = `
    SELECT
      FORMAT('%s-%s', SUBSTR(invoice.month, 1, 4), SUBSTR(invoice.month, 5, 2)) AS month,
      COALESCE(project.id, 'sin-proyecto') AS project_id,
      COALESCE(project.name, project.id, 'Sin proyecto') AS project_name,
      COALESCE(service.description, 'Otros') AS service_name,
      COALESCE(currency, '${acc.currency || 'USD'}') AS currency,
      SUM(cost) AS gross_cost,
      SUM(IFNULL((SELECT SUM(c.amount) FROM UNNEST(credits) c), 0)) AS total_credits
    FROM \`${cleanTable}\`
    WHERE invoice.month >= FORMAT_DATE('%Y%m', DATE_SUB(CURRENT_DATE(), INTERVAL ${Math.max(1, monthsBack)} MONTH))
    GROUP BY 1, 2, 3, 4, 5
    HAVING ABS(SUM(cost)) > 0.0001 OR ABS(SUM(IFNULL((SELECT SUM(c.amount) FROM UNNEST(credits) c), 0))) > 0.0001
    ORDER BY month DESC, gross_cost DESC
  `

  try {
    const token = await getAccessTokenForAccount(acc)
    const res = await fetch(
      `https://bigquery.googleapis.com/bigquery/v2/projects/${encodeURIComponent(runProjectId)}/queries`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: sql,
          useLegacySql: false,
          timeoutMs: 25000,
        }),
      }
    )

    if (!res.ok) {
      const errText = await res.text()
      return {
        records: [],
        error: `BigQuery (${acc.label}): HTTP ${res.status} - ${errText.slice(0, 220)}`,
      }
    }

    const data = await res.json()
    const rows: BigQueryRow[] = Array.isArray(data.rows) ? data.rows : []

    // Aggregate per (month, projectId)
    const grouped = new Map<string, ProjectUsageRecord>()
    const nowIso = new Date().toISOString()

    for (const row of rows) {
      const month = row.f[0]?.v || ''
      const projectId = row.f[1]?.v || 'sin-proyecto'
      const projectName = row.f[2]?.v || projectId
      const serviceName = row.f[3]?.v || 'Otros'
      const currency = row.f[4]?.v || acc.currency || 'USD'
      const grossCost = Number(row.f[5]?.v || 0)
      const credits = Number(row.f[6]?.v || 0)
      const net = grossCost + credits

      if (!month) continue
      const key = `${month}__${acc.billingAccountId || acc.id}__${projectId}`

      let rec = grouped.get(key)
      if (!rec) {
        rec = {
          id: key,
          month,
          projectId,
          projectName,
          billingAccountId: acc.billingAccountId || acc.id,
          billingAccountLabel: acc.label,
          cost: 0,
          credits: 0,
          netCost: 0,
          currency,
          services: [],
          source: 'bigquery',
          updatedAt: nowIso,
        }
        grouped.set(key, rec)
      }

      rec.cost += grossCost
      rec.credits += credits
      rec.netCost += net

      const existingSvc = rec.services.find(s => s.service === serviceName)
      if (existingSvc) {
        existingSvc.cost += net
      } else {
        rec.services.push({ service: serviceName, cost: net })
      }
    }

    const records = Array.from(grouped.values()).map(r => ({
      ...r,
      cost: Math.round(r.cost * 10000) / 10000,
      credits: Math.round(r.credits * 10000) / 10000,
      netCost: Math.round(r.netCost * 10000) / 10000,
      services: r.services
        .map(s => ({ ...s, cost: Math.round(s.cost * 10000) / 10000 }))
        .sort((a, b) => b.cost - a.cost),
    }))

    return { records }
  } catch (err) {
    return {
      records: [],
      error: `BigQuery (${acc.label}): ${err instanceof Error ? err.message : String(err)}`,
    }
  }
}

export async function getStoredSnapshots(): Promise<ProjectUsageRecord[]> {
  try {
    const snap = await adminDb.collection(SNAPSHOTS_COL).get()
    return snap.docs.map(d => ({ id: d.id, ...(d.data() as Omit<ProjectUsageRecord, 'id'>) }))
  } catch (err) {
    console.warn('[cloud-billing] Error reading snapshots:', err)
    return []
  }
}

export async function upsertSnapshots(records: ProjectUsageRecord[]): Promise<void> {
  if (!records.length) return
  const batch = adminDb.batch()
  for (const rec of records) {
    const docId = (rec.id || `${rec.month}__${rec.billingAccountId}__${rec.projectId}`).replace(/[/\\]/g, '_')
    const ref = adminDb.collection(SNAPSHOTS_COL).doc(docId)
    batch.set(ref, { ...rec, id: docId }, { merge: true })
  }
  await batch.commit()
}

export async function deleteSnapshot(docId: string): Promise<void> {
  await adminDb.collection(SNAPSHOTS_COL).doc(docId).delete()
}
