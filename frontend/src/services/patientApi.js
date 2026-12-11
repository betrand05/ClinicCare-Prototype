import { auth } from '../firebase/client'
import { mockPatientRecord } from '../mocks/patientMockData'

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
export const MOCK_MODE = import.meta.env.VITE_USE_MOCK === 'true'

function mockProfile() {
  return JSON.parse(JSON.stringify(mockPatientRecord))
}

export function getMockMode() {
  return MOCK_MODE
}

async function patientRequest(path, options = {}) {
  const headers = new Headers(options.headers || {})
  headers.set('Content-Type', 'application/json')

  const token = await auth?.currentUser?.getIdToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  })
  const data = await response.json().catch(() => null)

  if (!response.ok) {
    const error = new Error(data?.error || data?.message || `Request failed (${response.status})`)
    error.status = response.status
    throw error
  }
  return data
}

export function registerPatientProfile(payload) {
  if (MOCK_MODE) {
    Object.assign(mockPatientRecord, payload)
    mockPatientRecord.accountType = 'PATIENT'
    mockPatientRecord.fullName = payload.fullName || mockPatientRecord.fullName
    mockPatientRecord.phone = payload.phoneNumber || mockPatientRecord.phone
    mockPatientRecord.phoneNumber = payload.phoneNumber || mockPatientRecord.phoneNumber
    return Promise.resolve(mockProfile())
  }
  return patientRequest('/auth/register-patient', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function getMyProfile() {
  if (MOCK_MODE) return Promise.resolve(mockProfile())
  return patientRequest('/auth/me')
}

export function getPatientRecord(mrn) {
  if (MOCK_MODE) {
    if (mrn && mrn !== mockPatientRecord.mrn) {
      return Promise.reject(new Error('You can only access your own hospital book.'))
    }
    return Promise.resolve(mockProfile())
  }
  return patientRequest(`/patients/${encodeURIComponent(mrn)}`)
}

export function updateContact(mrn, payload) {
  if (MOCK_MODE) {
    if (mrn !== mockPatientRecord.mrn) {
      return Promise.reject(new Error('You can only update your own hospital book.'))
    }
    mockPatientRecord.phone = payload.phone ?? payload.phoneNumber ?? mockPatientRecord.phone
    mockPatientRecord.phoneNumber = payload.phoneNumber ?? payload.phone ?? mockPatientRecord.phoneNumber
    mockPatientRecord.address = payload.address ?? mockPatientRecord.address
    mockPatientRecord.emergencyContact =
      payload.emergencyContact ?? mockPatientRecord.emergencyContact
    return Promise.resolve(mockProfile())
  }
  return patientRequest(`/patients/${encodeURIComponent(mrn)}/portal-contact`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function submitHomeVitals(mrn, payload) {
  if (MOCK_MODE) {
    if (mrn !== mockPatientRecord.mrn) {
      return Promise.reject(new Error('You can only update your own hospital book.'))
    }
    const abnormal =
      payload.isAbnormal ??
      (
        Number(payload.spo2) < 95 ||
        Number(payload.tempC) >= 38 ||
        Number(payload.heartRate) > 100
      )
    mockPatientRecord.vitals.unshift({
      id: `vital-patient-${Date.now()}`,
      ...payload,
      source: 'PATIENT_PORTAL',
      verificationStatus: 'Self-Reported',
      verified: false,
      recordedBy: 'Guardian',
      recordedAt: payload.recordedAt || new Date().toISOString(),
      isAbnormal: abnormal,
    })
    return Promise.resolve(mockProfile().vitals[0])
  }
  return patientRequest(`/patients/${encodeURIComponent(mrn)}/vitals`, {
    method: 'POST',
    body: JSON.stringify({ ...payload, source: 'PATIENT_PORTAL' }),
  })
}
