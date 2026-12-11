import { auth } from '../firebase/client'
import { staffMockData } from '../mocks/staffMockData'

export const STAFF_MOCK_MODE =
  import.meta.env.VITE_USE_MOCK === 'true'

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

async function staffRequest(path, options = {}) {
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
    throw new Error(data?.error || data?.message || `Request failed (${response.status})`)
  }
  return data
}

export function getStaffProfile() {
  if (STAFF_MOCK_MODE) {
    return Promise.resolve(null)
  }
  return staffRequest('/auth/me')
}

export function getStaffDashboardData() {
  if (STAFF_MOCK_MODE) return Promise.resolve(clone(staffMockData))
  return staffRequest('/staff/dashboard')
}

export function searchStaffPatients(query) {
  if (!STAFF_MOCK_MODE) {
    return staffRequest(`/staff/patients/search?q=${encodeURIComponent(query)}`)
  }
  const needle = String(query || '').trim().toLowerCase()
  if (!needle) return Promise.resolve([])
  return Promise.resolve(
    staffMockData.patients.filter((patient) =>
      `${patient.mrn} ${patient.name} ${patient.roomBed}`
        .toLowerCase()
        .includes(needle),
    ),
  )
}

export function getStaffPatientByMrn(mrn) {
  if (STAFF_MOCK_MODE) {
    const patient = staffMockData.patients.find((item) => item.mrn === mrn)
    if (!patient) return Promise.reject(new Error('Patient record not found'))
    return Promise.resolve(clone(patient))
  }
  return staffRequest(`/staff/patients/${encodeURIComponent(mrn)}`)
}

export function completeVisitWithPrescription(mrn, payload) {
  if (STAFF_MOCK_MODE) {
    const patient = staffMockData.patients.find((item) => item.mrn === mrn)
    if (!patient) return Promise.reject(new Error('Patient record not found'))
    patient.visitStatus = 'COMPLETED'
    patient.prescription = clone(payload)
    return Promise.resolve(clone(patient))
  }
  return staffRequest(`/staff/patients/${encodeURIComponent(mrn)}/complete-visit`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function escalateVisit(mrn, payload) {
  if (STAFF_MOCK_MODE) {
    const patient = staffMockData.patients.find((item) => item.mrn === mrn)
    if (!patient) return Promise.reject(new Error('Patient record not found'))
    patient.visitStatus = 'ESCALATED'
    patient.escalatedTo = payload.specialty
    patient.escalationNote = payload.note
    return Promise.resolve(clone(patient))
  }
  return staffRequest(`/staff/patients/${encodeURIComponent(mrn)}/escalate`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function requestInpatientAdmission(mrn, payload = {}) {
  if (STAFF_MOCK_MODE) {
    const patient = staffMockData.patients.find((item) => item.mrn === mrn)
    if (!patient) return Promise.reject(new Error('Patient record not found'))
    patient.visitStatus = 'ADMISSION_REQUESTED'
    patient.status = 'Admission Pending'
    patient.admissionRequest = clone(payload)
    return Promise.resolve(clone(patient))
  }
  return staffRequest(`/staff/patients/${encodeURIComponent(mrn)}/admission-request`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function finalizeAdmission(mrn, payload = {}) {
  if (STAFF_MOCK_MODE) {
    const patient = staffMockData.patients.find((item) => item.mrn === mrn)
    if (!patient) return Promise.reject(new Error('Patient record not found'))
    patient.status = 'Admitted'
    patient.visitStatus = 'ADMITTED'
    patient.roomBed = payload.bed
    patient.guardianConsent = clone(payload)
    return Promise.resolve(clone(patient))
  }
  return staffRequest(`/staff/patients/${encodeURIComponent(mrn)}/finalize-admission`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function publishLabResult(orderId, payload = {}) {
  if (STAFF_MOCK_MODE) {
    const order = staffMockData.labRadiology.find((item) =>
      item.accessionNo === orderId || item.id === orderId,
    )
    if (order) {
      order.status = 'RESULTED'
      order.isAbnormal = payload.isAbnormal
      order.resultValue = payload.resultValue
      order.resultPublishedAt = new Date().toISOString()
    }
    return Promise.resolve(clone(order || { accessionNo: orderId, ...payload }))
  }
  return staffRequest(`/clinical/labs/${encodeURIComponent(orderId)}/result`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function attachRadiologyReport(orderId, payload = {}) {
  if (STAFF_MOCK_MODE) {
    const order = staffMockData.labRadiology.find((item) =>
      item.accessionNo === orderId || item.id === orderId,
    )
    if (order) {
      order.status = 'RESULT READY'
      order.attachmentName = payload.fileName
      order.attachmentType = payload.fileType
      order.attachedAt = new Date().toISOString()
    }
    return Promise.resolve(clone(order || { accessionNo: orderId, ...payload }))
  }
  return staffRequest(`/clinical/radiology/${encodeURIComponent(orderId)}/attachment`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function dispensePharmacyItems(prescriptionId, payload = {}) {
  if (STAFF_MOCK_MODE) {
    const batch = staffMockData.pharmacy.find((item) => item.batch === payload.batch)
    if (!batch) return Promise.reject(Object.assign(new Error('Selected batch was not found'), { status: 409 }))
    if (batch.status === 'EXPIRED • LOCKED') {
      return Promise.reject(Object.assign(new Error('Expired batch is locked and cannot be dispensed'), { status: 409 }))
    }
    for (const item of payload.items || []) {
      if (item.quantity > batch.quantity) {
        return Promise.reject(Object.assign(new Error('Dispensing quantity exceeds remaining batch stock'), { status: 409 }))
      }
    }
    for (const item of payload.items || []) {
      batch.quantity -= item.quantity
    }
    return Promise.resolve({
      prescriptionId,
      batch: payload.batch,
      items: clone(payload.items || []),
      dispensedAt: new Date().toISOString(),
      status: 'DISPENSED',
    })
  }
  return staffRequest(`/clinical/pharmacy/dispense/${encodeURIComponent(prescriptionId)}`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function settleInvoice(invoiceId, payload = {}) {
  if (STAFF_MOCK_MODE) {
    const invoice = staffMockData.invoices.find((item) =>
      item.invoiceNumber === invoiceId,
    )
    if (!invoice) return Promise.reject(new Error('Invoice not found'))
    invoice.status = 'PAID'
    invoice.coPayXaf = 0
    invoice.patientCoPayXaf = 0
    invoice.dischargeCleared = true
    invoice.wardLocked = false
    invoice.paymentMethod = payload.paymentMethod
    invoice.paidAt = new Date().toISOString()
    const patient = staffMockData.patients.find((item) => item.mrn === invoice.mrn)
    if (patient) {
      patient.status = 'Admitted'
      patient.wardLocked = false
      patient.dischargeCleared = true
    }
    staffMockData.auditLogs.unshift({
      id: `AUD-${Date.now()}`,
      actor: 'Jean-Marc Fotsing',
      action: `Settled ${invoiceId} by ${payload.paymentMethod || 'payment method'}`,
      mrn: invoice.mrn,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16),
    })
    return Promise.resolve(clone(invoice))
  }
  return staffRequest(`/billing/invoices/${encodeURIComponent(invoiceId)}/pay`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function completeDischarge(mrn, payload = {}) {
  if (STAFF_MOCK_MODE) {
    const patient = staffMockData.patients.find((item) => item.mrn === mrn)
    if (!patient) return Promise.reject(new Error('Patient record not found'))
    patient.status = 'Discharged'
    patient.visitStatus = 'DISCHARGED'
    patient.wardLocked = false
    patient.roomBedStatus = 'CLEANING'
    patient.dischargeCleared = true

    staffMockData.auditLogs.unshift({
      id: `AUD-${Date.now()}`,
      actor: 'Claire Moreau',
      action: `Completed discharge for ${mrn}; bed transitioned to CLEANING`,
      mrn,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16),
    })
    return Promise.resolve(clone(patient))
  }
  return staffRequest(`/clinical/discharge/${encodeURIComponent(mrn)}/complete`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function assignFloatNurse(payload = {}) {
  if (STAFF_MOCK_MODE) {
    const assignment = {
      id: `FLT-${Date.now()}`,
      nurseName: payload.nurseName,
      ward: payload.ward,
      wardCode: payload.wardCode,
      shift: payload.shift,
      badge: 'Float Pool Nurse',
      status: 'ASSIGNED',
    }
    staffMockData.shiftRoster.unshift({
      staff: payload.nurseName,
      role: 'NURSE',
      shift: payload.shift,
      status: `Float • ${payload.wardCode}`,
    })
    staffMockData.floatAssignments = [
      assignment,
      ...(staffMockData.floatAssignments || []),
    ]
    return Promise.resolve(clone(assignment))
  }
  return staffRequest('/staff/roster/float-assignment', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function getSecurityAuditLogs() {
  if (STAFF_MOCK_MODE) {
    return Promise.resolve(clone(staffMockData.auditLogEntries || []))
  }
  return staffRequest('/security/audit-logs')
}

export function breakGlassOverride(payload = {}) {
  if (STAFF_MOCK_MODE) {
    if (String(payload.pin) !== '9911') {
      return Promise.reject(Object.assign(new Error('Invalid Break-Glass PIN'), { status: 403 }))
    }
    if (!payload.justification || payload.justification.trim().length < 8) {
      return Promise.reject(Object.assign(new Error('A clinical justification of at least 8 characters is required'), { status: 400 }))
    }
    staffMockData.auditLogEntries = [
      {
        id: `AUD-${Date.now()}`,
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
        staffName: payload.staffName || 'Authorized Staff',
        role: payload.staffRole || 'Clinical Lead',
        mrn: payload.mrn,
        wardId: payload.wardId,
        action: 'EMERGENCY OVERRIDE',
        description: payload.justification,
        ipAddress: '10.24.18.44',
        signature: `LEDGER-SIG-${String(Date.now()).slice(-5)}`,
      },
      ...(staffMockData.auditLogEntries || []),
    ]
    return Promise.resolve({ ok: true, override: clone(payload), expiresAt: new Date(Date.now() + 30 * 60000).toISOString() })
  }
  return staffRequest('/security/break-glass', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function registerReceptionPatient(payload = {}) {
  if (STAFF_MOCK_MODE) {
    const mrn = `CC-2026-${String(8450 + staffMockData.patients.length).padStart(4, '0')}`
    const patient = {
      mrn,
      name: payload.fullName,
      dob: payload.dob,
      sex: payload.gender,
      phone: payload.phone,
      allergy: payload.allergies || 'None',
      chiefComplaint: payload.chiefComplaint,
      acuity: 'ROUTINE',
      ward: 'Outpatient',
      roomBed: 'OPD Queue',
      status: 'In OPD',
      visitStatus: 'WAITING',
    }
    staffMockData.patients.push(patient)
    staffMockData.opdQueue.push({
      token: `OPD-${String(22 + staffMockData.opdQueue.length).padStart(3, '0')}`,
      mrn,
      name: payload.fullName,
      department: 'TRIAGE',
      status: 'WAITING',
      waitMinutes: 0,
    })
    return Promise.resolve(clone(patient))
  }
  return staffRequest('/patients', { method: 'POST', body: JSON.stringify(payload) })
}

export function getReceptionPatients() {
  if (STAFF_MOCK_MODE) return Promise.resolve(clone(staffMockData.patients))
  return staffRequest('/patients')
}

export function submitTriageVitals(mrn, payload = {}) {
  if (STAFF_MOCK_MODE) {
    const patient = staffMockData.patients.find((item) => item.mrn === mrn)
    if (patient) patient.triageVitals = clone(payload)
    return Promise.resolve({ mrn, ...payload })
  }
  return staffRequest(`/patients/${encodeURIComponent(mrn)}/vitals`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function advanceTriageVisit(visitId, payload = {}) {
  if (STAFF_MOCK_MODE) {
    const queue = staffMockData.opdQueue.find((item) => item.token === visitId)
    if (queue) {
      queue.status = 'CONSULTATION'
      queue.department = 'CONSULTATION'
      queue.esi = payload.esi
    }
    return Promise.resolve({ id: visitId, ...payload, status: 'CONSULTATION' })
  }
  return staffRequest(`/clinical/visits/${encodeURIComponent(visitId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function recordMarAdministration(payload = {}) {
  if (STAFF_MOCK_MODE) {
    staffMockData.marAdministration = [
      ...(staffMockData.marAdministration || []),
      { id: `MAR-${Date.now()}`, ...payload, recordedAt: new Date().toISOString(), status: 'Administered' },
    ]
    return Promise.resolve({ ok: true, status: 'Administered' })
  }
  return staffRequest('/clinical/mar/administer', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
