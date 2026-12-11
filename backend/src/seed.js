require('dotenv').config()
const { auth, db, FieldValue } = require('./config/firebase')

const password = process.env.SEED_DEMO_PASSWORD || 'ClinicCare2026!'
const now = () => FieldValue.serverTimestamp()

async function ensureStaff(email, role, name, wardId = null) {
  let user
  try {
    user = await auth.getUserByEmail(email)
  } catch (error) {
    if (error.code !== 'auth/user-not-found') throw error
    user = await auth.createUser({
      email,
      password,
      displayName: name,
      emailVerified: true,
    })
  }

  await auth.updateUser(user.uid, {
    password,
    displayName: name,
    emailVerified: true,
  }).catch(() => undefined)
  await auth.setCustomUserClaims(user.uid, {
    accountType: 'STAFF',
    role,
  })
  await db.collection('staff').doc(user.uid).set({
    uid: user.uid,
    accountType: 'STAFF',
    role,
    name,
    email,
    wardId,
    active: true,
    updatedAt: now(),
  }, { merge: true })
  console.log(`staff:${role}:${email}`)
}

async function mergeDoc(collection, id, data) {
  await db.collection(collection).doc(id).set({
    ...data,
    updatedAt: now(),
  }, { merge: true })
  console.log(`${collection}:${id}`)
}

async function seed() {
  console.log(`Seeding Clinic Care project: ${process.env.FIREBASE_PROJECT_ID || 'clinic-care-hms-61ef5'}`)

  await ensureStaff('doctor@cliniccare.local', 'DOCTOR', 'Dr. Emmanuel Fon')
  await ensureStaff('nurse@cliniccare.local', 'NURSE', 'Claire Moreau', 'W-PED4')
  await ensureStaff('triage@cliniccare.local', 'TRIAGE', 'Grace Tanyi', 'W-PED4')
  await ensureStaff('reception@cliniccare.local', 'RECEPTION', 'Beatrice Nji')
  await ensureStaff('lab@cliniccare.local', 'LAB', 'Lucie Talla')
  await ensureStaff('radiology@cliniccare.local', 'RADIOLOGY', 'Daniel Muna')
  await ensureStaff('pharmacy@cliniccare.local', 'PHARMACY', 'Doctor 5, Head Pharmacist')
  await ensureStaff('cashier@cliniccare.local', 'CASHIER', 'Jean-Marc Fotsing')
  await ensureStaff('admin@cliniccare.local', 'ADMIN', 'Nadine Mballa')
  await ensureStaff('director@cliniccare.local', 'CLINICAL_DIRECTOR', 'Doctor 1, Clinical Director')

  await mergeDoc('patients', 'CC-2026-0842', {
    uid: 'seed-amina-0842',
    mrn: 'CC-2026-0842',
    fullName: 'Amina Ndongo',
    name: 'Amina Ndongo',
    age: 12,
    dob: '2014-05-14',
    dateOfBirth: '2014-05-14',
    gender: 'Female',
    biologicalSex: 'Female',
    bloodGroup: 'O Positive',
    allergies: 'Penicillin',
    visitCode: 'SP-8429',
    admissionStatus: 'Admitted',
    status: 'Admitted',
    wardName: 'Pediatric Ward',
    ward: 'Pediatric Ward',
    roomBed: 'Room 204 • Bed B',
    wingFloor: '2nd Floor, East Wing',
    attendingDoctor: 'Dr. Emmanuel Fon',
    wardNurse: 'Nurse Claire Moreau',
    insurancePlan: 'CNPS / Activa Gold',
    coveragePct: 80,
    phone: '+237 6 77 42 19 08',
    phoneNumber: '+237 6 77 42 19 08',
    address: 'Bastos, Rue 1.792, Yaoundé',
    emergencyContact: 'Clarisse Ndongo (Mother) • +237 6 99 10 44 21',
    visitingHoursStatus: 'Open Now • Closes 6:00 PM',
    directions: 'Take Main Elevators to Level 2, turn left at the Pediatric Reception desk.',
    diagnosisSummary: 'Acute Bronchitis',
    wardLocked: true,
    accountType: 'PATIENT',
    verified: true,
  })

  const aminaRef = db.collection('patients').doc('CC-2026-0842')
  await aminaRef.collection('visits').doc('visit-0842-active').set({
    mrn: 'CC-2026-0842',
    queueNumber: 'OPD-019',
    department: 'CONSULTATION',
    status: 'IN_PROGRESS',
    chiefComplaint: 'Persistent fever & reactive airway wheezing',
    attendingClinician: 'Dr. Emmanuel Fon',
    wardLocked: true,
    updatedAt: now(),
  }, { merge: true })
  await aminaRef.collection('vitals').doc('vital-clinical-0842').set({
    source: 'CLINICAL',
    verificationStatus: 'Verified by Clinician',
    bpSystolic: 108,
    bpDiastolic: 68,
    tempC: 39.6,
    heartRate: 112,
    spo2: 91,
    recordedAt: now(),
  }, { merge: true })
  await aminaRef.collection('vitals').doc('vital-guardian-0842').set({
    source: 'PATIENT_PORTAL',
    verificationStatus: 'Self-Reported',
    bpSystolic: 106,
    bpDiastolic: 66,
    tempC: 39.2,
    heartRate: 108,
    spo2: 93,
    recordedAt: now(),
  }, { merge: true })
  await aminaRef.collection('labOrders').doc('LAB-9041').set({
    accessionNo: 'LAB-9041',
    modality: 'LABORATORY',
    testName: 'CBC + CRP',
    status: 'RESULTED',
    resultValue: 'CRP: 48.5 mg/L (HIGH), WBC: 16.2 x10^3/µL (HIGH)',
    isAbnormal: true,
  }, { merge: true })
  await aminaRef.collection('labOrders').doc('RAD-3310').set({
    accessionNo: 'RAD-3310',
    modality: 'RADIOLOGY',
    testName: 'Chest X-Ray',
    status: 'PENDING',
    resultValue: 'Awaiting result',
    isAbnormal: false,
  }, { merge: true })

  await mergeDoc('patients', 'CC-2026-0815', {
    uid: 'seed-joseph-0815',
    mrn: 'CC-2026-0815',
    fullName: 'Joseph Etonde',
    name: 'Joseph Etonde',
    age: 38,
    dob: '1988-02-20',
    gender: 'Male',
    biologicalSex: 'Male',
    bloodGroup: 'A Positive',
    allergies: 'None',
    admissionStatus: 'Admitted',
    status: 'Admitted',
    wardName: 'General Medicine',
    roomBed: 'Room 118 • Bed A',
    accountType: 'PATIENT',
    verified: true,
  })

  await mergeDoc('patients', 'CC-2026-0831', {
    uid: 'seed-linda-0831',
    mrn: 'CC-2026-0831',
    fullName: 'Linda Fomum',
    name: 'Linda Fomum',
    age: 30,
    dob: '1996-09-08',
    gender: 'Female',
    biologicalSex: 'Female',
    bloodGroup: 'B Positive',
    allergies: 'Sulfonamides',
    admissionStatus: 'Outpatient',
    status: 'In OPD',
    wardName: 'Outpatient',
    roomBed: 'Outpatient',
    accountType: 'PATIENT',
    verified: true,
  })

  await mergeDoc('patients', 'CC-2026-0845', {
    uid: 'seed-pierre-0845',
    mrn: 'CC-2026-0845',
    fullName: 'Pierre Manga',
    name: 'Pierre Manga',
    age: 50,
    dob: '1975-12-03',
    gender: 'Male',
    biologicalSex: 'Male',
    bloodGroup: 'AB Positive',
    allergies: 'None',
    admissionStatus: 'Admitted',
    status: 'Admitted',
    wardName: 'Cardiology',
    roomBed: 'Room 302 • Bed C',
    accountType: 'PATIENT',
    verified: true,
  })

  await mergeDoc('visits', 'visit-0842-active', {
    mrn: 'CC-2026-0842',
    patientName: 'Amina Ndongo',
    queueNumber: 'OPD-019',
    queueToken: 'OPD-019',
    department: 'CONSULTATION',
    visitStatus: 'IN_PROGRESS',
    status: 'IN_PROGRESS',
    chiefComplaint: 'Persistent fever & reactive airway wheezing',
    attendingDoctor: 'Dr. Emmanuel Fon',
    attendingClinician: 'Dr. Emmanuel Fon',
    wardName: 'Pediatric Ward',
    wardLocked: true,
    esiAcuity: 1,
  })

  await mergeDoc('vitals', 'vital-clinical-0842', {
    mrn: 'CC-2026-0842',
    patientName: 'Amina Ndongo',
    bpSystolic: 108,
    bpDiastolic: 68,
    tempC: 39.6,
    heartRate: 112,
    spo2: 91,
    weightKg: 31,
    source: 'CLINICAL',
    verificationStatus: 'Verified by Clinician',
    verified: true,
    recordedBy: 'Triage RN',
    isAbnormal: true,
  })

  await mergeDoc('vitals', 'vital-guardian-0842', {
    mrn: 'CC-2026-0842',
    patientName: 'Amina Ndongo',
    bpSystolic: 106,
    bpDiastolic: 66,
    tempC: 39.2,
    heartRate: 108,
    spo2: 93,
    weightKg: 31,
    source: 'PATIENT_PORTAL',
    verificationStatus: 'Self-Reported',
    verified: false,
    recordedBy: 'Guardian',
    isAbnormal: true,
  })

  await mergeDoc('labOrders', 'LAB-9041', {
    accessionNo: 'LAB-9041',
    mrn: 'CC-2026-0842',
    patientName: 'Amina Ndongo',
    modality: 'LABORATORY',
    testName: 'CBC + CRP',
    status: 'RESULTED',
    resultValue: 'CRP: 48.5 mg/L (HIGH), WBC: 16.2 x10^3/µL (HIGH)',
    crpMgL: 48.5,
    wbcX10e3: 16.2,
    hemoglobin: 12.4,
    isAbnormal: true,
  })

  await mergeDoc('labOrders', 'RAD-3310', {
    accessionNo: 'RAD-3310',
    mrn: 'CC-2026-0842',
    patientName: 'Amina Ndongo',
    modality: 'RADIOLOGY',
    testName: 'Chest X-Ray',
    status: 'PENDING',
    resultValue: 'Awaiting result',
    isAbnormal: false,
  })

  await mergeDoc('prescriptions', 'RX-2026-0842-A84', {
    rxNumber: 'RX-2026-0842',
    mrn: 'CC-2026-0842',
    drugName: 'Azithromycin 250 mg Tablets',
    dosage: '1 tab OD × 5 days',
    frequency: 'Once daily',
    quantity: 5,
    qty: 5,
    prescribingDoctor: 'Dr. Emmanuel Fon',
    status: 'PENDING',
  })

  await mergeDoc('prescriptions', 'RX-2026-0842-P500', {
    rxNumber: 'RX-2026-0841',
    mrn: 'CC-2026-0842',
    drugName: 'Paracetamol 500 mg Tablets',
    dosage: '1 tab Q8H PRN × 5 days',
    frequency: 'Every 8 hours as needed',
    quantity: 15,
    qty: 15,
    prescribingDoctor: 'Dr. Emmanuel Fon',
    status: 'DISPENSED',
  })

  await mergeDoc('pharmacyInventory', 'LOT-2026-A84', {
    batch: 'LOT-2026-A84',
    lotNumber: 'LOT-2026-A84',
    drugName: 'Azithromycin 250 mg Tablets',
    status: 'ACTIVE',
    unitsInStock: 420,
    expiryDate: '2027-09-15',
    locked: false,
    expired: false,
  })

  await mergeDoc('pharmacyInventory', 'LOT-2026-B12', {
    batch: 'LOT-2026-B12',
    lotNumber: 'LOT-2026-B12',
    drugName: 'Paracetamol 500 mg Tablets',
    status: 'EXPIRING_SOON',
    unitsInStock: 85,
    expiryDate: '2027-01-18',
    locked: false,
    expired: false,
  })

  await mergeDoc('pharmacyInventory', 'LOT-2025-X04', {
    batch: 'LOT-2025-X04',
    lotNumber: 'LOT-2025-X04',
    drugName: 'Amoxicillin 500 mg Tablets',
    status: 'EXPIRED',
    unitsInStock: 16,
    expiryDate: '2026-10-01',
    locked: true,
    expired: true,
    quarantined: true,
  })

  for (const batchId of ['LOT-2026-A84', 'LOT-2026-B12', 'LOT-2025-X04']) {
    const inventory = await db.collection('pharmacyInventory').doc(batchId).get()
    if (inventory.exists) {
      await db.collection('pharmacyBatches').doc(batchId).set({
        ...inventory.data(),
        unitsInStock: inventory.data().unitsInStock,
      }, { merge: true })
    }
  }

  await mergeDoc('invoices', 'INV-2026-0842', {
    invoiceNumber: 'INV-2026-0842',
    mrn: 'CC-2026-0842',
    patientName: 'Amina Ndongo',
    subtotalXaf: 600000,
    totalXaf: 600000,
    insuranceXaf: 480000,
    insuranceCoveragePercent: 80,
    patientCoPayXaf: 120000,
    coPayXaf: 120000,
    status: 'UNPAID',
    dischargeCleared: false,
    wardLocked: true,
  })

  await mergeDoc('invoices', 'INV-2026-0411', {
    invoiceNumber: 'INV-2026-0411',
    mrn: 'CC-2026-0815',
    patientName: 'Joseph Etonde',
    subtotalXaf: 25000,
    totalXaf: 25000,
    insuranceXaf: 20000,
    insuranceCoveragePercent: 80,
    patientCoPayXaf: 5000,
    coPayXaf: 5000,
    status: 'PAID',
    dischargeCleared: true,
    wardLocked: false,
  })

  const auditEntries = [
    ['AUD-1001', '403 WARD-LOCKED', 'Marc Kouassi', 'Male Ward RN', 'CC-2026-0842', 'W-M01', '10.24.18.92', 'Cross-ward patient access denied'],
    ['AUD-1002', 'EMERGENCY OVERRIDE', 'Dr. Emmanuel Fon', 'Consultant Physician', 'CC-2026-0842', 'W-PED4', '10.24.18.44', 'Break-glass emergency chart access approved'],
    ['AUD-1003', 'MAR ADMINISTERED', 'Claire Moreau', 'Pediatric RN', 'CC-2026-0842', 'W-PED4', '10.24.19.12', 'Azithromycin 250 mg administered'],
    ['AUD-1004', 'RX ISSUED', 'Dr. Emmanuel Fon', 'Consultant Physician', 'CC-2026-0842', 'W-PED4', '10.24.18.44', 'Routine prescription signed and issued'],
    ['AUD-1005', 'FLOAT ACCESS', 'Sophie Ndiaye', 'Float Pool RN', 'CC-2026-0842', 'W-PED4', '10.24.20.06', 'Temporary float-pool assignment approved'],
  ]
  for (const [id, action, staffName, role, mrn, wardId, ipAddress, description] of auditEntries) {
    await mergeDoc('auditLogs', id, {
      action,
      staffName,
      staffRole: role,
      actor: staffName,
      role,
      mrn,
      wardId,
      ipAddress,
      description,
      timestamp: '2026-12-11 10:18:42',
      immutable: true,
      signature: `LEDGER-SIG-${id.slice(-4)}`,
    })
  }

  await db.collection('counters').doc('patients').set({
    mrnCounter: 845,
    updatedAt: now(),
  }, { merge: true })

  console.log('Clinic Care seed complete. All demo collections are idempotently merged.')
}

seed().catch((error) => {
  console.error(`Seed failed: ${error.message}`)
  process.exitCode = 1
})
