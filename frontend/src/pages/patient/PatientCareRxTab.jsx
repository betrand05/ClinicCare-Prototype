import { useEffect, useState } from 'react'
import { usePatientAuth } from '../../context/PatientAuthContext'
import { getPatientRecord } from '../../services/patientApi'

function formatXaf(amount) {
  const numericAmount = Number(amount) || 0
  return new Intl.NumberFormat('fr-CM', {
    style: 'currency',
    currency: 'XAF',
    maximumFractionDigits: 0,
  }).format(numericAmount)
}

function statusBadge(status) {
  const normalized = String(status || '').toUpperCase()
  if (normalized === 'PENDING') return 'cc-badge cc-badge--warning'
  if (normalized === 'DISPENSED') return 'cc-badge cc-badge--success'
  if (normalized === 'PAID') return 'cc-badge cc-badge--success'
  return 'cc-badge cc-badge--primary'
}

export default function PatientCareRxTab() {
  const { profile } = usePatientAuth()
  const [care, setCare] = useState({ visits: [], prescriptions: [], invoices: [] })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile?.mrn) return undefined

    let active = true
    async function loadCare() {
      try {
        setLoading(true)
        const record = await getPatientRecord(profile.mrn)
        if (active) {
          setCare(record.care || { visits: [], prescriptions: [], invoices: [] })
          setError('')
        }
      } catch (requestError) {
        if (active) setError(requestError.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadCare()
    const refreshTimer = window.setInterval(loadCare, 15000)
    return () => {
      active = false
      window.clearInterval(refreshTimer)
    }
  }, [profile?.mrn])

  const activeVisit =
    (care.visits || []).find((visit) =>
      ['ACTIVE', 'WAITING', 'IN_PROGRESS', 'TRIAGE', 'CONSULTATION', 'INPATIENT'].includes(
        String(visit.status || visit.visitStatus || '').toUpperCase(),
      ),
    ) || null

  return (
    <div className="max-w-lg mx-auto space-y-4">
      {error && <p className="cc-alert cc-alert--danger" role="alert">{error}</p>}

      <section className="cc-card">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-base">Active Visit &amp; Queue Status</h2>
          {loading && <span className="cc-badge cc-badge--primary">Updating</span>}
        </div>

        {activeVisit ? (
          <div className="mt-4 grid gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-[var(--cc-text-muted)]">OPD Queue Token</p>
                <p className="cc-tabular mt-1 text-2xl font-bold text-cc-primary">
                  {activeVisit.queueToken || activeVisit.token || 'Awaiting token'}
                </p>
              </div>
              <span className={statusBadge(activeVisit.visitStatus || activeVisit.status)}>
                {activeVisit.visitStatus || activeVisit.status || 'ACTIVE'}
              </span>
            </div>

            <dl className="grid grid-cols-2 gap-3">
              <div className="rounded-[8px] bg-[var(--cc-surface-subtle)] p-3">
                <dt className="text-xs text-[var(--cc-text-muted)]">Department</dt>
                <dd className="mt-1 text-sm font-bold">
                  {activeVisit.department || activeVisit.stage || 'TRIAGE'}
                </dd>
              </div>
              <div className="rounded-[8px] bg-[var(--cc-surface-subtle)] p-3">
                <dt className="text-xs text-[var(--cc-text-muted)]">Attending Clinician</dt>
                <dd className="mt-1 text-sm font-semibold">
                  {activeVisit.attendingClinician || activeVisit.clinicianName || 'Not assigned'}
                </dd>
              </div>
            </dl>

            <div className="rounded-[8px] border border-[var(--cc-border-subtle)] p-3">
              <p className="text-xs text-[var(--cc-text-muted)]">Chief Complaint</p>
              <p className="mt-1 text-sm font-semibold">
                {activeVisit.chiefComplaint || 'No chief complaint recorded'}
              </p>
            </div>
          </div>
        ) : (
          <div className="cc-alert cc-alert--info mt-4">
            <p>No active visit. You are not currently in an OPD queue.</p>
          </div>
        )}
      </section>

      <section className="cc-card">
        <h2 className="font-display text-base">My Prescriptions</h2>
        {(care.prescriptions || []).length ? (
          <div className="mt-4 grid gap-3">
            {care.prescriptions.map((prescription, index) => {
              const status = String(prescription.status || 'PENDING').toUpperCase()
              return (
                <article
                  className="rounded-[10px] border border-[var(--cc-border-subtle)] p-3"
                  key={prescription.rxNumber || prescription.id || `${prescription.drugName}-${index}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="cc-tabular text-sm font-bold text-cc-primary">
                      RX {prescription.rxNumber || 'N/A'}
                    </p>
                    <span className={statusBadge(status)}>{status}</span>
                  </div>
                  <h3 className="mt-3">{prescription.drugName || 'Unknown medication'}</h3>
                  <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
                    <div><dt className="text-xs text-[var(--cc-text-muted)]">Dosage</dt><dd className="cc-tabular mt-1 font-semibold">{prescription.dosage || '—'}</dd></div>
                    <div><dt className="text-xs text-[var(--cc-text-muted)]">Frequency</dt><dd className="mt-1 font-semibold">{prescription.frequency || '—'}</dd></div>
                    <div><dt className="text-xs text-[var(--cc-text-muted)]">Quantity</dt><dd className="cc-tabular mt-1 font-semibold">{prescription.quantity ?? '—'}</dd></div>
                    <div><dt className="text-xs text-[var(--cc-text-muted)]">Prescribing Doctor</dt><dd className="mt-1 font-semibold">{prescription.prescribingDoctor || prescription.doctorName || '—'}</dd></div>
                  </dl>
                </article>
              )
            })}
          </div>
        ) : (
          <p className="cc-alert cc-alert--info mt-4">No prescriptions have been issued to your hospital book.</p>
        )}
      </section>

      <section className="cc-card">
        <h2 className="font-display text-base">Billing &amp; Insurance Co-Pay Summary</h2>
        {(care.invoices || []).length ? (
          <div className="mt-4 grid gap-3">
            {care.invoices.map((invoice, index) => {
              const status = String(invoice.status || 'UNPAID').toUpperCase()
              const totalBill = Number(invoice.totalBill ?? invoice.amount ?? 0)
              const insuranceAmount = Number(
                invoice.insuranceAmount ??
                (totalBill * (Number(invoice.insuranceCoveragePercent || 0) / 100)),
              )
              const copayBalance =
                invoice.patientCoPayBalance != null
                  ? Number(invoice.patientCoPayBalance)
                  : Math.max(totalBill - insuranceAmount, 0)

              return (
                <article
                  className="rounded-[10px] border border-[var(--cc-border-subtle)] p-3"
                  key={invoice.invoiceNumber || invoice.id || index}
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="cc-tabular text-sm font-bold text-cc-primary">
                      {invoice.invoiceNumber || 'Invoice'}
                    </p>
                    {status === 'PAID' ? (
                      <span className="cc-badge cc-badge--success">Cleared</span>
                    ) : (
                      <span className="cc-alert cc-alert--danger px-2 py-1 text-[11px] font-semibold">Balance Due at Cashier</span>
                    )}
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                    <div><dt className="text-xs text-[var(--cc-text-muted)]">Total Bill</dt><dd className="cc-tabular mt-1 font-bold">{formatXaf(totalBill)}</dd></div>
                    <div><dt className="text-xs text-[var(--cc-text-muted)]">Insurance</dt><dd className="cc-tabular mt-1 font-bold">{formatXaf(insuranceAmount)}{invoice.insuranceCoveragePercent != null ? ` (${invoice.insuranceCoveragePercent}%)` : ''}</dd></div>
                    <div className="col-span-2 border-t border-[var(--cc-border-subtle)] pt-3">
                      <dt className="text-xs text-[var(--cc-text-muted)]">Patient Co-Pay Balance</dt>
                      <dd className="cc-tabular mt-1 text-lg font-bold">{formatXaf(copayBalance)}</dd>
                    </div>
                  </dl>
                </article>
              )
            })}
          </div>
        ) : (
          <p className="cc-alert cc-alert--info mt-4">No billing invoices are available yet.</p>
        )}
      </section>
    </div>
  )
}
