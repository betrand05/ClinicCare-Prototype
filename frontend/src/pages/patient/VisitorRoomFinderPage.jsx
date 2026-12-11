import { useState } from 'react'
import { usePatientAuth } from '../../context/PatientAuthContext'

export default function VisitorRoomFinderPage() {
  const { profile } = usePatientAuth()
  const [fullName, setFullName] = useState('')
  const [visitCode, setVisitCode] = useState('')
  const [verified, setVerified] = useState(false)
  const [error, setError] = useState('')

  function verifyLocation(event) {
    event.preventDefault()
    setError('')
    setVerified(false)

    const nameMatches =
      fullName.trim().toLocaleLowerCase() ===
      (profile?.fullName || '').trim().toLocaleLowerCase()
    const codeMatches =
      visitCode.trim().toLocaleUpperCase() ===
      (profile?.visitCode || '').trim().toLocaleUpperCase()

    if (nameMatches && codeMatches) {
      setVerified(true)
    } else {
      setError('We could not verify those details. Please check the name and visit code.')
    }
  }

  return (
    <div className="cc-mobile-shell max-w-lg mx-auto space-y-4 pb-2">
      <header>
        <p className="text-xs font-semibold text-cc-primary">Clinic Care • Visitor Guide</p>
        <div className="mt-1 flex items-center justify-between gap-3">
          <h1 className="font-display text-xl">Visitor Room-Finder</h1>
          <span className="cc-badge cc-badge--success">Privacy Mode</span>
        </div>
      </header>

      <section className="cc-card">
        <h2 className="font-display text-base">Locate an Admitted Patient</h2>
        <form className="mt-4 grid gap-3" onSubmit={verifyLocation}>
          <label className="grid gap-1 text-sm font-semibold">
            Patient Full Name
            <input
              className="cc-search-input max-w-none rounded-[8px]"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              autoComplete="name"
              required
              placeholder="Enter patient full name"
            />
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            Admission / Visit Code
            <input
              className="cc-search-input cc-tabular max-w-none rounded-[8px]"
              value={visitCode}
              onChange={(event) => setVisitCode(event.target.value)}
              required
              placeholder="SP-8429"
            />
          </label>

          <div className="cc-alert cc-alert--info" role="note">
            <svg className="mt-0.5 h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
            <span>Directory opt-in protection active. Only ward, room location, and visiting hours are displayed.</span>
          </div>

          {error && <p className="cc-alert cc-alert--danger" role="alert">{error}</p>}

          <button type="submit" className="cc-btn cc-btn--primary w-full">
            Verify &amp; Find Room
          </button>
        </form>
      </section>

      {verified && (
        <section className="cc-privacy-result-card" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="cc-badge cc-badge--secondary">Verified Location</span>
            <span className="cc-badge cc-badge--success">
              {profile?.visitingHoursStatus || 'Visiting hours unavailable'}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="cc-subtile">
              <p className="text-xs text-[var(--cc-text-muted)]">Ward Name</p>
              <p className="mt-1 font-bold">{profile?.wardName}</p>
            </div>
            <div className="cc-subtile">
              <p className="text-xs text-[var(--cc-text-muted)]">Room &amp; Bed</p>
              <p className="mt-1 font-bold">{profile?.roomBed}</p>
            </div>
          </div>

          <div className="cc-subtile mt-3">
            <p className="text-xs text-[var(--cc-text-muted)]">Wayfinding</p>
            <p className="mt-1 font-bold">{profile?.wingFloor}</p>
            <p className="mt-2 text-sm text-[var(--cc-text-secondary)]">{profile?.directions}</p>
          </div>

          <p className="mt-4 text-xs text-[var(--cc-text-muted)]">
            Medical diagnosis, department notes, and billing details are hidden for patient privacy.
          </p>
        </section>
      )}
    </div>
  )
}
