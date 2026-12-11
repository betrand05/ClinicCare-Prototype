require('dotenv').config()
const fs = require('fs')
const path = require('path')
const {
  initializeApp,
  getApps,
  cert,
  applicationDefault,
  getApp,
} = require('firebase-admin/app')
const { getAuth } = require('firebase-admin/auth')
const {
  getFirestore,
  FieldValue,
  Timestamp,
} = require('firebase-admin/firestore')

const projectId =
  process.env.FIREBASE_PROJECT_ID || 'clinic-care-hms-61ef5'

if (!getApps().length) {
  const configured = process.env.GOOGLE_APPLICATION_CREDENTIALS
  let credential

  if (configured) {
    if (configured.trim().startsWith('{')) {
      credential = cert(JSON.parse(configured))
    } else {
      const credentialPath = path.resolve(process.cwd(), configured)
      if (fs.existsSync(credentialPath)) {
        credential = cert(require(credentialPath))
      }
    }
  }

  initializeApp({
    projectId,
    credential: credential || applicationDefault(),
  })
}

const adminApp = getApp()
const auth = getAuth(adminApp)
const db = getFirestore(adminApp)
db.settings({ ignoreUndefinedProperties: true })

const admin = {
  auth: () => auth,
  firestore: () => db,
  firestoreFieldValue: FieldValue,
}

module.exports = {
  admin,
  auth,
  db,
  FieldValue,
  Timestamp,
  projectId,
}
