import { useEffect, useState } from 'react'
import {
  finalizeAdmission as finalizeAdmissionRequest,
  getStaffPatientByMrn,
  searchStaffPatients,
} from '../../services/staffApi'

const beds = [
  { id: 'PED-201-A', status: 'AVAILABLE', detail: '2nd Floor • East Wing', eligible: true },
  { id: 'PED-201-B', status: 'OCCUPIED', detail: 'Patient 2 (7y)', eligible: false },
  { id: 'PED-202-A', status: 'OCCUPIED', detail: 'Patient 3 (4y)', eligible: false },
  { id: 'PED-202-B', status: 'CLEANING', detail: 'Sanitizing • ~15 min', eligible: false },
  { id: 'PED-204-B', status: 'SELECTED', detail: '2nd Floor • Quiet Room', eligible: true },
  { id: 'PED-206-A', status: 'AVAILABLE', detail: '2nd Floor • Isolation Ready', eligible: true },
]

export default function AdmissionWardPage({ selectedMrn = 'CC-2026-0842' }) {
  const [patient, setPatient] = useState(null)
  const [lookup, setLookup] = useState(selectedMrn)
  const [lookupResults, setLookupResults] = useState([])
  const [selectedBed, setSelectedBed] = useState('PED-204-B')
  const [informedConsent, setInformedConsent] = useState(false)
  const [guardianIdUploaded, setGuardianIdUploaded] = useState(false)
  const [guardianSignatureCaptured, setGuardianSignatureCaptured] = useState(false)
  const [guardianName, setGuardianName] = useState('Patient 1 Guardian (Mother)')
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    setLookup(selectedMrn)
  }, [selectedMrn])

  useEffect(() => {
    let active = true
    getStaffPatientByMrn(selectedMrn)
      .then((result) => {
        if (active) {
          setPatient(result)
          setSelectedBed(result.age < 18 ? 'PED-204-B' : '')
        }
      })
      .catch((error) => {
        if (active) setNotice({ type: 'danger', message: error.message })
      })
    return () => {
      active = false
    }
  }, [selectedMrn])

  useEffect(() => {
    const needle = lookup.trim()
    if (!needle) {
      setLookupResults([])
      return undefined
    }
    const timer = window.setTimeout(() => {
      searchStaffPatients(needle).then(setLookupResults).catch(() => setLookupResults([]))
    }, 180)
    return () => window.clearTimeout(timer)
  }, [lookup])

  async function selectPatient(mrn) {
    setLookup(mrn)
    setLookupResults([])
    try {
      const result = await getStaffPatientByMrn(mrn)
      setPatient(result)
      setNotice(null)
      setSelectedBed(result.age < 18 ? 'PED-204-B' : '')
    } catch (error) {
      setNotice({ type: 'danger', message: error.message })
    }
  }

  async function finalizeAdmission(event) {
    event.preventDefault()
    if (!canFinalize) return
    try {
      await finalizeAdmissionRequest(patient.mrn, {
        bed: selectedBed,
        guardianName,
        guardianIdUploaded,
        guardianSignatureCaptured,
        informedConsent,
      })
      setNotice({
        type: 'success',
        message: `Admission finalized. Bed ${selectedBed} is locked to ${patient.name}.`,
      })
    } catch (error) {
      setNotice({ type: 'danger', message: error.message })
    }
  }

  if (!patient) {
    return <div className="cc-card">Loading admission record...</div>
  }

  const isMinor = patient.age < 18
  const verifiedDocuments = true
  const canFinalize =
    selectedBed &&
    verifiedDocuments &&
    informedConsent &&
    (!isMinor || (guardianName.trim() && guardianIdUploaded && guardianSignatureCaptured))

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
            aria-label="Admission patient lookup"
          />
          {lookupResults.length > 0 && (
            <div className="absolute left-0 right-0 top-11 z-30 rounded-[10px] border border-[var(--cc-border)] bg-[var(--cc-surface)] p-2 shadow-[var(--shadow-cc-md)]">
              {lookupResults.map((result) => (
                <button
                  type="button"
                  key={result.mrn}
                  className="flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-left text-sm hover:bg-[var(--cc-surface-subtle)]"
                  onClick={() => selectPatient(result.mrn)}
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
        <div className="flex flex-wrap items-center gap-3">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-cc-primary-container text-lg font-bold text-cc-primary">
            {patient.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-xl">{patient.name}</h1>
            <p className="mt-1 text-sm text-[var(--cc-text-secondary)]">
              Age: {patient.age} yrs • Sex: {patient.sex} • Admitting: Doctor 1 • Ward MD: Doctor 2
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="cc-badge cc-badge--primary cc-tabular">MRN: {patient.mrn}</span>
            {patient.allergy && patient.allergy !== 'None' && (
              <span className="cc-badge cc-badge--danger">Allergy: {patient.allergy}</span>
            )}
          </div>
        </div>
      </section>

      <section className="cc-card">
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {[
            ['Step 1 • Verified', 'Demographic Eligibility', 'success'],
            ['Step 2 • In Progress', 'Document & Guardian Gate', 'warning'],
            ['Step 3 • Ready', 'Bed Allocation', 'primary'],
            ['Step 4 • Next', 'Wristband & Print', 'secondary'],
          ].map(([step, title, tone]) => (
            <div className="cc-subtile" key={step}>
              <span className={`cc-badge cc-badge--${tone}`}>{step}</span>
              <p className="mt-2 font-bold">{title}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="cc-card">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-base">Demographic Ward Router</h2>
              <p className="mt-2 text-sm text-[var(--cc-text-secondary)]">
                Patient age ({patient.age} yrs) restricts allocation to Pediatric / NICU beds.
              </p>
            </div>
            <span className="cc-badge cc-badge--success">3 Beds Available</span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <button type="button" className="cc-btn cc-btn--primary h-10 px-2">Pediatric</button>
            {['Male Ward', 'Female Ward', 'Maternity'].map((ward) => (
              <button
                type="button"
                key={ward}
                className="cc-btn cc-btn--secondary h-10 px-2 opacity-60"
                disabled
                title={`${ward} is locked by age/demographic eligibility`}
              >
                <span aria-hidden="true">🔒</span> {ward}
              </button>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {beds.map((bed) => {
              const selected = selectedBed === bed.id
              const disabled = !bed.eligible || !isMinor
              return (
                <button
                  type="button"
                  key={bed.id}
                  className={`cc-subtile text-left transition ${
                    selected
                      ? 'border-cc-primary ring-2 ring-cc-primary/20'
                      : disabled
                        ? 'opacity-55'
                        : 'hover:border-cc-primary'
                  }`}
                  disabled={disabled}
                  onClick={() => setSelectedBed(bed.id)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="cc-tabular font-bold">{bed.id}</span>
                    <span className={`cc-badge ${selected ? 'cc-badge--success' : bed.status === 'AVAILABLE' ? 'cc-badge--success' : bed.status === 'OCCUPIED' ? 'cc-badge--danger' : 'cc-badge--warning'}`}>
                      {selected ? 'SELECTED' : bed.status}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-[var(--cc-text-muted)]">{bed.detail}</p>
                </button>
              )
            })}
          </div>
        </section>

        <section className="cc-card">
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-display text-base">Document &amp; Guardian Gate</h2>
            <span className="cc-badge cc-badge--primary cc-tabular">Bed: {selectedBed || 'Not selected'}</span>
          </div>

          <div className="mt-4 grid gap-2">
            {[
              ['Admission Slip', 'Verified', true],
              ['Birth Certificate / ID', 'Verified', true],
              ['Informed Consent', informedConsent ? 'Verified' : 'Pending', informedConsent],
              ['Insurance Guarantee', 'Verified', true],
            ].map(([title, status, complete]) => (
              <div className="cc-subtile flex items-center justify-between gap-3" key={title}>
                <span className="font-semibold">{title}</span>
                {title === 'Informed Consent' ? (
                  <button
                    type="button"
                    className={`cc-badge ${complete ? 'cc-badge--success' : 'cc-badge--warning'}`}
                    onClick={() => setInformedConsent((value) => !value)}
                  >
                    {status}
                  </button>
                ) : (
                  <span className="cc-badge cc-badge--success">{status}</span>
                )}
              </div>
            ))}
          </div>

          {isMinor && (
            <div className="cc-alert cc-alert--danger mt-4">
              <div>
                <p className="font-bold">Pediatric Guardian Consent Lock</p>
                <p className="mt-1 text-xs">
                  For patients under 18, guardian ID and signature are required before bed allocation can be finalized.
                </p>
              </div>
            </div>
          )}

          {isMinor && (
            <div className="mt-3 grid gap-3">
              <label className="grid gap-1 text-sm font-semibold">
                Guardian
                <input
                  className="cc-search-input max-w-none rounded-[8px]"
                  value={guardianName}
                  onChange={(event) => setGuardianName(event.target.value)}
                />
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={guardianIdUploaded} onChange={(event) => setGuardianIdUploaded(event.target.checked)} />
                Guardian ID Uploaded
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={guardianSignatureCaptured} onChange={(event) => setGuardianSignatureCaptured(event.target.checked)} />
                Signature Captured
              </label>
            </div>
          )}

          <button
            type="button"
            className="cc-btn cc-btn--primary w-full mt-4"
            disabled={!canFinalize}
            onClick={finalizeAdmission}
          >
            Finalize Admission &amp; Lock Bed
          </button>
        </section>
      </div>
    </div>
  )
}
