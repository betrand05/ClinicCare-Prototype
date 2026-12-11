import { useEffect, useMemo, useState } from 'react'
import { useStaffAuth } from '../context/StaffAuthContext'
import { getStaffDashboardData, searchStaffPatients } from '../services/staffApi'
import DoctorConsolePage from '../pages/staff/DoctorConsolePage'
import AdmissionWardPage from '../pages/staff/AdmissionWardPage'
import LabRadiologyPage from '../pages/staff/LabRadiologyPage'
import PharmacyPage from '../pages/staff/PharmacyPage'
import CashierBillingPage from '../pages/staff/CashierBillingPage'
import DischargeSummaryPage from '../pages/staff/DischargeSummaryPage'
import ShiftRosterPage from '../pages/staff/ShiftRosterPage'
import AuditLogPage from '../pages/staff/AuditLogPage'
import WardLockOverridePage from '../pages/staff/WardLockOverridePage'
import ReceptionOpdPage from '../pages/staff/ReceptionOpdPage'
import TriageAcuityPage from '../pages/staff/TriageAcuityPage'
import MarVitalsPage from '../pages/staff/MarVitalsPage'
import BedsideTabletPage from '../pages/staff/BedsideTabletPage'
import RadiologyQueuePage from '../pages/staff/RadiologyQueuePage'

const navigationGroups = [
  {
    label: 'TRACK 1 • GOVERNANCE',
    items: ['Shift Roster', 'Ward-Lock Override', 'Security Audit Log'],
  },
  {
    label: 'TRACK 2 • OPD & TRIAGE',
    items: ['Reception & OPD', 'Triage Acuity', 'Doctor Console'],
  },
  {
    label: 'TRACK 3 • INPATIENT',
    items: ['Admission & Ward', 'MAR & Vitals', 'Discharge & Billing', 'Bedside Tablet'],
  },
  {
    label: 'TRACK 4 • DIAGNOSTICS',
    items: ['Lab & Radiology', 'Clinical Pharmacy', 'Cashier & Clearance'],
  },
]

export default function StaffAppShell() {
  const { staff, signOut } = useStaffAuth()
  const [activePage, setActivePage] = useState('Reception & OPD')
  const [search, setSearch] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [dashboard, setDashboard] = useState(null)
  const [selectedDoctorMrn, setSelectedDoctorMrn] = useState('CC-2026-0842')
  const [selectedAdmissionMrn, setSelectedAdmissionMrn] = useState('CC-2026-0842')
  const [dark, setDark] = useState(() => localStorage.getItem('clinic-care-theme') === 'dark')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
    localStorage.setItem('clinic-care-theme', dark ? 'dark' : 'light')
  }, [dark])

  useEffect(() => {
    getStaffDashboardData().then(setDashboard).catch(() => setDashboard(null))
  }, [])

  useEffect(() => {
    if (!search.trim()) {
      setSearchResults([])
      return
    }
    const timer = window.setTimeout(() => {
      searchStaffPatients(search).then(setSearchResults).catch(() => setSearchResults([]))
    }, 180)
    return () => window.clearTimeout(timer)
  }, [search])

  const roleTitle = useMemo(
    () => staff?.roleTitle || staff?.role?.replaceAll('_', ' ') || 'Staff',
    [staff],
  )

  return (
    <main className="cc-shell">
      <aside className="cc-sidebar">
        <div>
          <div className="mb-4 px-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70">Clinic Care</p>
            <p className="text-lg font-bold text-white">Santé Plus</p>
          </div>
          <nav aria-label="Staff console navigation">
            {navigationGroups.map((group) => (
              <div key={group.label}>
                <p className="cc-nav-group-label">{group.label}</p>
                {group.items.map((item) => (
                  <button
                    type="button"
                    key={item}
                    className={`cc-nav-item ${activePage === item ? 'is-active' : ''}`}
                    onClick={() => setActivePage(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            ))}
          </nav>
        </div>

        <div className="rounded-[10px] bg-white/10 p-3">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-sm font-bold text-cc-primary">
              {staff?.initials || staff?.name?.split(' ').map((part) => part[0]).join('').slice(0, 2) || 'SC'}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">{staff?.name}</p>
              <p className="truncate text-[11px] text-white/75">{roleTitle}</p>
            </div>
          </div>
          <button type="button" className="cc-btn cc-btn--secondary mt-3 w-full" onClick={signOut}>
            Sign out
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
              placeholder="Search MRN, Patient Name, Invoice or Staff"
              aria-label="Global staff search"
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
                      setSelectedDoctorMrn(patient.mrn)
                      setSelectedAdmissionMrn(patient.mrn)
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
            <span className="cc-badge cc-badge--success hidden sm:inline-flex">
              Online Synced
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
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-cc-primary">{roleTitle}</p>
              <h1 className="font-display mt-1 text-xl">{activePage}</h1>
            </div>
            {dashboard && (
              <span className="cc-badge cc-badge--secondary">
                {dashboard.patients?.length || 0} patients loaded
              </span>
            )}
          </div>

          {activePage === 'Shift Roster' ? (
            <section>
              <ShiftRosterPage />
            </section>
          ) : activePage === 'Ward-Lock Override' ? (
            <section><WardLockOverridePage /></section>
          ) : activePage === 'Security Audit Log' ? (
            <section>
              <AuditLogPage />
            </section>
          ) : activePage === 'Reception & OPD' ? (
            <section><ReceptionOpdPage /></section>
          ) : activePage === 'Triage Acuity' ? (
            <section><TriageAcuityPage /></section>
          ) : activePage === 'Doctor Console' ? (
            <section>
              <DoctorConsolePage selectedMrn={selectedDoctorMrn} />
            </section>
          ) : activePage === 'Admission & Ward' ? (
            <section>
              <AdmissionWardPage selectedMrn={selectedAdmissionMrn} />
            </section>
          ) : activePage === 'MAR & Vitals' ? (
            <section><MarVitalsPage /></section>
          ) : activePage === 'Bedside Tablet' ? (
            <section><BedsideTabletPage /></section>
          ) : activePage === 'Lab & Radiology' ? (
            <section>
              <LabRadiologyPage onDepartmentSwitch={(department) => {
                if (department === 'Radiology') setActivePage('Radiology')
                if (department === 'Lab') setActivePage('Lab & Radiology')
              }} />
            </section>
          ) : activePage === 'Radiology' ? (
            <section><RadiologyQueuePage /></section>
          ) : activePage === 'Clinical Pharmacy' ? (
            <section>
              <PharmacyPage
                selectedMrn={selectedAdmissionMrn}
                onDepartmentSwitch={(department) => {
                  const routes = {
                    Lab: 'Lab & Radiology',
                    Radiology: 'Lab & Radiology',
                    Pharmacy: 'Clinical Pharmacy',
                    Cashier: 'Cashier & Clearance',
                  }
                  setActivePage(routes[department])
                }}
              />
            </section>
          ) : activePage === 'Cashier & Clearance' ? (
            <section>
              <CashierBillingPage
                selectedMrn={selectedAdmissionMrn}
                onDepartmentSwitch={(department) => {
                  const routes = {
                    Lab: 'Lab & Radiology',
                    Radiology: 'Lab & Radiology',
                    Pharmacy: 'Clinical Pharmacy',
                    Cashier: 'Cashier & Clearance',
                  }
                  setActivePage(routes[department])
                }}
              />
            </section>
          ) : activePage === 'Discharge & Billing' ? (
            <section>
              <DischargeSummaryPage selectedMrn={selectedAdmissionMrn} />
            </section>
          ) : (
          <section className="cc-card">
            <h2 className="font-display text-base">Choose a Staff Console View</h2>
            <p className="mt-2 text-sm text-[var(--cc-text-secondary)]">
              Select a Track 1–4 navigation item to open its Clinic Care screen.
            </p>
          </section>
          )}
        </div>
      </section>
    </main>
  )
}
