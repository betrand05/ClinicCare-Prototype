import { useState } from 'react'
import { usePatientAuth } from '../../context/PatientAuthContext'

function QrGraphic() {
  const cells = [
    1,1,1,0,1,0,1,1,
    1,0,1,0,1,1,0,1,
    1,1,1,1,0,1,1,0,
    0,0,1,1,1,0,1,1,
    1,1,0,1,0,1,0,1,
    1,0,1,0,1,1,1,0,
    1,1,0,1,1,0,1,1,
  ]

  return (
    <div className="cc-qr-box" role="img" aria-label="Patient digital hospital book QR code">
      <svg viewBox="0 0 56 56" className="h-full w-full">
        {cells.map((filled, index) => {
          if (!filled) return null
          const x = (index % 8) * 7
          const y = Math.floor(index / 8) * 7
          return <rect key={index} x={x} y={y} width="5" height="5" rx="0.5" fill="currentColor" />
        })}
        <rect x="0" y="0" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="4" />
        <rect x="37" y="0" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="4" />
        <rect x="0" y="37" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="4" />
      </svg>
    </div>
  )
}

export default function PatientBookHomePage({ onOpenProfile }) {
  const { profile } = usePatientAuth()
  const [toast, setToast] = useState('')

  function saveLabReceiptPdf() {
    setToast('A4 lab receipt summary prepared for printing.')
    window.setTimeout(() => setToast(''), 4000)
    window.print()
  }

  const schedule = profile?.todaySchedule || []
  const appointment = profile?.appointments?.[0]

  return (
    <div className="cc-mobile-shell max-w-lg mx-auto space-y-4 pb-2">
      {toast && (
        <p className="cc-alert cc-alert--success sticky top-16 z-30" role="status">
          {toast}
        </p>
      )}

      <header className="flex items-center justify-between gap-3 px-1">
        <div>
          <p className="text-xs font-semibold text-cc-primary">Clinic Care • Santé Plus</p>
          <h1 className="font-display mt-1 text-xl">Good morning, {profile?.fullName || 'Patient'}</h1>
        </div>
        <button type="button" className="cc-btn cc-btn--secondary" onClick={onOpenProfile}>
          Profile
        </button>
      </header>

      <section className="cc-patient-id-card">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold tracking-[0.18em] text-white/75">
              DIGITAL HOSPITAL BOOK
            </p>
            <h2 className="font-display mt-2 truncate text-xl text-white">
              {profile?.fullName || 'Patient'}
            </h2>
            <p className="cc-tabular mt-2 text-sm font-bold text-white">
              MRN: {profile?.mrn || 'CC-2026-00000'}
            </p>
          </div>
          <QrGraphic />
        </div>
        <dl className="mt-5 grid grid-cols-3 border-t border-white/25 pt-4">
          <div>
            <dt className="text-[11px] text-white/70">Blood Group</dt>
            <dd className="mt-1 text-sm font-bold text-white">{profile?.bloodGroup || 'Not recorded'}</dd>
          </div>
          <div className="border-l border-white/25 px-3">
            <dt className="text-[11px] text-white/70">Allergies</dt>
            <dd className="mt-1 text-sm font-bold text-white">{profile?.allergies || 'None'}</dd>
          </div>
          <div className="border-l border-white/25 pl-3">
            <dt className="text-[11px] text-white/70">Status</dt>
            <dd className="mt-1 text-sm font-bold text-white">{profile?.admissionStatus || 'Outpatient'}</dd>
          </div>
        </dl>
      </section>

      <section className="cc-card">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-base">Assigned Care &amp; Location</h2>
            <p className="mt-2 text-sm text-[var(--cc-text-secondary)]">
              {profile?.wardName || 'Not assigned'} • {profile?.wingFloor || 'Location pending'}
            </p>
          </div>
          <span className="cc-badge cc-badge--secondary">{profile?.roomBed || 'Unassigned'}</span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="cc-subtile">
            <p className="text-xs text-[var(--cc-text-muted)]">Attending MD</p>
            <p className="mt-1 text-sm font-bold">{profile?.attendingDoctor || 'Not assigned'}</p>
          </div>
          <div className="cc-subtile">
            <p className="text-xs text-[var(--cc-text-muted)]">Ward Nurse</p>
            <p className="mt-1 text-sm font-bold">{profile?.wardNurse || 'Not assigned'}</p>
          </div>
        </div>
      </section>

      <section className="cc-card">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-base">Today's Medication Schedule</h2>
          <span className="cc-badge cc-badge--primary">{schedule.length} Active</span>
        </div>
        <div className="mt-4 grid gap-3">
          {schedule.map((dose) => (
            <div className="cc-subtile flex items-start justify-between gap-3" key={dose.id}>
              <div>
                <p className="font-bold">{dose.drugName}</p>
                <p className="mt-1 text-xs text-[var(--cc-text-muted)]">{dose.instruction}</p>
              </div>
              <span className={`cc-badge ${dose.status === 'Taken' ? 'cc-badge--success' : 'cc-badge--warning'}`}>
                {dose.status}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="cc-card">
        <h2 className="font-display text-base">Appointments &amp; Verified Records</h2>
        {appointment ? (
          <div className="cc-appointment-highlight mt-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-bold">{appointment.title}</p>
                <p className="cc-tabular mt-1 text-xs text-[var(--cc-text-secondary)]">{appointment.dateTime}</p>
              </div>
              <span className="cc-badge cc-badge--success">{appointment.status}</span>
            </div>
          </div>
        ) : (
          <p className="cc-alert cc-alert--info mt-4">No upcoming appointments.</p>
        )}

        <div className="cc-subtile mt-3">
          <div className="flex items-center justify-between gap-3">
            <p className="font-bold">Read-Only Legal Record</p>
            <span className="cc-badge cc-badge--success">Verified</span>
          </div>
          <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
            <div><dt className="text-xs text-[var(--cc-text-muted)]">DOB</dt><dd className="cc-tabular mt-1 font-semibold">{profile?.dob || profile?.dateOfBirth || '—'}</dd></div>
            <div><dt className="text-xs text-[var(--cc-text-muted)]">Sex</dt><dd className="mt-1 font-semibold">{profile?.gender || profile?.biologicalSex || '—'}</dd></div>
            <div><dt className="text-xs text-[var(--cc-text-muted)]">Dx</dt><dd className="mt-1 font-semibold">{profile?.diagnosisSummary || '—'}</dd></div>
          </dl>
        </div>

        <button type="button" className="cc-btn cc-btn--primary w-full mt-4" onClick={saveLabReceiptPdf}>
          Save A4 Lab Receipt PDF
        </button>
      </section>
    </div>
  )
}
