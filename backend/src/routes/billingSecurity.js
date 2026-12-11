const express = require('express')
const { db, FieldValue } = require('../config/firebase')
const { verifyToken, requireStaff } = require('../middleware/auth')

const router = express.Router()

router.get('/invoices', verifyToken, requireStaff, async (req, res, next) => {
  try {
    const snapshot = await db.collection('invoices').get()
    return res.json(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })))
  } catch (error) {
    return next(error)
  }
})

router.post('/invoices/:id/pay', verifyToken, requireStaff, async (req, res, next) => {
  try {
    const allowedMethods = new Set(['CASH', 'MTN_MOMO', 'ORANGE_MONEY', 'INSURANCE_GUARANTEE'])
    const paymentMethod = String(req.body.paymentMethod || 'CASH').toUpperCase()
    if (!allowedMethods.has(paymentMethod)) {
      return res.status(400).json({ error: 'Invalid payment method' })
    }

    const invoiceRef = db.collection('invoices').doc(req.params.id)
    const paid = await db.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(invoiceRef)
      if (!snapshot.exists) {
        const error = new Error('Invoice not found')
        error.statusCode = 404
        throw error
      }
      const invoice = snapshot.data()
      transaction.update(invoiceRef, {
        status: 'PAID',
        patientCoPayXaf: 0,
        coPayXaf: 0,
        dischargeCleared: true,
        wardLocked: false,
        paymentMethod,
        paidAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      })
      const auditRef = db.collection('auditLogs').doc()
      transaction.set(auditRef, {
        action: 'INVOICE_SETTLED',
        invoiceId: req.params.id,
        mrn: invoice.mrn || null,
        paymentMethod,
        staffUid: req.user.uid,
        staffRole: req.user.role,
        createdAt: FieldValue.serverTimestamp(),
      })
      return { id: req.params.id, ...invoice, status: 'PAID', patientCoPayXaf: 0, coPayXaf: 0, dischargeCleared: true, wardLocked: false, paymentMethod }
    })
    return res.json(paid)
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ error: error.message })
    return next(error)
  }
})

router.post('/security/break-glass', verifyToken, requireStaff, async (req, res, next) => {
  try {
    const pin = String(req.body.pin || '')
    const justification = String(req.body.justification || '').trim()
    if (pin !== String(process.env.BREAK_GLASS_PIN || '9911')) {
      return res.status(403).json({ error: 'Invalid Break-Glass PIN' })
    }
    if (justification.length < 8) {
      return res.status(400).json({ error: 'Clinical justification must be at least 8 characters' })
    }
    const mrn = req.body.mrn
    let patientRef = null
    if (mrn) {
      const snapshot = await db.collection('patients').where('mrn', '==', mrn).limit(1).get()
      if (!snapshot.empty) patientRef = snapshot.docs[0].ref
    }
    await db.runTransaction(async (transaction) => {
      if (patientRef) {
        transaction.update(patientRef, {
          wardLocked: false,
          breakGlassUsedAt: FieldValue.serverTimestamp(),
        })
      }
      transaction.set(db.collection('auditLogs').doc(), {
        action: 'EMERGENCY OVERRIDE',
        mrn: mrn || null,
        wardId: req.body.wardId || null,
        justification,
        staffUid: req.user.uid,
        staffRole: req.user.role,
        createdAt: FieldValue.serverTimestamp(),
      })
    })
    return res.json({
      ok: true,
      mrn: mrn || null,
      wardLocked: false,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    })
  } catch (error) {
    return next(error)
  }
})

router.get('/security/audit-logs', verifyToken, requireStaff, async (req, res, next) => {
  try {
    const snapshot = await db.collection('auditLogs').orderBy('createdAt', 'desc').limit(500).get()
    return res.json(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })))
  } catch (error) {
    return next(error)
  }
})

module.exports = router
