const { auth, db } = require('../config/firebase')

const staffRoles = new Set([
  'RECEPTION',
  'TRIAGE',
  'DOCTOR',
  'LAB',
  'RADIOLOGY',
  'PHARMACY',
  'CASHIER',
  'ADMIN',
  'NURSE',
  'WARD_RN',
  'CLINICAL_DIRECTOR',
  'ROSTER_MANAGER',
])

async function verifyToken(req, res, next) {
  const match = /^Bearer (.+)$/i.exec(req.headers.authorization || '')
  if (!match) {
    return res.status(401).json({ error: 'Authorization Bearer token required' })
  }

  try {
    const decoded = await auth.verifyIdToken(match[1])
    const accountType =
      decoded.accountType ||
      (decoded.role ? 'STAFF' : 'PATIENT')
    req.user = {
      uid: decoded.uid,
      email: decoded.email || null,
      accountType,
      role: decoded.role || null,
      mrn: decoded.mrn || null,
      claims: decoded,
    }
    return next()
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired Firebase ID token' })
  }
}

function requireStaff(req, res, next) {
  if (
    req.user?.accountType !== 'STAFF' ||
    !req.user.role ||
    !staffRoles.has(req.user.role)
  ) {
    return res.status(403).json({ error: 'Staff access required' })
  }
  return next()
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || req.user.accountType !== 'STAFF') {
      return res.status(403).json({ error: 'Staff access required' })
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: `Required role: ${roles.join(' or ')}` })
    }
    return next()
  }
}

module.exports = {
  verifyToken,
  requireStaff,
  requireRole,
  staffRoles,
}
