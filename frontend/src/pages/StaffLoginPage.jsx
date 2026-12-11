import { useState } from 'react'
import { useStaffAuth } from '../context/StaffAuthContext'
import { STAFF_MOCK_MODE } from '../services/staffApi'
import { staffDirectory, staffRoles } from '../mocks/staffMockData'

export default function StaffLoginPage() {
  const { signIn, mockSignIn, error } = useStaffAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setFormError('')
    try {
      await signIn(email, password)
    } catch (requestError) {
      const message = requestError?.message || ''
      if (message.toLowerCase().includes('api route not found')) {
        setFormError('The Staff profile API route is unavailable. Verify the backend is running and restart /staff.')
      } else {
        setFormError(message)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="min-h-screen grid place-items-center bg-cc-app-bg px-4 py-8">
      <section className="cc-card w-full max-w-md">
        <div className="mb-5 rounded-[12px] bg-cc-primary p-5 text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">Clinic Care • Santé Plus</p>
          <h1 className="mt-2 text-2xl text-white">Staff Console</h1>
        </div>

        {STAFF_MOCK_MODE ? (
          <div>
            <p className="text-sm text-[var(--cc-text-secondary)]">Mock Staff Quick Login</p>
            <div className="mt-3 grid max-h-72 grid-cols-2 gap-2 overflow-y-auto">
              {staffRoles.map((role) => (
                <button
                  type="button"
                  key={role}
                  className="cc-btn cc-btn--secondary h-auto min-h-14 flex-col items-start px-3 text-left"
                  onClick={() => mockSignIn(role)}
                >
                  <span className="w-full truncate text-[12px]">{staffDirectory[role].name}</span>
                  <span className="cc-badge cc-badge--primary mt-1">{role}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <form className="grid gap-3" onSubmit={submit}>
            <label className="grid gap-1 text-sm font-semibold">
              Staff Email
              <input
                className="cc-search-input max-w-none rounded-[8px]"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="username"
                required
              />
            </label>
            <label className="grid gap-1 text-sm font-semibold">
              Password
              <input
                className="cc-search-input max-w-none rounded-[8px]"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
              />
            </label>
            <button className="cc-btn cc-btn--primary h-11" type="submit" disabled={busy}>
              {busy ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        )}

        {(formError || error) && (
          <p className="cc-alert cc-alert--danger mt-4" role="alert">
            {formError || error}
          </p>
        )}
      </section>
    </main>
  )
}
