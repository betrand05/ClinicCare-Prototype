import { PatientAuthProvider, usePatientAuth } from './context/PatientAuthContext'
import PatientAuthPage from './pages/patient/PatientAuthPage'
import PatientMobileShell from './layouts/PatientMobileShell'
import { StaffAuthProvider, useStaffAuth } from './context/StaffAuthContext'
import StaffLoginPage from './pages/StaffLoginPage'
import RoleWorkspaceShell from './components/RoleWorkspaceShell'
import './App.css'

function PatientApp() {
  const { user, profile, loading } = usePatientAuth()

  if (loading) {
    return (
      <main className="min-h-screen grid place-items-center bg-cc-app-bg">
        <p className="text-sm text-[var(--cc-text-secondary)]">Loading Clinic Care...</p>
      </main>
    )
  }

  const isRegisteredPatient =
    Boolean(user) &&
    profile?.accountType === 'PATIENT'

  if (isRegisteredPatient) {
    return <PatientMobileShell />
  }

  return <PatientAuthPage />
}

export default function App() {
  if (window.location.pathname.startsWith('/staff')) {
    return (
      <StaffAuthProvider>
        <StaffRoute />
      </StaffAuthProvider>
    )
  }

  return (
    <PatientAuthProvider>
      <PatientApp />
    </PatientAuthProvider>
  )
}

function StaffRoute() {
  const { staff, loading } = useStaffAuth()
  if (loading) {
    return (
      <main className="min-h-screen grid place-items-center bg-cc-app-bg">
        <p className="text-sm text-[var(--cc-text-secondary)]">Loading Staff Console...</p>
      </main>
    )
  }
  return staff ? <RoleWorkspaceShell /> : <StaffLoginPage />
}
