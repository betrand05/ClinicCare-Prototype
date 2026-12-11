import { useEffect, useMemo, useState } from 'react'
import { getSecurityAuditLogs } from '../../services/staffApi'

const eventFilters = [
  'All Events',
  'EMERGENCY OVERRIDE',
  '403 WARD-LOCKED',
  'MAR ADMINISTERED',
  'RX ISSUED',
  'FLOAT ACCESS',
]

function actionTone(action) {
  if (action === 'EMERGENCY OVERRIDE') return 'cc-badge--danger'
  if (action === '403 WARD-LOCKED') return 'cc-badge--warning'
  if (action === 'MAR ADMINISTERED') return 'cc-badge--success'
  if (action === 'RX ISSUED') return 'cc-badge--primary'
  return 'cc-badge--secondary'
}

export default function AuditLogPage() {
  const [logs, setLogs] = useState([])
  const [query, setQuery] = useState('')
  const [eventFilter, setEventFilter] = useState('All Events')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    getSecurityAuditLogs()
      .then((entries) => {
        if (active) setLogs(entries)
      })
      .catch((error) => {
        if (active) setNotice(error.message)
      })
    return () => {
      active = false
    }
  }, [])

  const filteredLogs = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return logs.filter((log) => {
      const matchesFilter =
        eventFilter === 'All Events' || log.action === eventFilter
      const matchesSearch =
        !needle ||
        `${log.staffName} ${log.role} ${log.mrn} ${log.wardId} ${log.action} ${log.description} ${log.ipAddress}`
          .toLowerCase()
          .includes(needle)
      return matchesFilter && matchesSearch
    })
  }, [logs, query, eventFilter])

  function exportCsv() {
    const header = [
      'ledger_signature',
      'timestamp',
      'staff_name',
      'staff_role',
      'target_mrn',
      'ward_id',
      'action',
      'description',
      'ip_address',
      'row_signature',
    ]
    const rows = filteredLogs.map((log) => [
      'CLINIC-CARE-WORM-LEDGER-V1',
      log.timestamp,
      log.staffName,
      log.role,
      log.mrn,
      log.wardId,
      log.action,
      log.description,
      log.ipAddress,
      log.signature,
    ])
    const csv = [header, ...rows]
      .map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `clinic-care-audit-log-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
    setNotice(`${filteredLogs.length} immutable audit rows exported as signed CSV.`)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <span className="cc-badge cc-badge--secondary">
            <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
              <rect x="9" y="11" width="6" height="5" rx="1" />
            </svg>
            WORM Audit Ledger • Immutable
          </span>
          <span className="cc-badge cc-badge--success">• Online Synced</span>
        </div>
        <input
          className="cc-search-input max-w-sm"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Filter by Staff, MRN, Ward ID, or IP..."
          aria-label="Filter audit logs"
        />
      </div>

      {notice && (
        <p className="cc-alert cc-alert--success" role="status">
          {notice}
        </p>
      )}

      <section className="cc-card">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="font-display text-xl">Immutable Security &amp; Access Audit Log</h1>
            <p className="mt-2 text-sm text-[var(--cc-text-secondary)]">
              Tamper-evident clinical access trail with real-time Break-Glass Emergency Override flagging.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="cc-search-input max-w-none rounded-[8px]"
              value={eventFilter}
              onChange={(event) => setEventFilter(event.target.value)}
              aria-label="Filter audit event type"
            >
              {eventFilters.map((filter) => (
                <option key={filter} value={filter}>
                  {filter === 'All Events'
                    ? `All Events (${logs.length})`
                    : filter}
                </option>
              ))}
            </select>
            <button type="button" className="cc-btn cc-btn--primary" onClick={exportCsv}>
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M12 3v12m0 0 5-5m-5 5-5-5" />
                <path d="M5 21h14" />
              </svg>
              Export Signed CSV
            </button>
          </div>
        </div>
      </section>

      <section className="cc-card overflow-x-auto">
        <table className="cc-table min-w-[980px]">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Staff Name &amp; Role</th>
              <th>Target MRN</th>
              <th>Ward ID</th>
              <th>Action Performed</th>
              <th>IP Address</th>
            </tr>
          </thead>
          <tbody>
            {filteredLogs.map((log) => (
              <tr
                key={log.id}
                className={log.action === 'EMERGENCY OVERRIDE' ? 'is-flagged' : ''}
              >
                <td className="cc-tabular">{log.timestamp}</td>
                <td>
                  <strong>{log.staffName}</strong>
                  <span className="block text-xs text-[var(--cc-text-muted)]">{log.role}</span>
                </td>
                <td className="cc-tabular">{log.mrn}</td>
                <td className="cc-tabular">{log.wardId}</td>
                <td>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`cc-badge ${actionTone(log.action)}`}>{log.action}</span>
                    <span className="text-sm">{log.description}</span>
                  </div>
                </td>
                <td className="cc-tabular">{log.ipAddress}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredLogs.length === 0 && (
          <p className="mt-4 text-sm text-[var(--cc-text-muted)]">
            No immutable audit records match the current filter.
          </p>
        )}
      </section>

      <div className="text-xs text-[var(--cc-text-muted)]">
        Doctor 1, Clinical Director
      </div>
    </div>
  )
}
