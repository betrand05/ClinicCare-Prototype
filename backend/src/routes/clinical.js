const express = require('express')
const { db, FieldValue } = require('../config/firebase')
const { verifyToken, requireStaff } = require('../middleware/auth')

const router = express.Router()
router.use(verifyToken, requireStaff)

router.get('/queue', async (req, res, next) => {
  try {
    const snapshot = await db.collectionGroup('visits').orderBy('esiAcuity', 'asc').get()
    return res.json(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })))
  } catch (error) {
    return next(error)
  }
})

router.patch('/visits/:id', async (req, res, next) => {
  try {
    const snapshot = await db.collectionGroup('visits').where('__name__', '!=', '').get()
    const target = snapshot.docs.find((doc) => doc.id === req.params.id)
    if (!target) return res.status(404).json({ error: 'Visit not found' })
    await target.ref.set({
      ...req.body,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true })
    const updated = await target.ref.get()
    return res.json({ id: updated.id, ...updated.data() })
  } catch (error) {
    return next(error)
  }
})

router.get('/labs', async (req, res, next) => {
  try {
    const snapshot = await db.collection('labOrders').orderBy('createdAt', 'desc').get()
    return res.json(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })))
  } catch (error) {
    return next(error)
  }
})

router.post('/labs', async (req, res, next) => {
  try {
    const order = {
      ...req.body,
      status: req.body.status || 'PENDING',
      isAbnormal: false,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }
    const ref = await db.collection('labOrders').add(order)
    return res.status(201).json({ id: ref.id, ...order })
  } catch (error) {
    return next(error)
  }
})

router.patch('/labs/:id/result', async (req, res, next) => {
  try {
    const ref = db.collection('labOrders').doc(req.params.id)
    await ref.set({
      ...req.body,
      status: req.body.status || 'RESULTED',
      isAbnormal: Boolean(req.body.isAbnormal),
      verifiedByUid: req.user.uid,
      verifiedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true })
    if (req.body.isAbnormal && req.body.mrn) {
      await db.collection('auditLogs').add({
        action: 'LAB_ABNORMAL_ALERT',
        mrn: req.body.mrn,
        staffUid: req.user.uid,
        staffRole: req.user.role,
        labOrderId: req.params.id,
        createdAt: FieldValue.serverTimestamp(),
      })
    }
    const updated = await ref.get()
    return res.json({ id: updated.id, ...updated.data() })
  } catch (error) {
    return next(error)
  }
})

router.get('/pharmacy', async (req, res, next) => {
  try {
    const snapshot = await db.collection('pharmacyBatches').get()
    return res.json(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })))
  } catch (error) {
    return next(error)
  }
})

router.post('/pharmacy/dispense/:id', async (req, res, next) => {
  try {
    const batchRef = db.collection('pharmacyBatches').doc(req.params.id)
    const quantity = Number(req.body.quantity || 0)
    if (!Number.isFinite(quantity) || quantity <= 0) {
      return res.status(400).json({ error: 'Quantity must be greater than zero' })
    }

    const result = await db.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(batchRef)
      if (!snapshot.exists) {
        const error = new Error('Pharmacy batch not found')
        error.statusCode = 404
        throw error
      }
      const batch = snapshot.data()
      if (batch.status === 'EXPIRED' || batch.locked || batch.expired) {
        const error = new Error('Expired or quarantined batch is locked')
        error.statusCode = 409
        throw error
      }
      if (batch.unitsInStock < quantity) {
        const error = new Error('Insufficient stock in selected batch')
        error.statusCode = 409
        throw error
      }
      transaction.update(batchRef, {
        unitsInStock: FieldValue.increment(-quantity),
        updatedAt: FieldValue.serverTimestamp(),
      })
      const auditRef = db.collection('auditLogs').doc()
      transaction.set(auditRef, {
        action: 'PHARMACY_DISPENSE',
        batchId: req.params.id,
        mrn: req.body.mrn || null,
        quantity,
        staffUid: req.user.uid,
        staffRole: req.user.role,
        createdAt: FieldValue.serverTimestamp(),
      })
      return {
        id: req.params.id,
        ...batch,
        unitsInStock: batch.unitsInStock - quantity,
      }
    })
    return res.json(result)
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ error: error.message })
    return next(error)
  }
})

module.exports = router
