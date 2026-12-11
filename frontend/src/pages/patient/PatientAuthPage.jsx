import { useState } from 'react'
import { usePatientAuth } from '../../context/PatientAuthContext'
import { getMockMode } from '../../services/patientApi'

export default function PatientAuthPage() {
  const { signIn, registerPatient, error } = usePatientAuth()
  const [mode, setMode] = useState('signin')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const mockMode = getMockMode()
  const [mockBannerVisible, setMockBannerVisible] = useState(mockMode)

  async function quickLogin() {
    setBusy(true)
    setFormError('')
    try {
      await signIn('amina.ndongo@example.com', 'demo-only')
    } catch (requestError) {
      setFormError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setFormError('')
    const form = new FormData(event.currentTarget)

    try {
      if (mode === 'signin') {
        await signIn(form.get('email'), form.get('password'))
      } else {
        await registerPatient({
          fullName: form.get('fullName'),
          email: form.get('email'),
          password: form.get('password'),
          dateOfBirth: form.get('dateOfBirth'),
          biologicalSex: form.get('biologicalSex'),
          bloodGroup: form.get('bloodGroup'),
          allergies: form.get('allergies'),
          phoneNumber: form.get('phoneNumber'),
          emergencyContact: form.get('emergencyContact'),
        })
      }
    } catch (requestError) {
      setFormError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  const fieldClass = 'cc-search-input max-w-none rounded-[8px]'

  return (
    <main className="min-h-screen bg-cc-app-bg">
      {mockBannerVisible && (
        <div className="cc-alert cc-alert--info flex items-center justify-between rounded-none border-x-0 border-t-0 px-4" role="status">
          <span>Mock Mode Active — Using local test data</span>
          <button type="button" className="cc-btn cc-btn--secondary h-7 px-2" aria-label="Dismiss mock mode banner" onClick={() => setMockBannerVisible(false)}>
            ×
          </button>
        </div>
      )}
      <div className="grid min-h-[calc(100vh-44px)] place-items-center px-4 py-8">
      <section className="cc-card w-full max-w-md mx-auto p-5 sm:p-6">
        <div className="cc-patient-id-card mb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/75">Clinic Care</p>
          <h1 className="mt-2 text-2xl text-white">Digital Hospital Book</h1>
          <p className="mt-2 text-sm text-white/80">Your personal health record</p>
        </div>

        {mockMode && (
          <button
            type="button"
            className="cc-btn cc-btn--secondary mb-4 w-full"
            onClick={quickLogin}
            disabled={busy}
          >
            Demo Patient Quick Login (Mock)
          </button>
        )}

        <div className="mb-5 grid grid-cols-2 rounded-full bg-cc-surface-subtle p-1" role="tablist">
          <button type="button" role="tab" aria-selected={mode === 'signin'} className={`cc-btn ${mode === 'signin' ? 'cc-btn--primary' : 'cc-btn--secondary'} rounded-full`} onClick={() => setMode('signin')}>
            Sign In
          </button>
          <button type="button" role="tab" aria-selected={mode === 'register'} className={`cc-btn ${mode === 'register' ? 'cc-btn--primary' : 'cc-btn--secondary'} rounded-full`} onClick={() => setMode('register')}>
            Create Digital Hospital Book
          </button>
        </div>

        <form className="grid gap-3" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <label className="grid gap-1 text-sm font-semibold">Full Name
                <input className={fieldClass} name="fullName" autoComplete="name" required />
              </label>
              <label className="grid gap-1 text-sm font-semibold">Date of Birth
                <input className={fieldClass} name="dateOfBirth" type="date" required />
              </label>
              <label className="grid gap-1 text-sm font-semibold">Biological Sex
                <select className={fieldClass} name="biologicalSex" required defaultValue="">
                  <option value="" disabled>Select biological sex</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Intersex">Intersex</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </label>
              <label className="grid gap-1 text-sm font-semibold">Blood Group
                <select className={fieldClass} name="bloodGroup" required defaultValue="">
                  <option value="" disabled>Select blood group</option>
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((value) => <option key={value}>{value}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-sm font-semibold">Allergies
                <input className={fieldClass} name="allergies" placeholder="None, or list allergies" />
              </label>
              <label className="grid gap-1 text-sm font-semibold">Phone Number
                <input className={fieldClass} name="phoneNumber" type="tel" autoComplete="tel" required />
              </label>
              <label className="grid gap-1 text-sm font-semibold">Emergency Contact
                <input className={fieldClass} name="emergencyContact" placeholder="Name and phone number" required />
              </label>
            </>
          )}

          <label className="grid gap-1 text-sm font-semibold">Email
            <input className={fieldClass} name="email" type="email" autoComplete="email" required />
          </label>
          <label className="grid gap-1 text-sm font-semibold">Password
            <input className={fieldClass} name="password" type="password" minLength="6" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} required />
          </label>

          {(formError || error) && (
            <p className="cc-alert cc-alert--danger" role="alert">{formError || error}</p>
          )}
          <button className="cc-btn cc-btn--primary h-11" type="submit" disabled={busy}>
            {busy ? 'Please wait...' : mode === 'signin' ? 'Sign In' : 'Create Digital Hospital Book'}
          </button>
        </form>
      </section>
      </div>
    </main>
  )
}
