import { useEffect, useState } from 'react'
import {
  completeDischarge,
  getStaffDashboardData,
  getStaffPatientByMrn,
  settleInvoice,
} from '../../services/staffApi'

function formatFcfa(amount) {
  return `${new Intl.NumberFormat('en-CM', { maximumFractionDigits: 0 }).format(amount)} FCFA`
}

export default function DischargeSummaryPage({ selectedMrn = 'CC-2026-0842' }) {
  const [mrn, setMrn] = useState(selectedMrn)
  const [lookup, setLookup] = useState(selectedMrn)
  const [lookupResults, setLookupResults] = useState([])
  const [patient, setPatient] = useState(null)
  const [invoice, setInvoice] = useState(null)
  const [notice, setNotice] = useState(null)
  const [showSummary, setShowSummary] = useState(false)

  useEffect(() => {
    setLookup(selectedMrn)
    setMrn(selectedMrn)
  }, [selectedMrn])

  useEffect(() => {
    let active = true
    Promise.all([getStaffPatientByMrn(mrn), getStaffDashboardData()])
      .then(([patientResult, dashboard]) => {
        if (!active) return
        setPatient(patientResult)
        setInvoice(
          dashboard.invoices?.find((item) => item.mrn === mrn) ||
          dashboard.invoices?.find((item) => item.mrn === 'CC-2026-0842') ||
          null,
        )
      })
      .catch((error) => {
        if (active) setNotice({ type: 'danger', message: error.message })
      })
    return () => {
      active = false
    }
  }, [mrn])

  useEffect(() => {
    const needle = lookup.trim()
    if (!needle) {
      setLookupResults([])
      return undefined
    }
    const timer = window.setTimeout(async () => {
      try {
        const dashboard = await getStaffDashboardData()
        const matches = (dashboard.patients || []).filter((item) =>
          `${item.mrn} ${item.name}`.toLowerCase().includes(needle.toLowerCase()),
        )
        setLookupResults(matches)
      } catch {
        setLookupResults([])
      }
    }, 180)
    return () => window.clearTimeout(timer)
  }, [lookup])

  const balance =
    invoice?.status === 'PAID'
      ? 0
      : Number(invoice?.coPayXaf ?? invoice?.patientCoPayXaf ?? 120000)
  const cleared = balance === 0 || invoice?.dischargeCleared === true
  const bedId = 'PED-204-B'

  async function simulatePaymentClearance() {
    if (!invoice) return
    try {
      const updated = await settleInvoice(invoice.invoiceNumber, {
        paymentMethod: 'Simulated Track 4 Clearance',
      })
      setInvoice(updated)
      setNotice({
        type: 'success',
        message: `Track 4 payment clearance simulated. Invoice ${updated.invoiceNumber} is settled.`,
      })
    } catch (error) {
      setNotice({ type: 'danger', message: error.message })
    }
  }

  async function completeDischargeAndPrint() {
    if (!cleared) return
    try {
      await completeDischarge(mrn, { bed: bedId, status: 'CLEANING' })
      setNotice({
        type: 'success',
        message: `Discharge completed. Bed ${bedId} transitioned to CLEANING.`,
      })
      setShowSummary(true)
    } catch (error) {
      setNotice({ type: 'danger', message: error.message })
    }
  }

  if (!patient) {
    return <div className="cc-card">Loading discharge record...</div>
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <span className="cc-badge cc-badge--primary">Ward: Pediatric &amp; Female | Shift: Day</span>
          <span className="cc-badge cc-badge--success">• Online Synced</span>
        </div>
        <div className="relative w-full max-w-sm">
          <input
            className="cc-search-input max-w-sm"
            value={lookup}
            onChange={(event) => setLookup(event.target.value)}
            placeholder="Search MRN or patient name"
            aria-label="Discharge patient lookup"
          />
          {lookupResults.length > 0 && (
            <div className="absolute left-0 right-0 top-11 z-30 rounded-[10px] border border-[var(--cc-border)] bg-[var(--cc-surface)] p-2 shadow-[var(--shadow-cc-md)]">
              {lookupResults.map((result) => (
                <button
                  type="button"
                  key={result.mrn}
                  className="flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-left text-sm hover:bg-[var(--cc-surface-subtle)]"
                  onClick={() => {
                    setLookup(result.mrn)
                    setLookupResults([])
                    setMrn(result.mrn)
                  }}
                >
                  <span><strong>{result.name}</strong><span className="cc-tabular ml-2 text-xs text-[var(--cc-text-muted)]">{result.mrn}</span></span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {notice && (
        <p className={`cc-alert cc-alert--${notice.type}`} role="alert">
          {notice.message}
        </p>
      )}

      <section className="cc-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-cc-primary-container text-lg font-bold text-cc-primary">
              P1
            </div>
            <div>
              <h1 className="font-display text-xl">Patient 1 • Discharge Gate</h1>
              <div className="mt-2 flex flex-wrap gap-2">
                <span className="cc-badge cc-badge--primary cc-tabular">{patient.mrn}</span>
              </div>
              <p className="mt-2 text-sm text-[var(--cc-text-secondary)]">
                Pediatric Ward • Bed PED-204-B (OCCUPIED) • Stay: 3 Days • Attending: Doctor 1
              </p>
            </div>
          </div>
          <button type="button" className="cc-btn cc-btn--progression" onClick={simulatePaymentClearance}>
            Simulate Track 4 Payment Clearance
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="cc-card">
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-display text-base">Clinical Discharge Readiness</h2>
            <span className="cc-badge cc-badge--success">4 / 4 Cleared</span>
          </div>
          <div className="mt-4 grid gap-2">
            {[
              ['Final Vitals & Afebrile 24h', 'Verified 10:30 AM'],
              ['Inpatient MAR Completed', 'Signed RN'],
              ['Take-Home Prescriptions', 'Issued by Doctor 1'],
              ['Guardian Follow-Up Care Brief', 'Acknowledged'],
            ].map(([title, status]) => (
              <div className="cc-subtile flex items-center justify-between gap-3" key={title}>
                <div className="flex items-center gap-2">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-cc-success text-xs text-white" aria-hidden="true">✓</span>
                  <span className="font-semibold">{title}</span>
                </div>
                <span className="cc-tabular text-right text-xs text-cc-success">{status}</span>
              </div>
            ))}
          </div>
          <div className="cc-alert cc-alert--info mt-4">
            <span>
              Upon final discharge, Bed <strong>{bedId}</strong> automatically transitions to <strong>CLEANING</strong>.
            </span>
          </div>
        </section>

        <section className="cc-card">
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-display text-base">Track 4 Billing &amp; Insurance Clearance</h2>
            <span className={`cc-badge ${cleared ? 'cc-badge--success' : 'cc-badge--danger'}`}>
              {cleared ? 'Cleared' : 'Balance Due'}
            </span>
          </div>

          {!cleared && (
            <div className="cc-alert cc-alert--danger mt-4">
              <div className="flex items-start gap-2">
                <span aria-hidden="true">🔒</span>
                <div>
                  <p className="font-bold">Discharge Blocked: Pending Billing Clearance</p>
                  <p className="mt-1 text-sm">
                    Outstanding co-pay of {formatFcfa(balance)} must be settled before A4 Summary generation.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="cc-subtile mt-4">
            <div className="flex items-center justify-between gap-3">
              <span>Pediatric Inpatient Stay (3 Days)</span>
              <strong className="cc-tabular text-right">450,000 FCFA</strong>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <span>Lab Diagnostics &amp; Pharmacy</span>
              <strong className="cc-tabular text-right">150,000 FCFA</strong>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <span>Insurance Coverage (CNOPS 80%)</span>
              <strong className="cc-tabular text-right text-cc-secondary">-480,000 FCFA</strong>
            </div>
            <div className="mt-3 border-t border-[var(--cc-border)] pt-3">
              <div className="flex items-center justify-between gap-3">
                <strong>Patient Balance Due</strong>
                <strong className={`cc-tabular text-right ${cleared ? 'text-cc-success' : 'text-cc-alert-red font-bold'}`}>
                  {formatFcfa(balance)}
                </strong>
              </div>
            </div>
          </div>

          <button
            type="button"
            className={`w-full mt-4 ${cleared ? 'cc-btn cc-btn--primary' : 'cc-btn cc-btn--secondary'}`}
            disabled={!cleared}
            onClick={completeDischargeAndPrint}
          >
            {!cleared && <span aria-hidden="true">🔒</span>}
            Complete Discharge &amp; Print A4 Summary
          </button>
        </section>
      </div>

      {showSummary && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/45 p-4" role="dialog" aria-modal="true">
          <section className="cc-card w-full max-w-[210mm] bg-white text-slate-900">
            <div className="flex items-start justify-between border-b border-slate-300 pb-4">
              <div>
                <p className="text-sm font-bold text-cc-primary">Clinic Care • Santé Plus</p>
                <h2 className="font-display mt-2 text-2xl text-slate-900">A4 Discharge Summary</h2>
              </div>
              <button type="button" className="cc-btn cc-btn--secondary" onClick={() => setShowSummary(false)}>
                Close
              </button>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-4 text-sm">
              <p><strong>Patient:</strong> {patient.name}</p>
              <p><strong>MRN:</strong> {patient.mrn}</p>
              <p><strong>Ward / Bed:</strong> Pediatric Ward / {bedId}</p>
              <p><strong>Attending:</strong> Doctor 1</p>
            </div>
            <div className="mt-6 border-t border-slate-300 pt-4 text-sm">
              <p><strong>Discharge Diagnosis:</strong> Acute Bronchitis</p>
              <p className="mt-2"><strong>Medication:</strong> Azithromycin 250 mg • 5 tablets</p>
              <p className="mt-2"><strong>Follow-Up:</strong> Pediatrics Follow-Up • 10:30 AM</p>
              <p className="mt-4 text-cc-success font-bold">Billing cleared • Bed transitioned to CLEANING</p>
            </div>
            <button type="button" className="cc-btn cc-btn--primary w-full mt-6" onClick={() => window.print()}>
              Print A4 Summary
            </button>
          </section>
        </div>
      )}

      <div className="text-xs text-[var(--cc-text-muted)]">
        Claire Moreau, Admission RN
      </div>
    </div>
  )
}
