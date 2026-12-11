import { useEffect, useState } from 'react'
import { useStaffAuth } from '../context/StaffAuthContext'
import { getRolePage } from '../config/rolePages'
import { searchStaffPatients } from '../services/staffApi'
import DoctorConsolePage from '../pages/staff/DoctorConsolePage'
import NursingWardPage from '../pages/staff/NursingWardPage'
import ReceptionPage from '../pages/staff/ReceptionPage'
import DiagnosticsPage from '../pages/staff/DiagnosticsPage'
import PharmacyPage from '../pages/staff/PharmacyPage'
import CashierPage from '../pages/staff/CashierPage'
import GovernanceRosterPage from '../pages/staff/GovernanceRosterPage'

export default function RoleWorkspaceShell() {
  const { staff, signOut } = useStaffAuth()
  const [dark, setDark] = useState(() => localStorage.getItem('clinic-care-theme') === 'dark')
  const [search, setSearch] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [selectedMrn, setSelectedMrn] = useState('CC-2026-0842')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
    localStorage.setItem('clinic-care-theme', dark ? 'dark' : 'light')
  }, [dark])

  useEffect(() => {
    if (!search.trim()) {
      setSearchResults([])
      return undefined
    }
    const timer = window.setTimeout(() => {
      searchStaffPatients(search).then(setSearchResults).catch(() => setSearchResults([]))
    }, 180)
    return () => window.clearTimeout(timer)
  }, [search])

  const role = staff?.role
  const config = getRolePage(role)
  if (!config) {
    return (
      <main className="min-h-screen grid place-items-center bg-cc-app-bg px-4">
        <section className="cc-card max-w-md text-center">
          <h1 className="font-display text-xl">Authorization restricted</h1>
          <p className="cc-alert cc-alert--danger mt-4">
            Unrecognized or patient staff role. Access to the Staff Console is denied.
          </p>
          <button type="button" className="cc-btn cc-btn--primary mt-4" onClick={signOut}>
            Return to Staff Sign In
          </button>
        </section>
      </main>
    )
  }

  const initials =
    staff.initials ||
    staff.name?.split(' ').map((part) => part[0]).join('').slice(0, 2) ||
    'SC'

  let workspace
  switch (config.pageKey) {
    case 'doctor':
      workspace = <DoctorConsolePage selectedMrn={selectedMrn} />
      break
    case 'nursing':
      workspace = <NursingWardPage />
      break
    case 'reception':
      workspace = <ReceptionPage />
      break
    case 'diagnostics':
      workspace = <DiagnosticsPage />
      break
    case 'pharmacy':
      workspace = <PharmacyPage selectedMrn={selectedMrn} />
      break
    case 'cashier':
      workspace = <CashierPage />
      break
    case 'governance':
      workspace = <GovernanceRosterPage />
      break
    default:
      workspace = (
        <section className="cc-card">
          <h1 className="font-display text-xl">Authorization restricted</h1>
        </section>
      )
  }

  return (
    <main className="cc-shell">
      <aside className="cc-sidebar">
        <div>
          <div className="mb-5 px-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70">Clinic Care • Santé Plus</p>
            <p className="mt-2 font-bold text-white">{config.roleLabel} Workspace</p>
          </div>
          <div className="rounded-[10px] bg-white/10 p-3">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-sm font-bold text-cc-primary">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white">{staff.name}</p>
                <p className="truncate text-[11px] text-white/75">{config.roleLabel}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-2">
          <span className="cc-badge cc-badge--success justify-center">• Online Synced</span>
          <button type="button" className="cc-btn cc-btn--secondary w-full" onClick={signOut}>
            Sign Out
          </button>
        </div>
      </aside>

      <section className="min-w-0 flex-1">
        <header className="cc-topbar px-4 lg:px-6">
          <div className="relative w-full max-w-xl">
            <input
              className="cc-search-input max-w-xl"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search MRN or patient record"
              aria-label="Role workspace record search"
            />
            {searchResults.length > 0 && (
              <div className="absolute left-0 right-0 top-11 z-30 rounded-[10px] border border-[var(--cc-border)] bg-[var(--cc-surface)] p-2 shadow-[var(--shadow-cc-md)]">
                {searchResults.map((patient) => (
                  <button
                    type="button"
                    key={patient.mrn}
                    className="flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-left text-sm hover:bg-[var(--cc-surface-subtle)]"
                    onClick={() => {
                      setSearch(`${patient.mrn} • ${patient.name}`)
                      setSelectedMrn(patient.mrn)
                      setSearchResults([])
                    }}
                  >
                    <span><strong>{patient.name}</strong><span className="cc-tabular ml-2 text-[11px] text-[var(--cc-text-muted)]">{patient.mrn}</span></span>
                    <span className="cc-badge cc-badge--primary">{patient.status}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="cc-badge cc-badge--primary hidden sm:inline-flex">
              {config.roleLabel} • Day Shift
            </span>
            <button
              type="button"
              className="cc-btn cc-btn--secondary size-9 px-0"
              onClick={() => setDark((value) => !value)}
              aria-label={dark ? 'Use light theme' : 'Use dark theme'}
            >
              {dark ? '☀' : '☾'}
            </button>
          </div>
        </header>
        <div className="cc-content">
          <div>
            <p className="text-xs font-semibold text-cc-primary">{config.roleLabel}</p>
            <h1 className="font-display mt-1 text-xl">{config.title}</h1>
          </div>
          {workspace}
        </div>
      </section>
    </main>
  )
}
