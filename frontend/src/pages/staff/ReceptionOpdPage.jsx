import { useEffect, useMemo, useState } from 'react'
import { getReceptionPatients, registerReceptionPatient } from '../../services/staffApi'

export default function ReceptionOpdPage() {
  const [patients, setPatients] = useState([])
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState(null)
  const [form, setForm] = useState({ fullName: '', dob: '', gender: '', phone: '', allergies: '', chiefComplaint: '' })

  useEffect(() => {
    getReceptionPatients().then(setPatients).catch((error) => setNotice({ type: 'danger', message: error.message }))
  }, [])

  const arrivals = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return patients.filter((patient) => !needle || `${patient.mrn} ${patient.name} ${patient.status}`.toLowerCase().includes(needle))
  }, [patients, query])

  async function register(event) {
    event.preventDefault()
    try {
      const patient = await registerReceptionPatient(form)
      setPatients((current) => [patient, ...current])
      setNotice({ type: 'success', message: `${patient.name} registered and checked into OPD • ${patient.mrn}` })
      setForm({ fullName: '', dob: '', gender: '', phone: '', allergies: '', chiefComplaint: '' })
    } catch (error) {
      setNotice({ type: 'danger', message: error.message })
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <section className="cc-card">
        <h1 className="font-display text-xl">Reception &amp; OPD Check-In</h1>
        {notice && <p className={`cc-alert cc-alert--${notice.type} mt-4`} role="alert">{notice.message}</p>}
        <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={register}>
          {[
            ['fullName', 'Full Name', 'text'],
            ['dob', 'Date of Birth', 'date'],
            ['gender', 'Gender', 'text'],
            ['phone', 'Phone', 'tel'],
            ['allergies', 'Allergies', 'text'],
          ].map(([key, label, type]) => (
            <label className="grid gap-1 text-sm font-semibold" key={key}>{label}
              <input className="cc-search-input max-w-none rounded-[8px]" type={type} value={form[key]} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))} required={key !== 'allergies'} />
            </label>
          ))}
          <label className="grid gap-1 text-sm font-semibold sm:col-span-2">Chief Complaint
            <textarea className="min-h-20 w-full rounded-[8px] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-3 py-2" value={form.chiefComplaint} onChange={(event) => setForm((current) => ({ ...current, chiefComplaint: event.target.value }))} required />
          </label>
          <button className="cc-btn cc-btn--primary sm:col-span-2" type="submit">Register &amp; Check In</button>
        </form>
      </section>
      <section className="cc-card">
        <div className="flex items-center justify-between gap-3"><h2 className="font-display text-base">Active OPD Arrivals</h2><span className="cc-badge cc-badge--primary">{arrivals.length}</span></div>
        <input className="cc-search-input mt-4 max-w-none" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Lookup MRN or name" />
        <div className="mt-4 grid gap-2">
          {arrivals.slice(0, 8).map((patient) => (
            <article className="cc-subtile flex items-center justify-between gap-3" key={patient.mrn}>
              <div><strong>{patient.name}</strong><p className="cc-tabular mt-1 text-xs text-[var(--cc-text-muted)]">{patient.mrn}</p></div>
              <span className="cc-badge cc-badge--warning">{patient.status || 'In OPD'}</span>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
