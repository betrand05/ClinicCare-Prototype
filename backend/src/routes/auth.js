const express = require('express')
const { auth, db, FieldValue } = require('../config/firebase')
const { verifyToken, requireStaff } = require('../middleware/auth')

const router = express.Router()

async function generateMrn() {
  const counterRef = db.collection('counters').doc('patients')
  const next = await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(counterRef)
    const current = snapshot.exists ? Number(snapshot.data().mrnCounter || 0) : 841
    const value = current + 1
    transaction.set(counterRef, {
      mrnCounter: value,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true })
    return value
  })
  return `CC-2026-${String(next).padStart(4, '0')}`
}

router.post('/register-patient', verifyToken, async (req, res, next) => {
  try {
    const existing = await db.collection('patients').doc(req.user.uid).get()
    const mrn = existing.exists
      ? existing.data().mrn
      : req.body.mrn || await generateMrn()

    const profile = {
      uid: req.user.uid,
      mrn,
      accountType: 'PATIENT',
      fullName: req.body.fullName || '',
      dob: req.body.dateOfBirth || req.body.dob || null,
      dateOfBirth: req.body.dateOfBirth || req.body.dob || null,
      gender: req.body.biologicalSex || req.body.gender || null,
      biologicalSex: req.body.biologicalSex || req.body.gender || null,
      bloodGroup: req.body.bloodGroup || null,
      allergies: req.body.allergies || '',
      phone: req.body.phoneNumber || req.body.phone || null,
      phoneNumber: req.body.phoneNumber || req.body.phone || null,
      address: req.body.address || null,
      emergencyContact: req.body.emergencyContact || null,
      verified: false,
      createdAt: existing.exists
        ? existing.data().createdAt || FieldValue.serverTimestamp()
        : FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }

    await auth.setCustomUserClaims(req.user.uid, { accountType: 'PATIENT', mrn })
    await db.collection('patients').doc(req.user.uid).set(profile, { merge: true })
    await db.collection('patients').doc(req.user.uid).collection('profile').doc('current').set(profile, { merge: true })
    return res.status(201).json(profile)
  } catch (error) {
    return next(error)
  }
})

router.post('/register-staff', verifyToken, async (req, res, next) => {
  try {
    const role = String(req.body.role || '').toUpperCase()
    const allowed = new Set(['RECEPTION','TRIAGE','DOCTOR','LAB','RADIOLOGY','PHARMACY','CASHIER','ADMIN','NURSE','WARD_RN','CLINICAL_DIRECTOR','ROSTER_MANAGER'])
    if (!allowed.has(role)) {
      return res.status(400).json({ error: 'Invalid staff role' })
    }
    const profile = {
      uid: req.user.uid,
      accountType: 'STAFF',
      role,
      name: req.body.name || req.body.fullName || '',
      email: req.user.email || req.body.email || null,
      wardId: req.body.wardId || null,
      active: true,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }
    await auth.setCustomUserClaims(req.user.uid, { accountType: 'STAFF', role })
    await db.collection('staff').doc(req.user.uid).set(profile, { merge: true })
    return res.status(201).json(profile)
  } catch (error) {
    return next(error)
  }
})

router.get('/me', verifyToken, async (req, res, next) => {
  try {
    const staffSnapshot = await db.collection('staff').doc(req.user.uid).get()
    if (staffSnapshot.exists) {
      return res.json({
        uid: req.user.uid,
        accountType: 'STAFF',
        ...staffSnapshot.data(),
      })
    }

    if (req.user.accountType === 'STAFF' && req.user.role) {
      return res.json({
        uid: req.user.uid,
        email: req.user.email,
        accountType: 'STAFF',
        role: req.user.role,
        name: req.user.claims.name || req.user.claims.email || 'Clinic Staff',
        active: true,
      })
    }

    const snapshot = await db.collection('patients').doc(req.user.uid).get()
    if (!snapshot.exists) return res.status(404).json({ error: 'Patient profile not found' })
    return res.json({ uid: req.user.uid, ...snapshot.data() })
  } catch (error) {
    return next(error)
  }
})

router.get('/staff', verifyToken, requireStaff, async (req, res, next) => {
  try {
    const snapshot = await db.collection('staff').doc(req.user.uid).get()
    if (!snapshot.exists) return res.status(404).json({ error: 'Staff profile not found' })
    return res.json({ uid: req.user.uid, ...snapshot.data() })
  } catch (error) {
    return next(error)
  }
})

router.get('/staff/me', verifyToken, requireStaff, async (req, res, next) => {
  try {
    const snapshot = await db.collection('staff').doc(req.user.uid).get()
    if (snapshot.exists) {
      return res.json({ uid: req.user.uid, ...snapshot.data(), accountType: 'STAFF' })
    }
    if (req.user.role) {
      return res.json({
        uid: req.user.uid,
        email: req.user.email,
        accountType: 'STAFF',
        role: req.user.role,
        name: req.user.claims.name || req.user.claims.email || 'Clinic Staff',
      })
    }
    return res.status(404).json({ error: 'Staff profile not found' })
  } catch (error) {
    return next(error)
  }
})

module.exports = router
