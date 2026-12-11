import { useState } from 'react'
import { breakGlassOverride } from '../../services/staffApi'

export default function WardLockOverridePage() {
  const [mrn, setMrn] = useState('CC-2026-0842')
  const [wardId, setWardId] = useState('W-PED4')
  const [pin, setPin] = useState('')
  const [justification, setJustification] = useState('')
  const [notice, setNotice] = useState(null)

  async function submit(event) {
    event.preventDefault()
    setNotice(null)
    if (!pin || !justification.trim()) {
      setNotice({ type: 'danger', message: 'PIN and clinical justification are required.' })
      return
    }
    if (justification.trim().length < 8) {
      setNotice({ type: 'danger', message: 'Clinical justification must be at least 8 characters.' })
      return
    }
    try {
      await breakGlassOverride({ mrn, wardId, pin, justification })
      setNotice({ type: 'success', message: `Break-Glass override granted for ${mrn} / ${wardId}. Audit entry created.` })
      setPin('')
      setJustification('')
    } catch (error) {
      setNotice({ type: 'danger', message: error.message })
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <section className="cc-card">
        <h1 className="font-display text-xl">Ward-Lock Override</h1>
        <p className="mt-2 text-sm text-[var(--cc-text-secondary)]">Inspect demographic ward locks and authorize controlled emergency access.</p>
        <div className="mt-4 grid gap-3">
          {[
            ['CC-2026-0842', 'Amina Ndongo', 'Pediatric / W-PED4', 'WARD-LOCKED'],
            ['CC-2026-0815', 'Joseph Etonde', 'Male Ward / W-M01', 'WARD-LOCKED'],
            ['CC-2026-0845', 'Pierre Manga', 'Cardiology / W-CARD2', 'ROSTER-LIMIT'],
          ].map(([id, name, ward, status]) => (
            <button key={id} type="button" onClick={() => { setMrn(id); setWardId(ward.split('/ ').pop()) }} className={`cc-subtile text-left ${mrn === id ? 'ring-2 ring-cc-primary/20 border-cc-primary' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div><strong>{name}</strong><p className="cc-tabular mt-1 text-xs text-[var(--cc-text-muted)]">{id}</p></div>
                <span className="cc-badge cc-badge--warning">{status}</span>
              </div>
              <p className="mt-2 text-sm">{ward}</p>
            </button>
          ))}
        </div>
      </section>
      <section className="cc-card">
        <h2 className="font-display text-base">Break-Glass Emergency Authorization</h2>
        {notice && <p className={`cc-alert cc-alert--${notice.type} mt-4`} role="alert">{notice.message}</p>}
        <form className="mt-4 grid gap-3" onSubmit={submit}>
          <label className="grid gap-1 text-sm font-semibold">Target MRN
            <input className="cc-search-input cc-tabular max-w-none rounded-[8px]" value={mrn} onChange={(event) => setMrn(event.target.value)} />
          </label>
          <label className="grid gap-1 text-sm font-semibold">Ward ID
            <input className="cc-search-input cc-tabular max-w-none rounded-[8px]" value={wardId} onChange={(event) => setWardId(event.target.value)} />
          </label>
          <label className="grid gap-1 text-sm font-semibold">Emergency PIN
            <input className="cc-search-input cc-tabular max-w-none rounded-[8px]" type="password" inputMode="numeric" value={pin} onChange={(event) => setPin(event.target.value)} placeholder="Enter break-glass PIN" />
          </label>
          <label className="grid gap-1 text-sm font-semibold">Clinical Justification
            <textarea className="min-h-24 w-full rounded-[8px] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-3 py-2" value={justification} onChange={(event) => setJustification(event.target.value)} placeholder="Document the emergency reason (minimum 8 characters)" />
          </label>
          <button type="submit" className="cc-btn cc-btn--secondary border-cc-alert-red text-cc-alert-red w-full">Trigger Break-Glass Override</button>
        </form>
      </section>
    </div>
  )
}
