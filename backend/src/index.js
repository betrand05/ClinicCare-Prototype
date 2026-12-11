require('dotenv').config()
const express = require('express')
const cors = require('cors')
const morgan = require('morgan')
const verifyFirebaseToken = require('./middleware/verifyFirebaseToken')
const { auth, db } = require('./config/firebase')

const app = express()
const port = Number(process.env.PORT) || 5000
const configuredOrigin = process.env.FRONTEND_ORIGIN
const allowedOrigins = new Set([
  'http://localhost:5173',
  ...(configuredOrigin ? [configuredOrigin] : []),
])

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true)
    return callback(new Error(`Origin ${origin} is not allowed by CORS`))
  },
  credentials: true,
}))
app.use(morgan('dev'))
app.use(express.json())

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Clinic Care API',
    timestamp: new Date().toISOString(),
  })
})

function requirePatient(req, res) {
  const accountType = req.user.accountType || req.user.claims?.accountType
  const role = req.user.role || req.user.claims?.role
  if ((accountType && accountType !== 'PATIENT') || (role && role !== 'PATIENT')) {
    res.status(403).json({
      error: 'Access restricted to registered patients. Please use your Patient Digital Hospital Book account.',
    })
    return false
  }
  return true
}

function generateMrn(uid) {
  const year = new Date().getFullYear()
  const serial = [...uid].reduce((sum, char) => (sum + char.charCodeAt(0)) % 100000, 0)
  return `CC-${year}-${String(serial).padStart(5, '0')}`
}

app.post('/api/auth/register-patient', verifyFirebaseToken, async (req, res) => {
  if (!requirePatient(req, res)) return
  const userRecord = await auth.getUser(req.user.uid).catch(() => null)
  const existingClaims = userRecord?.customClaims || {}
  await auth.setCustomUserClaims(req.user.uid, {
    ...existingClaims,
    accountType: 'PATIENT',
  })

  const existingProfile = await db.collection('patients').doc(req.user.uid).get()
  const mrn = existingProfile.exists
    ? existingProfile.data().mrn || generateMrn(req.user.uid)
    : generateMrn(req.user.uid)
  const profile = {
    uid: req.user.uid,
    mrn,
    accountType: 'PATIENT',
    fullName: req.body.fullName,
    email: req.user.email || null,
    dateOfBirth: req.body.dateOfBirth || null,
    biologicalSex: req.body.biologicalSex || null,
    bloodGroup: req.body.bloodGroup || null,
    allergies: req.body.allergies || '',
    phoneNumber: req.body.phoneNumber || null,
    emergencyContact: req.body.emergencyContact || null,
    verified: false,
    createdAt: new Date().toISOString(),
  }
  await db.collection('patients').doc(req.user.uid).set(profile, { merge: true })
  return res.status(201).json(profile)
})

app.get('/api/auth/me', verifyFirebaseToken, async (req, res) => {
  if (!requirePatient(req, res)) return
  const snapshot = await db.collection('patients').doc(req.user.uid).get()
  if (!snapshot.exists) {
    return res.status(404).json({ error: 'Patient profile not found' })
  }
  return res.json(snapshot.data())
})

async function getOwnedPatient(req, res) {
  const snapshot = await db.collection('patients').doc(req.user.uid).get()
  if (!snapshot.exists) {
    res.status(404).json({ error: 'Patient profile not found' })
    return null
  }
  const profile = snapshot.data()
  if (profile.mrn !== req.params.mrn) {
    res.status(403).json({ error: 'You can only access your own hospital book.' })
    return null
  }
  return profile
}

app.get('/api/patients/:mrn', verifyFirebaseToken, async (req, res) => {
  if (!requirePatient(req, res)) return
  const profile = await getOwnedPatient(req, res)
  if (!profile) return

  const patientRef = db.collection('patients').doc(req.user.uid)
  const [visitsSnap, prescriptionsSnap, invoicesSnap] = await Promise.all([
    patientRef.collection('visits').get(),
    patientRef.collection('prescriptions').get(),
    patientRef.collection('invoices').get(),
  ])
  const [vitalsSnap, labOrdersSnap] = await Promise.all([
    patientRef.collection('vitals').orderBy('recordedAt', 'desc').limit(30).get(),
    patientRef.collection('labOrders').get(),
  ])

  const care = {
    visits: [
      ...(profile.visits || []),
      ...visitsSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() })),
    ],
    prescriptions: [
      ...(profile.prescriptions || []),
      ...prescriptionsSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() })),
    ],
    invoices: [
      ...(profile.invoices || []),
      ...invoicesSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() })),
    ],
  }
  const vitals = [
    ...(profile.vitals || []),
    ...vitalsSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() })),
  ]
  const labOrders = [
    ...(profile.labOrders || []),
    ...labOrdersSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() })),
  ]
  return res.json({ ...profile, care, vitals, labOrders })
})

app.patch('/api/patients/:mrn/portal-contact', verifyFirebaseToken, async (req, res) => {
  if (!requirePatient(req, res)) return
  const profile = await getOwnedPatient(req, res)
  if (!profile) return

  const updates = {
    phoneNumber: req.body.phoneNumber,
    address: req.body.address,
    emergencyContact: req.body.emergencyContact,
    email: req.body.email || profile.email,
    updatedAt: new Date().toISOString(),
  }
  await db.collection('patients').doc(req.user.uid).set(updates, { merge: true })
  return res.json({ ...profile, ...updates })
})

app.post('/api/patients/:mrn/vitals', verifyFirebaseToken, async (req, res) => {
  if (!requirePatient(req, res)) return
  const profile = await getOwnedPatient(req, res)
  if (!profile) return

  const vital = {
    ...req.body,
    source: 'PATIENT_PORTAL',
    recordedByUid: req.user.uid,
    recordedAt: new Date().toISOString(),
  }
  await db.collection('patients').doc(req.user.uid).collection('vitals').add(vital)
  return res.status(201).json(vital)
})

app.use((error, req, res, next) => {
  if (error.message?.includes('not allowed by CORS')) {
    return res.status(403).json({ error: error.message })
  }
  console.error(error)
  return res.status(500).json({ error: 'Internal server error' })
})

app.listen(port, () => {
  console.log(`Clinic Care API listening on http://localhost:${port}`)
  console.log(`CORS allowed origins: ${[...allowedOrigins].join(', ')}`)
})
