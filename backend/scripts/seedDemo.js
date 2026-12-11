require('dotenv').config()
const { auth, db } = require('../src/config/firebase')

async function seed() {
  const password = process.env.SEED_DEMO_PASSWORD || 'ClinicCare2026!'
  const users = [
    ['reception@cliniccare.local', 'RECEPTION'],
    ['triage@cliniccare.local', 'TRIAGE'],
    ['doctor@cliniccare.local', 'DOCTOR'],
    ['lab@cliniccare.local', 'LAB'],
    ['pharmacy@cliniccare.local', 'PHARMACY'],
    ['cashier@cliniccare.local', 'CASHIER'],
    ['admin@cliniccare.local', 'ADMIN'],
  ]

  for (const [email, role] of users) {
    let user
    try {
      user = await auth.getUserByEmail(email)
    } catch (error) {
      if (error.code !== 'auth/user-not-found') throw error
      user = await auth.createUser({ email, password, emailVerified: true })
    }
    await auth.setCustomUserClaims(user.uid, { role })
    await db.collection('users').doc(user.uid).set(
      { email, role, displayName: role, updatedAt: new Date().toISOString() },
      { merge: true },
    )
  }

  console.log('Seeded Clinic Care demo staff users.')
  console.log(`Shared password: ${password}`)
}

seed().catch((error) => {
  console.error('Firestore seed failed:', error.message)
  process.exitCode = 1
})
