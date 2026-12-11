import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth'
import { auth } from '../firebase/client'
import {
  getMockMode,
  getMyProfile,
  registerPatientProfile,
} from '../services/patientApi'

const PatientAuthContext = createContext(null)
const RESTRICTED_MESSAGE =
  'Access restricted to registered patients. Please use your Patient Digital Hospital Book account.'

export function PatientAuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const MOCK_MODE = getMockMode()

  const refreshPatient = useCallback(async (firebaseUser = auth?.currentUser) => {
    if (MOCK_MODE) {
      const remoteProfile = await getMyProfile()
      setProfile(remoteProfile)
      return remoteProfile
    }
    if (!firebaseUser) {
      setProfile(null)
      return null
    }

    const tokenResult = await firebaseUser.getIdTokenResult(true)
    const claimsAccountType = tokenResult.claims.accountType
    const claimsRole = tokenResult.claims.role

    if (claimsAccountType && claimsAccountType !== 'PATIENT') throw new Error(RESTRICTED_MESSAGE)
    if (claimsRole && claimsRole !== 'PATIENT') throw new Error(RESTRICTED_MESSAGE)

    const remoteProfile = await getMyProfile()
    if (remoteProfile.accountType !== 'PATIENT') throw new Error(RESTRICTED_MESSAGE)
    setProfile(remoteProfile)
    return remoteProfile
  }, [])

  useEffect(() => {
    if (MOCK_MODE) {
      setLoading(false)
      return undefined
    }
    if (!auth) {
      setLoading(false)
      setError('Firebase Web App configuration is missing.')
      return undefined
    }

    return onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true)
      setError('')
      if (!firebaseUser) {
        setUser(null)
        setProfile(null)
        setLoading(false)
        return
      }

      try {
        setUser(firebaseUser)
        await refreshPatient(firebaseUser)
      } catch (authError) {
        await firebaseSignOut(auth)
        setUser(null)
        setProfile(null)
        setError(authError.message === RESTRICTED_MESSAGE ? RESTRICTED_MESSAGE : authError.message)
      } finally {
        setLoading(false)
      }
    })
  }, [refreshPatient])

  const signIn = async (email, password) => {
    setError('')
    if (MOCK_MODE) {
      const remoteProfile = await getMyProfile()
      setUser({ uid: remoteProfile.uid, email: email || remoteProfile.email })
      setProfile(remoteProfile)
      return remoteProfile
    }
    if (!auth) throw new Error('Firebase is not configured.')
    const credential = await signInWithEmailAndPassword(auth, email, password)
    await refreshPatient(credential.user)
    return credential.user
  }

  const registerPatient = async (payload) => {
    setError('')
    if (MOCK_MODE) {
      const remoteProfile = await registerPatientProfile(payload)
      setUser({ uid: remoteProfile.uid, email: payload.email })
      setProfile(remoteProfile)
      return remoteProfile
    }
    if (!auth) throw new Error('Firebase is not configured.')
    const credential = await createUserWithEmailAndPassword(auth, payload.email, payload.password)
    await updateProfile(credential.user, { displayName: payload.fullName })
    await credential.user.getIdToken(true)
    await registerPatientProfile({
      fullName: payload.fullName,
      dateOfBirth: payload.dateOfBirth,
      biologicalSex: payload.biologicalSex,
      bloodGroup: payload.bloodGroup,
      allergies: payload.allergies,
      phoneNumber: payload.phoneNumber,
      emergencyContact: payload.emergencyContact,
    })
    await refreshPatient(credential.user)
  }

  const signOut = async () => {
    setError('')
    if (MOCK_MODE) {
      setUser(null)
      setProfile(null)
      return
    }
    if (auth) await firebaseSignOut(auth)
    setUser(null)
    setProfile(null)
  }

  const value = useMemo(
    () => ({ user, profile, loading, error, signIn, registerPatient, signOut, refreshPatient }),
    [user, profile, loading, error, refreshPatient],
  )

  return <PatientAuthContext.Provider value={value}>{children}</PatientAuthContext.Provider>
}

export function usePatientAuth() {
  const context = useContext(PatientAuthContext)
  if (!context) throw new Error('usePatientAuth must be used inside PatientAuthProvider')
  return context
}

export { RESTRICTED_MESSAGE }
