import { useState } from 'react'
import { usePatientAuth } from '../../context/PatientAuthContext'
import { updateContact } from '../../services/patientApi'

function bloodGroupLabel(value) {
  const labels = {
    'A+': 'A Positive',
    'A-': 'A Negative',
    'B+': 'B Positive',
    'B-': 'B Negative',
    'AB+': 'AB Positive',
    'AB-': 'AB Negative',
    'O+': 'O Positive',
    'O-': 'O Negative',
  }
  return labels[value] || value || 'Not recorded'
}

function Barcode() {
  const bars = [2, 1, 3, 1, 2, 4, 1, 2, 3, 1, 1, 3, 2, 1, 4, 1, 2]
  return (
    <svg
      className="h-12 w-24 shrink-0 rounded-[4px] bg-white p-1"
      viewBox="0 0 136 48"
      role="img"
      aria-label="Medical record barcode"
    >
      {bars.map((width, index) => (
        <rect
          key={`${index}-${width}`}
          x={bars.slice(0, index).reduce((sum, bar) => sum + bar + 2, 2)}
          y="4"
          width={width}
          height="40"
          fill="#172554"
        />
      ))}
    </svg>
  )
}

export default function PatientProfileIdTab() {
  const { profile, refreshPatient } = usePatientAuth()
  const [phoneNumber, setPhoneNumber] = useState(profile?.phoneNumber || '')
  const [address, setAddress] = useState(profile?.address || '')
  const [emergencyContact, setEmergencyContact] = useState(profile?.emergencyContact || '')
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState(null)

  async function saveContactDetails(event) {
    event.preventDefault()
    if (!profile?.mrn) return

    setSaving(true)
    setFeedback(null)
    try {
      await updateContact(profile.mrn, {
        phoneNumber,
        address,
        emergencyContact,
      })
      await refreshPatient()
      setFeedback({ type: 'success', message: 'Contact details saved successfully.' })
    } catch (error) {
      setFeedback({ type: 'danger', message: error.message || 'Could not save contact details.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-lg mx-auto space-y-4">
      <section className="cc-patient-id-card">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold tracking-[0.18em] text-white/75">
              VERIFIED MEDICAL ID
            </p>
            <h1 className="font-display mt-2 truncate text-xl text-white">
              {profile?.fullName || 'Patient'}
            </h1>
            <p className="cc-tabular mt-2 text-sm font-bold text-white">
              MRN: {profile?.mrn || 'CC-2026-00000'}
            </p>
          </div>
          <Barcode />
        </div>

        <dl className="mt-5 grid grid-cols-2 border-t border-white/25 pt-4">
          <div className="pr-3">
            <dt className="text-xs text-white/70">Blood Group</dt>
            <dd className="mt-1 font-bold text-white">
              {bloodGroupLabel(profile?.bloodGroup)}
            </dd>
          </div>
          <div className="border-l border-white/25 pl-4">
            <dt className="text-xs text-white/70">Allergies</dt>
            <dd className="mt-1 font-bold text-white">
              {profile?.allergies || 'None recorded'}
            </dd>
          </div>
        </dl>
      </section>

      <section className="cc-card">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-base">Legal Hospital Identity</h2>
          <span className="cc-badge cc-badge--success">
            <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="5" y="10" width="14" height="11" rx="2" />
              <path d="M8 10V7a4 4 0 0 1 8 0v3" />
            </svg>
            Locked
          </span>
        </div>

        <p className="mt-3 text-xs text-[var(--cc-text-muted)]">
          Verified Hospital Record — Visit Reception with ID to Update.
        </p>

        <dl className="mt-4 grid grid-cols-2 gap-3">
          <div className="bg-[var(--cc-surface-subtle)] rounded-[8px] p-3">
            <dt className="text-xs text-[var(--cc-text-muted)]">Legal DOB</dt>
            <dd className="cc-tabular mt-1 text-sm font-semibold text-[var(--cc-text-primary)]">
              {profile?.dateOfBirth || 'Not recorded'}
            </dd>
          </div>
          <div className="bg-[var(--cc-surface-subtle)] rounded-[8px] p-3">
            <dt className="text-xs text-[var(--cc-text-muted)]">Biological Sex</dt>
            <dd className="mt-1 text-sm font-semibold text-[var(--cc-text-primary)]">
              {profile?.biologicalSex || 'Not recorded'}
            </dd>
          </div>
        </dl>
      </section>

      <section className="cc-card">
        <h2 className="font-display text-base">Editable Contact Details</h2>

        {feedback && (
          <p className={`cc-alert cc-alert--${feedback.type} mt-4`} role="alert">
            {feedback.message}
          </p>
        )}

        <form className="mt-4 grid gap-3" onSubmit={saveContactDetails}>
          <label className="grid gap-1 text-sm font-semibold">
            Phone Number
            <input
              className="cc-search-input cc-tabular max-w-none rounded-[8px]"
              name="phoneNumber"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phoneNumber}
              onChange={(event) => setPhoneNumber(event.target.value)}
              placeholder="+237..."
            />
          </label>

          <label className="grid gap-1 text-sm font-semibold">
            Address
            <textarea
              className="min-h-20 w-full rounded-[8px] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-3.5 py-2.5 text-sm text-[var(--cc-text-primary)] outline-none focus:border-cc-primary"
              name="address"
              autoComplete="street-address"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder="Enter your residential address"
            />
          </label>

          <label className="grid gap-1 text-sm font-semibold">
            Emergency Contact
            <input
              className="cc-search-input max-w-none rounded-[8px]"
              name="emergencyContact"
              value={emergencyContact}
              onChange={(event) => setEmergencyContact(event.target.value)}
              placeholder="Name and phone number"
            />
          </label>

          <button
            type="submit"
            className="cc-btn cc-btn--primary w-full"
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Contact Details'}
          </button>
        </form>
      </section>
    </div>
  )
}
