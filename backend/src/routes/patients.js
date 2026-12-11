const express = require('express')
const { db, FieldValue } = require('../config/firebase')
const { verifyToken, requireStaff } = require('../middleware/auth')

const router = express.Router()

async function findPatientByMrn(mrn) {
  const snapshot = await db.collection('patients').where('mrn', '==', mrn).limit(1).get()
  if (snapshot.empty) return null
  const doc = snapshot.docs[0]
  return { doc, data: doc.data() }
}

router.get('/', verifyToken, requireStaff, async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim().toLowerCase()
    const snapshot = await db.collection('patients').limit(100).get()
    const patients = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })).filter((patient) =>
      !search ||
      `${patient.mrn || ''} ${patient.fullName || ''} ${patient.name || ''}`
        .toLowerCase()
        .includes(search),
    )
    return res.json(patients)
  } catch (error) {
    return next(error)
  }
})

router.get('/:mrn', verifyToken, async (req, res, next) => {
  try {
    const result = await findPatientByMrn(req.params.mrn)
    if (!result) return res.status(404).json({ error: 'Patient not found' })
    if (req.user.accountType === 'PATIENT' && req.user.mrn !== req.params.mrn) {
      return res.status(403).json({ error: 'You can only access your own patient record' })
    }
    const patientRef = result.doc.ref
    const [visits, vitals, labOrders, prescriptions, invoices] = await Promise.all([
      patientRef.collection('visits').get(),
      patientRef.collection('vitals').orderBy('recordedAt', 'desc').get(),
      patientRef.collection('labOrders').get(),
      patientRef.collection('prescriptions').get(),
      patientRef.collection('invoices').get(),
    ])
    return res.json({
      ...result.data,
      visits: visits.docs.map((doc) => ({ id: doc.id, ...doc.data() })),
      vitals: vitals.docs.map((doc) => ({ id: doc.id, ...doc.data() })),
      labOrders: labOrders.docs.map((doc) => ({ id: doc.id, ...doc.data() })),
      prescriptions: prescriptions.docs.map((doc) => ({ id: doc.id, ...doc.data() })),
      invoices: invoices.docs.map((doc) => ({ id: doc.id, ...doc.data() })),
    })
  } catch (error) {
    return next(error)
  }
})

router.post('/', verifyToken, requireStaff, async (req, res, next) => {
  try {
    const counterRef = db.collection('counters').doc('patients')
    const mrn = await db.runTransaction(async (transaction) => {
      const counter = await transaction.get(counterRef)
      const value = Number(counter.data()?.mrnCounter || 841) + 1
      transaction.set(counterRef, { mrnCounter: value, updatedAt: FieldValue.serverTimestamp() }, { merge: true })
      return `CC-2026-${String(value).padStart(4, '0')}`
    })

    const uid = req.body.uid || mrn
    const profile = {
      mrn,
      fullName: req.body.fullName || '',
      dob: req.body.dob || null,
      gender: req.body.gender || null,
      phone: req.body.phone || null,
      allergies: req.body.allergies || '',
      chiefComplaint: req.body.chiefComplaint || '',
      accountType: 'PATIENT',
      status: 'In OPD',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }
    const patientRef = db.collection('patients').doc(uid)
    await patientRef.set(profile, { merge: true })
    await patientRef.collection('visits').add({
      mrn,
      department: 'TRIAGE',
      status: 'TRIAGE',
      esiAcuity: 5,
      chiefComplaint: req.body.chiefComplaint || '',
      attendingClinician: null,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    return res.status(201).json({ ...profile, uid })
  } catch (error) {
    return next(error)
  }
})

router.post('/:mrn/vitals', verifyToken, async (req, res, next) => {
  try {
    const source = req.body.source === 'CLINICAL' ? 'CLINICAL' : 'PATIENT_PORTAL'
    if (source === 'CLINICAL' && req.user.accountType !== 'STAFF') {
      return res.status(403).json({ error: 'Clinical vitals require a staff account' })
    }
    const result = await findPatientByMrn(req.params.mrn)
    if (!result) return res.status(404).json({ error: 'Patient not found' })
    if (req.user.accountType === 'PATIENT' && req.user.mrn !== req.params.mrn) {
      return res.status(403).json({ error: 'You can only update your own vitals' })
    }
    const vital = {
      ...req.body,
      source,
      verificationStatus: source === 'CLINICAL' ? 'Verified by Clinician' : 'Self-Reported',
      recordedByUid: req.user.uid,
      recordedAt: FieldValue.serverTimestamp(),
    }
    delete vital.source
    vital.source = source
    await result.doc.ref.collection('vitals').add(vital)
    return res.status(201).json({ mrn: req.params.mrn, ...vital })
  } catch (error) {
    return next(error)
  }
})

router.patch('/:mrn/portal-contact', verifyToken, async (req, res, next) => {
  try {
    const result = await findPatientByMrn(req.params.mrn)
    if (!result) return res.status(404).json({ error: 'Patient not found' })
    if (req.user.accountType === 'PATIENT' && req.user.mrn !== req.params.mrn) {
      return res.status(403).json({ error: 'You can only update your own contact details' })
    }
    const allowed = {}
    for (const key of ['phone', 'address', 'emergencyContact']) {
      if (req.body[key] !== undefined) allowed[key] = req.body[key]
    }
    allowed.updatedAt = FieldValue.serverTimestamp()
    await result.doc.ref.set(allowed, { merge: true })
    const updated = await result.doc.ref.get()
    return res.json(updated.data())
  } catch (error) {
    return next(error)
  }
})

module.exports = router
