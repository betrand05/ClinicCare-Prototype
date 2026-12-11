import { useEffect, useState } from 'react'
import { usePatientAuth } from '../context/PatientAuthContext'
import PatientProfileIdTab from '../pages/patient/PatientProfileIdTab'
import PatientCareRxTab from '../pages/patient/PatientCareRxTab'
import PatientVitalsDocsTab from '../pages/patient/PatientVitalsDocsTab'
import PatientBookHomePage from '../pages/patient/PatientBookHomePage'
import VisitorRoomFinderPage from '../pages/patient/VisitorRoomFinderPage'
import { getMockMode } from '../services/patientApi'

const segmentedTabs = [
  { id: 'profile', label: 'Profile & ID' },
  { id: 'care', label: 'Care & Rx' },
  { id: 'vitals', label: 'Vitals & Docs' },
]

export default function PatientMobileShell() {
  const { profile, signOut } = usePatientAuth()
  const [topTab, setTopTab] = useState('profile')
  const [bottomTab, setBottomTab] = useState('book')
  const [dark, setDark] = useState(() => {
    const savedTheme = localStorage.getItem('clinic-care-theme')
    const isDark = savedTheme === 'dark'
    document.documentElement.classList.toggle('dark', isDark)
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light')
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light'
    return isDark
  })
  const [mockBannerVisible, setMockBannerVisible] = useState(getMockMode())

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
    localStorage.setItem('clinic-care-theme', dark ? 'dark' : 'light')
  }, [dark])

  return (
    <main className="min-h-screen bg-cc-app-bg pb-24">
      {mockBannerVisible && (
        <div className="cc-alert cc-alert--info flex items-center justify-between rounded-none border-x-0 border-t-0 px-4" role="status">
          <span>Mock Mode Active — Using local test data</span>
          <button type="button" className="cc-btn cc-btn--secondary h-7 px-2" onClick={() => setMockBannerVisible(false)} aria-label="Dismiss mock mode banner">
            ×
          </button>
        </div>
      )}
      <header className="cc-mobile-topbar px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-cc-primary text-xl text-white" aria-hidden="true">▣</div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-cc-primary">Digital Hospital Book</p>
            <p className="truncate cc-display text-sm">{profile?.fullName || 'Patient'}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className="cc-btn cc-btn--secondary size-9 px-0" aria-label={dark ? 'Use light theme' : 'Use dark theme'} onClick={() => setDark((value) => !value)}>
            {dark ? '☀' : '☾'}
          </button>
          <button type="button" className="cc-btn cc-btn--secondary" onClick={signOut}>Sign Out</button>
        </div>
      </header>

      {bottomTab === 'book' && (
        <section className="mx-auto max-w-xl p-4">
          <PatientBookHomePage
            onOpenProfile={() => {
              setTopTab('profile')
              setBottomTab('self')
            }}
          />
        </section>
      )}

      {bottomTab === 'self' && (
        <>
          <nav className="sticky top-16 z-20 border-b border-cc-border-subtle bg-cc-surface px-4 py-2" aria-label="Hospital book sections">
            <div className="mx-auto grid max-w-xl grid-cols-3 rounded-full bg-cc-surface-subtle p-1">
              {segmentedTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-selected={topTab === tab.id}
                  onClick={() => setTopTab(tab.id)}
                  className={`cc-btn h-9 rounded-full px-2 text-xs ${topTab === tab.id ? 'cc-btn--primary' : 'cc-btn--secondary'}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </nav>
          <section className="mx-auto max-w-xl p-4" id={topTab}>
            {topTab === 'profile' && <PatientProfileIdTab />}
            {topTab === 'care' && <PatientCareRxTab />}
            {topTab === 'vitals' && <PatientVitalsDocsTab />}
          </section>
        </>
      )}
      {bottomTab === 'rooms' && (
        <section className="mx-auto max-w-xl p-4"><VisitorRoomFinderPage /></section>
      )}

      <nav className="cc-bottom-nav px-2" aria-label="Patient navigation">
        <div className="grid w-full grid-cols-3">
          {[
            ['book', 'Book Home', (
              <svg key="book-icon" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z" />
                <path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5A2.5 2.5 0 0 1 20 21.5v-16Z" />
              </svg>
            )],
            ['self', 'Self-Service', (
              <svg key="self-icon" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                <path d="M9 3h6v4H9z" />
                <path d="M9 5H5v16h14V5h-4" />
                <path d="M12 9v8M8 13h8" />
              </svg>
            )],
            ['rooms', 'Room Finder', (
              <svg key="room-icon" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
                <circle cx="12" cy="10" r="2.5" />
              </svg>
            )],
          ].map(([id, label, icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setBottomTab(id)}
              className={`cc-bottom-nav-item ${bottomTab === id ? 'is-active' : ''}`}
              aria-current={bottomTab === id ? 'page' : undefined}
            >
              <span className="grid h-6 place-items-center" aria-hidden="true">{icon}</span>
              {label}
            </button>
          ))}
        </div>
      </nav>
    </main>
  )
}
