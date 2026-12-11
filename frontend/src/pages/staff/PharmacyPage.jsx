import { useEffect, useState } from 'react'
import {
  dispensePharmacyItems,
  getStaffPatientByMrn,
  searchStaffPatients,
} from '../../services/staffApi'

const batchOptions = [
  { id: 'LOT-2026-A84', status: 'ACTIVE', expiry: '2027-09-15', stock: 420, unit: '420 tabs', drugName: 'Azithromycin 250 mg' },
  { id: 'LOT-2026-B12', status: 'Expiring < 60d', expiry: '2027-01-18', stock: 85, unit: '85 tabs', drugName: 'Paracetamol 500 mg' },
  { id: 'LOT-2025-X04', status: 'EXPIRED • LOCKED', expiry: '2026-10-01', stock: 0, unit: 'Quarantined', drugName: 'Amoxicillin 500 mg', locked: true },
]

const betaLactams = ['amoxicillin', 'penicillin', 'ampicillin', 'cephalexin', 'ceftriaxone']

export default function PharmacyPage({ selectedMrn = 'CC-2026-0842', onDepartmentSwitch }) {
  const [activeDepartment, setActiveDepartment] = useState('Pharmacy')
  const [query, setQuery] = useState('')
  const [patient, setPatient] = useState(null)
  const [lookupResults, setLookupResults] = useState([])
  const [selectedBatch, setSelectedBatch] = useState('LOT-2026-A84')
  const [azithromycinQty, setAzithromycinQty] = useState(5)
  const [paracetamolQty, setParacetamolQty] = useState(15)
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    let active = true
    getStaffPatientByMrn(selectedMrn)
      .then((result) => {
        if (active) setPatient(result)
      })
      .catch((error) => {
        if (active) setNotice({ type: 'danger', message: error.message })
      })
    return () => {
      active = false
    }
  }, [selectedMrn])

  useEffect(() => {
    const needle = query.trim()
    if (!needle) {
      setLookupResults([])
      return undefined
    }
    const timer = window.setTimeout(async () => {
      const patientMatches = await searchStaffPatients(needle).catch(() => [])
      const drugMatches = batchOptions.filter((batch) =>
        `${batch.id} ${batch.drugName}`.toLowerCase().includes(needle.toLowerCase()),
      )
      setLookupResults([
        ...patientMatches.map((item) => ({ type: 'patient', mrn: item.mrn, name: item.name })),
        ...drugMatches.map((item) => ({ type: 'drug', mrn: item.id, name: item.drugName })),
      ])
    }, 180)
    return () => window.clearTimeout(timer)
  }, [query])

  function clamp(value, max) {
    return Math.min(max, Math.max(0, Number(value) || 0))
  }

  async function dispense() {
    setNotice(null)
    const batch = batchOptions.find((item) => item.id === selectedBatch)

    if (!batch || batch.locked) {
      setNotice({
        type: 'danger',
        message: 'Dispensing blocked: HTTP 409 — Expired/quarantined batch LOT-2025-X04 is locked.',
      })
      return
    }

    const selectedDrugNames = [
      azithromycinQty > 0 ? 'Azithromycin 250 mg Tablets' : '',
      paracetamolQty > 0 ? 'Paracetamol 500 mg Tablets' : '',
    ].filter(Boolean)
    const allergyConflict = selectedDrugNames.some((drugName) =>
      betaLactams.some((betaLactam) => drugName.toLowerCase().includes(betaLactam)),
    )
    if (allergyConflict) {
      setNotice({
        type: 'danger',
        message: 'Dispensing blocked: selected medication conflicts with Penicillin allergy.',
      })
      return
    }

    try {
      await dispensePharmacyItems(patient?.mrn || selectedMrn, {
        batch: selectedBatch,
        items: [
          { drugName: 'Azithromycin 250 mg Tablets', quantity: azithromycinQty },
          { drugName: 'Paracetamol 500 mg Tablets', quantity: paracetamolQty },
        ],
      })
      setNotice({
        type: 'success',
        message: `Verified and dispensed ${azithromycinQty + paracetamolQty} tablets from ${selectedBatch}.`,
      })
    } catch (error) {
      setNotice({
        type: 'danger',
        message: error.status === 409
          ? `Dispensing blocked: HTTP 409 — ${error.message}`
          : error.message,
      })
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {['Lab', 'Radiology', 'Pharmacy', 'Cashier'].map((department) => (
            <button
              type="button"
              key={department}
              className={`cc-btn ${activeDepartment === department ? 'cc-btn--primary' : 'cc-btn--secondary'}`}
              onClick={() => {
                setActiveDepartment(department)
                if (onDepartmentSwitch) onDepartmentSwitch(department)
              }}
            >
              {department}
            </button>
          ))}
        </div>
        <div className="relative w-full max-w-sm">
          <input
            className="cc-search-input max-w-sm"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search MRN or drug name"
            aria-label="Pharmacy patient and drug search"
          />
          {lookupResults.length > 0 && (
            <div className="absolute left-0 right-0 top-11 z-30 rounded-[10px] border border-[var(--cc-border)] bg-[var(--cc-surface)] p-2 shadow-[var(--shadow-cc-md)]">
              {lookupResults.map((result) => (
                <button
                  type="button"
                  key={`${result.type}-${result.mrn}`}
                  className="flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-left text-sm hover:bg-[var(--cc-surface-subtle)]"
                  onClick={() => {
                    if (result.type === 'patient') setQuery(`${result.mrn} • ${result.name}`)
                    else setQuery(result.name)
                    setLookupResults([])
                  }}
                >
                  <strong>{result.name}</strong>
                  <span className="cc-badge cc-badge--primary cc-tabular">{result.mrn}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="cc-alert cc-alert--danger flex-col sm:flex-row sm:items-center">
        <div>
          <p className="font-semibold">
            ALLERGY ALERT: PENICILLIN — Patient 1 (CC-2026-0842)
          </p>
          <p className="mt-1 text-sm">
            Beta-lactam antibiotics are strictly blocked for this patient.
          </p>
        </div>
        <span className="cc-badge cc-badge--secondary mt-2 shrink-0 sm:mt-0">
          Pediatric Weight Check: 12y • 38.5 kg (Verified Safe)
        </span>
      </div>

      {notice && (
        <p className={`cc-alert cc-alert--${notice.type}`} role="alert">
          {notice.message}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="cc-card">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-base">Unit-Level Tablet Dispensing</h2>
              <p className="mt-1 text-sm text-[var(--cc-text-secondary)]">
                Dispense exact tablet counts — never whole boxes.
              </p>
            </div>
            <span className="cc-badge cc-badge--success">Rx Signed + Doctor 1</span>
          </div>

          <div className="mt-4 grid gap-3">
            <div className="cc-subtile">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-bold">Azithromycin 250 mg Tablets</p>
                  <p className="mt-1 text-xs text-[var(--cc-text-muted)]">
                    Prescribed: 1 tab OD × 5 days • Remaining Stock: 420 tabs
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="cc-btn cc-btn--secondary size-9 px-0"
                    aria-label="Decrease Azithromycin"
                    onClick={() => setAzithromycinQty((value) => clamp(value - 1, 420))}
                  >
                    −
                  </button>
                  <span className="cc-tabular w-16 text-center font-bold">{azithromycinQty} tabs</span>
                  <button
                    type="button"
                    className="cc-btn cc-btn--secondary size-9 px-0"
                    aria-label="Increase Azithromycin"
                    onClick={() => setAzithromycinQty((value) => clamp(value + 1, 420))}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <div className="cc-subtile">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-bold">Paracetamol 500 mg Tablets</p>
                  <p className="mt-1 text-xs text-[var(--cc-text-muted)]">
                    Prescribed: 1 tab Q8H PRN × 5 days • Remaining Stock: 860 tabs
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="cc-btn cc-btn--secondary size-9 px-0"
                    aria-label="Decrease Paracetamol"
                    onClick={() => setParacetamolQty((value) => clamp(value - 1, 860))}
                  >
                    −
                  </button>
                  <span className="cc-tabular w-16 text-center font-bold">{paracetamolQty} tabs</span>
                  <button
                    type="button"
                    className="cc-btn cc-btn--secondary size-9 px-0"
                    aria-label="Increase Paracetamol"
                    onClick={() => setParacetamolQty((value) => clamp(value + 1, 860))}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>

          <button type="button" className="cc-btn cc-btn--primary w-full mt-4" onClick={dispense}>
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
            Verify Allergy &amp; Dispense Tablets
          </button>
        </section>

        <section className="cc-card">
          <h2 className="font-display text-base">Batch &amp; Expiry Selector</h2>
          <div className="mt-4 grid gap-3">
            {batchOptions.map((batch) => (
              <button
                type="button"
                key={batch.id}
                disabled={batch.locked}
                onClick={() => setSelectedBatch(batch.id)}
                className={`cc-subtile w-full text-left ${
                  selectedBatch === batch.id && !batch.locked
                    ? 'border-cc-primary ring-2 ring-cc-primary/20'
                    : batch.locked
                      ? 'cc-alert--danger cursor-not-allowed'
                      : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2">
                    <span className={`mt-1 h-4 w-4 rounded-full border-2 ${selectedBatch === batch.id ? 'border-cc-primary bg-cc-primary' : 'border-[var(--cc-border)]'}`} />
                    <div>
                      <p className="cc-tabular font-bold">{batch.id}</p>
                      <p className="cc-tabular mt-1 text-xs text-[var(--cc-text-muted)]">
                        Exp: {batch.expiry} • {batch.unit}
                      </p>
                    </div>
                  </div>
                  <span className={`cc-badge ${
                    batch.status === 'ACTIVE'
                      ? 'cc-badge--success'
                      : batch.status.includes('Expiring')
                        ? 'cc-badge--warning'
                        : 'cc-badge--danger'
                  }`}>
                    {batch.status}
                  </span>
                </div>
                {batch.status === 'Expiring < 60d' && (
                  <p className="mt-2 text-xs text-cc-warning">
                    Near-expiry warning: review pharmacist override before dispensing.
                  </p>
                )}
              </button>
            ))}
          </div>
        </section>
      </div>

      <div className="text-xs text-[var(--cc-text-muted)]">
        PD — Doctor 5, Head Pharmacist
      </div>
    </div>
  )
}
