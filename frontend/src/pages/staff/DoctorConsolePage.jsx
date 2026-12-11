import { useEffect, useState } from 'react'
import {
  completeVisitWithPrescription,
  escalateVisit,
  getStaffPatientByMrn,
  requestInpatientAdmission,
  searchStaffPatients,
} from '../../services/staffApi'

const betaLactams = ['Amoxicillin', 'Penicillin', 'Ampicillin', 'Cephalexin', 'Ceftriaxone']

export default function DoctorConsolePage({ selectedMrn = 'CC-2026-0842' }) {
  const [patient, setPatient] = useState(null)
  const [lookup, setLookup] = useState(selectedMrn)
  const [lookupResults, setLookupResults] = useState([])
  const [notice, setNotice] = useState(null)
  const [modal, setModal] = useState(null)
  const [drugName, setDrugName] = useState('Azithromycin')
  const [dosage, setDosage] = useState('250 mg • 1 tablet once daily')
  const [duration, setDuration] = useState('5 days')
  const [allergyAcknowledged, setAllergyAcknowledged] = useState(false)
  const [specialty, setSpecialty] = useState('Pediatrics')
  const [clinicalNote, setClinicalNote] = useState('')

  useEffect(() => {
    setLookup(selectedMrn)
  }, [selectedMrn])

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

  async function selectLookup(mrn) {
    setLookup(mrn)
    setLookupResults([])
    try {
      const nextPatient = await getStaffPatientByMrn(mrn)
      setPatient(nextPatient)
      setNotice(null)
    } catch (error) {
      setNotice({ type: 'danger', message: error.message })
    }
  }

  async function completePrescription(event) {
    event.preventDefault()
    const betaLactamSelected = betaLactams.some((drug) =>
      drugName.toLowerCase().includes(drug.toLowerCase()),
    )
    if (betaLactamSelected && !allergyAcknowledged) {
      setNotice({
        type: 'danger',
        message: 'Penicillin allergy safety check blocked. Beta-lactam prescribing requires acknowledgement.',
      })
      return
    }

    try {
      await completeVisitWithPrescription(patient.mrn, {
        drugName,
        dosage,
        duration,
        allergyAcknowledged,
      })
      setModal(null)
      setNotice({ type: 'success', message: 'Routine prescription issued. Visit marked complete.' })
    } catch (error) {
      setNotice({ type: 'danger', message: error.message })
    }
  }

  async function submitEscalation(event) {
    event.preventDefault()
    if (!clinicalNote.trim()) {
      setNotice({ type: 'danger', message: 'Clinical note is required before escalation.' })
      return
    }
    try {
      await escalateVisit(patient.mrn, { specialty, note: clinicalNote })
      setModal(null)
      setNotice({ type: 'success', message: `Patient escalated to on-call ${specialty}.` })
    } catch (error) {
      setNotice({ type: 'danger', message: error.message })
    }
  }

  async function requestAdmission() {
    try {
      await requestInpatientAdmission(patient.mrn, { destination: 'Admission & Ward' })
      setNotice({ type: 'success', message: 'Inpatient admission requested and routed to Admission & Ward.' })
    } catch (error) {
      setNotice({ type: 'danger', message: error.message })
    }
  }

  if (!patient) {
    return (
      <main className="cc-content">
        <div className="cc-card">Loading patient consultation record...</div>
      </main>
    )
  }

  const allergyAlert = patient.allergy && patient.allergy !== 'None'
  const betaLactamSelected = betaLactams.some((drug) =>
    drugName.toLowerCase().includes(drug.toLowerCase()),
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="cc-badge cc-badge--success">• Dr. on Seat: Active</span>
        <div className="relative w-full max-w-sm">
          <input
            className="cc-search-input max-w-sm"
            value={lookup}
            onChange={(event) => setLookup(event.target.value)}
            placeholder="Search MRN or patient name"
            aria-label="Doctor patient lookup"
          />
          {lookupResults.length > 0 && (
            <div className="absolute left-0 right-0 top-11 z-30 rounded-[10px] border border-[var(--cc-border)] bg-[var(--cc-surface)] p-2 shadow-[var(--shadow-cc-md)]">
              {lookupResults.map((result) => (
                <button
                  type="button"
                  key={result.mrn}
                  className="flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-left text-sm hover:bg-[var(--cc-surface-subtle)]"
                  onClick={() => selectLookup(result.mrn)}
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
            <h2 className="font-display text-xl">{patient.name}</h2>
            <p className="mt-1 text-sm text-[var(--cc-text-secondary)]">
              Age: {patient.age} yrs • Biological Sex: {patient.sex} • Acuity:{' '}
              <span className={patient.acuity === 'EMERGENCY' ? 'text-cc-alert-red font-bold' : 'font-bold'}>
                {patient.acuity}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="cc-badge cc-badge--primary cc-tabular">MRN: {patient.mrn}</span>
            {allergyAlert && (
              <span className="cc-badge cc-badge--danger">Allergy: {patient.allergy}</span>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="cc-card">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-base">Clinician-Verified Vitals &amp; Past EHR</h2>
            <span className="cc-badge cc-badge--success">Verified by Triage RN</span>
          </div>

          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="cc-vital-tile">
              <p className="text-xs text-[var(--cc-text-muted)]">BP</p>
              <p className="cc-tabular mt-2 font-bold">108/68</p>
            </div>
            <div className="cc-vital-tile is-abnormal">
              <p className="text-xs text-[var(--cc-text-muted)]">Temp</p>
              <p className="cc-tabular mt-2 font-bold text-cc-alert-red">39.6°C</p>
            </div>
            <div className="cc-vital-tile">
              <p className="text-xs text-[var(--cc-text-muted)]">Pulse</p>
              <p className="cc-tabular mt-2 font-bold">112 bpm</p>
            </div>
            <div className="cc-vital-tile is-abnormal">
              <p className="text-xs text-[var(--cc-text-muted)]">SpO2</p>
              <p className="cc-tabular mt-2 font-bold text-cc-alert-red">91%</p>
            </div>
          </div>

          <div className="cc-subtile mt-4">
            <p className="font-bold">Past EHR Summary</p>
            <ul className="mt-3 grid gap-2 text-sm text-[var(--cc-text-secondary)]">
              <li>2025-11-12: Mild reactive airway episode (Nebulized Salbutamol)</li>
              <li>2024-04-03: Documented urticaria reaction to Amoxicillin (Penicillin class)</li>
            </ul>
          </div>
        </section>

        <section className="cc-card--aqua">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-base">Home Health Logs</h2>
            <span className="cc-badge cc-badge--secondary">Self-Reported</span>
          </div>
          <p className="mt-2 text-sm text-[var(--cc-text-secondary)]">
            Submitted via Patient Digital Hospital Book by guardian (unverified):
          </p>
          <div className="mt-4 grid gap-3">
            <article className="cc-subtile">
              <p className="cc-tabular text-xs font-bold text-cc-primary">Yesterday • 21:30</p>
              <p className="mt-2 text-sm">Persistent fever, wheezing, and reduced appetite.</p>
              <p className="mt-1 text-xs text-[var(--cc-text-muted)]">Home meds: Paracetamol 500 mg</p>
            </article>
            <article className="cc-subtile">
              <p className="cc-tabular text-xs font-bold text-cc-primary">Today • 06:15</p>
              <p className="mt-2 text-sm">Cough with difficulty breathing after sleep.</p>
              <p className="mt-1 text-xs text-[var(--cc-text-muted)]">Temp 39.2°C • SpO2 93% • no rescue inhaler</p>
            </article>
          </div>
        </section>
      </div>

      <section className="cc-card">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <button type="button" className="cc-btn cc-btn--success" onClick={() => setModal('prescription')}>
            Issue Routine Rx &amp; Complete
          </button>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button type="button" className="cc-btn cc-btn--progression" onClick={() => setModal('escalation')}>
              Escalate to On-Call Specialist
            </button>
            <button type="button" className="cc-btn cc-btn--primary" onClick={requestAdmission}>
              Request Inpatient Admission
            </button>
          </div>
        </div>
      </section>

      {modal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4" role="dialog" aria-modal="true">
          <section className="cc-card w-full max-w-md">
            {modal === 'prescription' ? (
              <form className="grid gap-3" onSubmit={completePrescription}>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-base">Prescription Composer</h2>
                  <button type="button" className="cc-btn cc-btn--secondary h-8 px-2" onClick={() => setModal(null)}>Close</button>
                </div>
                {betaLactamSelected && (
                  <div className="cc-alert cc-alert--danger">
                    <span><strong>Penicillin allergy safety check:</strong> Beta-lactam selected. Verify an alternative or acknowledge this allergy override.</span>
                  </div>
                )}
                <label className="grid gap-1 text-sm font-semibold">
                  Drug
                  <select className="cc-search-input max-w-none rounded-[8px]" value={drugName} onChange={(event) => setDrugName(event.target.value)}>
                    <option>Azithromycin</option>
                    <option>Paracetamol</option>
                    <option>Amoxicillin</option>
                    <option>Penicillin</option>
                    <option>Ceftriaxone</option>
                  </select>
                </label>
                <label className="grid gap-1 text-sm font-semibold">
                  Dosage
                  <input className="cc-search-input cc-tabular max-w-none rounded-[8px]" value={dosage} onChange={(event) => setDosage(event.target.value)} />
                </label>
                <label className="grid gap-1 text-sm font-semibold">
                  Duration
                  <input className="cc-search-input cc-tabular max-w-none rounded-[8px]" value={duration} onChange={(event) => setDuration(event.target.value)} />
                </label>
                {betaLactamSelected && (
                  <label className="flex items-start gap-2 text-sm">
                    <input type="checkbox" checked={allergyAcknowledged} onChange={(event) => setAllergyAcknowledged(event.target.checked)} />
                    I acknowledge the Penicillin allergy override check.
                  </label>
                )}
                <button type="submit" className="cc-btn cc-btn--success w-full">Issue &amp; Complete Visit</button>
              </form>
            ) : (
              <form className="grid gap-3" onSubmit={submitEscalation}>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-base">Specialist Escalation</h2>
                  <button type="button" className="cc-btn cc-btn--secondary h-8 px-2" onClick={() => setModal(null)}>Close</button>
                </div>
                <label className="grid gap-1 text-sm font-semibold">
                  On-Call Specialist
                  <select className="cc-search-input max-w-none rounded-[8px]" value={specialty} onChange={(event) => setSpecialty(event.target.value)}>
                    <option>Pediatrics</option>
                    <option>Internal MD</option>
                    <option>Obstetrics</option>
                  </select>
                </label>
                <label className="grid gap-1 text-sm font-semibold">
                  Clinical Note
                  <textarea className="min-h-24 w-full rounded-[8px] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-3 py-2" value={clinicalNote} onChange={(event) => setClinicalNote(event.target.value)} />
                </label>
                <button type="submit" className="cc-btn cc-btn--progression w-full">Send Escalation</button>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
