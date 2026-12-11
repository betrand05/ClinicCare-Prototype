import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { signInWithEmailAndPassword, signOut as firebaseSignOut } from 'firebase/auth'
import { auth } from '../firebase/client'
import { STAFF_MOCK_MODE, getStaffProfile } from '../services/staffApi'
import { staffDirectory } from '../mocks/staffMockData'

const StaffAuthContext = createContext(null)
const STAFF_RESTRICTED_MESSAGE =
  'Staff account required. Patient accounts are not allowed in the Clinic Care Staff Console.'

const acceptedStaffRoles = new Set([
  'RECEPTION',
  'TRIAGE',
  'DOCTOR',
  'LAB',
  'PHARMACY',
  'CASHIER',
  'ADMIN',
  'NURSE',
  'CLINICAL_DIRECTOR',
  'WARD_RN',
  'RADIOLOGY',
  'ROSTER_MANAGER',
])

export function StaffAuthProvider({ children }) {
  const [staff, setStaff] = useState(null)
  const [loading, setLoading] = useState(!STAFF_MOCK_MODE)
  const [error, setError] = useState('')

  useEffect(() => {
    if (STAFF_MOCK_MODE) {
      setLoading(false)
      return undefined
    }
    if (!auth) {
      setLoading(false)
      setError('Firebase Authentication is not configured.')
      return undefined
    }

    let active = true
    async function hydrate() {
      try {
        const firebaseUser = auth.currentUser
        if (!firebaseUser) {
          if (active) setStaff(null)
          return
        }
        await firebaseUser.getIdToken(true)
        const profile = await getStaffProfile()
        const role = profile?.role
        if (profile?.accountType === 'PATIENT' || role === 'PATIENT') {
          throw new Error(STAFF_RESTRICTED_MESSAGE)
        }
        if (profile?.accountType !== 'STAFF' || !acceptedStaffRoles.has(role)) {
          throw new Error(STAFF_RESTRICTED_MESSAGE)
        }
        if (active) {
          setStaff({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            name: profile?.name || firebaseUser.displayName || 'Clinic Staff',
            role,
            roleTitle: profile?.roleTitle || profile?.name || role,
            accountType: 'STAFF',
          })
        }
      } catch (staffError) {
        if (auth.currentUser) await firebaseSignOut(auth)
        if (active) {
          setStaff(null)
          setError(staffError.message)
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    hydrate()
    return () => {
      active = false
    }
  }, [])

  async function signIn(email, password) {
    setError('')
    if (STAFF_MOCK_MODE) throw new Error('Use the mock role login in Mock Mode.')
    if (!auth) throw new Error('Firebase Authentication is not configured.')

    let credential
    try {
      credential = await signInWithEmailAndPassword(auth, email, password)
    } catch (authError) {
      if (authError.code === 'auth/invalid-credential' ||
          authError.code === 'auth/wrong-password' ||
          authError.code === 'auth/user-not-found') {
        throw new Error('Invalid staff email or password.')
      }
      if (authError.code === 'auth/invalid-email') {
        throw new Error('Enter a valid staff email address.')
      }
      if (authError.code === 'auth/too-many-requests') {
        throw new Error('Too many sign-in attempts. Wait a moment and try again.')
      }
      throw new Error(authError.message || 'Staff sign-in failed.')
    }

    try {
      await credential.user.getIdToken(true)
      const profile = await getStaffProfile()
      const role = profile?.role
      if (profile?.accountType === 'PATIENT' || role === 'PATIENT') {
        await firebaseSignOut(auth)
        throw new Error(STAFF_RESTRICTED_MESSAGE)
      }
      if (profile?.accountType !== 'STAFF' || !acceptedStaffRoles.has(role)) {
        await firebaseSignOut(auth)
        throw new Error(STAFF_RESTRICTED_MESSAGE)
      }
      setStaff({
        uid: credential.user.uid,
        email: credential.user.email,
        name: profile?.name || credential.user.displayName || 'Clinic Staff',
        role,
        roleTitle: profile?.roleTitle || profile?.name || role,
        accountType: 'STAFF',
      })
    } catch (profileError) {
      await firebaseSignOut(auth)
      if (profileError.message === STAFF_RESTRICTED_MESSAGE) throw profileError
      throw new Error(profileError.message || 'Unable to load the staff profile.')
    }
  }

  function mockSignIn(role) {
    if (!acceptedStaffRoles.has(role)) {
      setError(STAFF_RESTRICTED_MESSAGE)
      return
    }
    const directory = staffDirectory[role]
    setStaff({
      uid: `mock-staff-${role.toLowerCase()}`,
      email: `${role.toLowerCase()}@cliniccare.local`,
      name: directory.name,
      role,
      roleTitle: directory.title,
      initials: directory.initials,
      accountType: 'STAFF',
    })
    setError('')
  }

  async function signOut() {
    setError('')
    if (!STAFF_MOCK_MODE && auth) await firebaseSignOut(auth)
    setStaff(null)
  }

  const value = useMemo(
    () => ({ staff, loading, error, signIn, mockSignIn, signOut }),
    [staff, loading, error],
  )

  return <StaffAuthContext.Provider value={value}>{children}</StaffAuthContext.Provider>
}

export function useStaffAuth() {
  const context = useContext(StaffAuthContext)
  if (!context) throw new Error('useStaffAuth must be used inside StaffAuthProvider')
  return context
}

export { STAFF_RESTRICTED_MESSAGE, acceptedStaffRoles }
