require('dotenv').config()
const express = require('express')
const cors = require('cors')
const morgan = require('morgan')
const { projectId } = require('./config/firebase')

const authRoutes = require('./routes/auth')
const patientRoutes = require('./routes/patients')
const clinicalRoutes = require('./routes/clinical')
const billingSecurityRoutes = require('./routes/billingSecurity')

const app = express()
const port = Number(process.env.PORT) || 5000
const frontendOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:5173'

app.use(cors({
  origin(origin, callback) {
    if (!origin || origin === frontendOrigin) return callback(null, true)
    return callback(new Error(`Origin ${origin} is not allowed by CORS`))
  },
  credentials: true,
}))
app.use(morgan('dev'))
app.use(express.json({ limit: '1mb' }))

app.get('/api/health', (req, res) => {
  return res.json({
    ok: true,
    service: 'clinic-care-api',
    projectId,
  })
})

app.use('/api/auth', authRoutes)
app.use('/api/patients', patientRoutes)
app.use('/api/clinical', clinicalRoutes)
app.use('/api/billing', billingSecurityRoutes)
app.use('/api', billingSecurityRoutes)

app.use((req, res) => {
  return res.status(404).json({ error: 'API route not found' })
})

app.use((error, req, res, next) => {
  if (error.message?.startsWith('Origin ') && error.message?.includes('not allowed')) {
    return res.status(403).json({ error: error.message })
  }
  console.error(error)
  return res.status(error.statusCode || 500).json({
    error: error.message || 'Internal server error',
  })
})

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Clinic Care API listening on http://localhost:${port}`)
  })
}

module.exports = app
