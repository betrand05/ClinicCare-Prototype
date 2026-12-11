import { useEffect, useState } from 'react'
import { usePatientAuth } from '../../context/PatientAuthContext'
import { getPatientRecord, submitHomeVitals } from '../../services/patientApi'

function formatTimestamp(value) {
  if (!value) return 'Time unavailable'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return new Intl.DateTimeFormat('en-CM', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function isAbnormalVital(vital) {
  if (vital.isAbnormal === true) return true
  const systolic = Number(vital.bpSystolic ?? vital.systolic)
  const diastolic = Number(vital.bpDiastolic ?? vital.diastolic)
  const heartRate = Number(vital.heartRate)
  const spo2 = Number(vital.spo2)
  const temperature = Number(vital.tempC ?? vital.temperature)
  return (
    (systolic > 0 && (systolic < 90 || systolic >= 140)) ||
    (diastolic > 0 && (diastolic < 60 || diastolic >= 90)) ||
    (heartRate > 0 && (heartRate < 50 || heartRate > 100)) ||
    (spo2 > 0 && spo2 < 95) ||
    (temperature > 0 && (temperature < 35.5 || temperature >= 38))
  )
}

export default function PatientVitalsDocsTab() {
  const { profile } = usePatientAuth()
  const [vitals, setVitals] = useState([])
  const [labOrders, setLabOrders] = useState([])
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile?.mrn) return undefined

    let active = true
    async function loadRecord() {
      try {
        setLoading(true)
        const record = await getPatientRecord(profile.mrn)
        if (active) {
          setVitals(record.vitals || [])
          setLabOrders(record.labOrders || [])
        }
      } catch (error) {
        if (active) setFeedback({ type: 'danger', message: error.message })
      } finally {
        if (active) setLoading(false)
      }
    }

    loadRecord()
    const timer = window.setInterval(loadRecord, 15000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [profile?.mrn])

  async function submitVitals(event) {
    event.preventDefault()
    if (!profile?.mrn) return

    setSaving(true)
    setFeedback(null)
    const form = new FormData(event.currentTarget)
    const payload = {
      bpSystolic: Number(form.get('bpSystolic')),
      bpDiastolic: Number(form.get('bpDiastolic')),
      tempC: Number(form.get('tempC')),
      heartRate: Number(form.get('heartRate')),
      spo2: Number(form.get('spo2')),
      weightKg: Number(form.get('weightKg')),
      recordedAt: new Date().toISOString(),
      verificationStatus: 'Self-Reported',
    }

    try {
      await submitHomeVitals(profile.mrn, payload)
      setFeedback({
        type: 'success',
        message: 'Vitals submitted successfully and sent to the Doctor Console.',
      })
      event.currentTarget.reset()
    } catch (error) {
      setFeedback({
        type: 'danger',
        message: error.message || 'Could not submit home vitals.',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-lg mx-auto space-y-4">
      {feedback && (
        <p className={`cc-alert cc-alert--${feedback.type}`} role="alert">
          {feedback.message}
        </p>
      )}

      <section className="cc-card--aqua">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-base">Log Home Health Vitals</h2>
          {loading && <span className="cc-badge cc-badge--secondary">Syncing</span>}
        </div>
        <p className="mt-3 text-sm text-[var(--cc-text-secondary)]">
          Home vitals sync directly to the Doctor Console as <strong>Self-Reported</strong>
          until verified by a triage nurse.
        </p>

        <form className="mt-4 grid grid-cols-2 gap-3" onSubmit={submitVitals}>
          <label className="grid gap-1 text-xs font-semibold">
            Systolic BP
            <input className="cc-search-input cc-tabular max-w-none rounded-[8px]" name="bpSystolic" type="number" inputMode="numeric" min="40" max="300" placeholder="118" required />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            Diastolic BP
            <input className="cc-search-input cc-tabular max-w-none rounded-[8px]" name="bpDiastolic" type="number" inputMode="numeric" min="30" max="200" placeholder="76" required />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            Temperature °C
            <input className="cc-search-input cc-tabular max-w-none rounded-[8px]" name="tempC" type="number" inputMode="decimal" min="30" max="45" step="0.1" placeholder="37.2" required />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            Heart Rate
            <input className="cc-search-input cc-tabular max-w-none rounded-[8px]" name="heartRate" type="number" inputMode="numeric" min="20" max="220" placeholder="72" required />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            SpO₂ %
            <input className="cc-search-input cc-tabular max-w-none rounded-[8px]" name="spo2" type="number" inputMode="numeric" min="50" max="100" placeholder="98" required />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            Weight kg
            <input className="cc-search-input cc-tabular max-w-none rounded-[8px]" name="weightKg" type="number" inputMode="decimal" min="1" max="500" step="0.1" placeholder="68" required />
          </label>

          <button type="submit" className="cc-btn cc-btn--primary col-span-2 w-full" disabled={saving}>
            {saving ? 'Submitting...' : 'Submit Home Vitals'}
          </button>
        </form>
      </section>

      <section className="cc-card">
        <h2 className="font-display text-base">Recent Vitals History</h2>
        {vitals.length ? (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {vitals.map((vital, index) => {
              const abnormal = isAbnormalVital(vital)
              const verified =
                vital.verificationStatus === 'Verified by Clinician' ||
                vital.verified === true
              return (
                <article
                  className={`cc-vital-tile ${abnormal ? 'is-abnormal' : ''}`}
                  key={vital.id || `${vital.recordedAt || vital.timestamp}-${index}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs text-[var(--cc-text-muted)]">Vital record</p>
                    <span className={`cc-badge ${verified ? 'cc-badge--success' : 'cc-badge--secondary'}`}>
                      {verified ? 'Verified by Clinician' : 'Self-Reported'}
                    </span>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                    <div><dt className="text-xs text-[var(--cc-text-muted)]">BP</dt><dd className="cc-tabular mt-1 font-bold">{vital.bpSystolic ?? vital.systolic ?? '—'}/{vital.bpDiastolic ?? vital.diastolic ?? '—'} mmHg</dd></div>
                    <div><dt className="text-xs text-[var(--cc-text-muted)]">Heart rate</dt><dd className="cc-tabular mt-1 font-bold">{vital.heartRate ?? '—'} bpm</dd></div>
                    <div><dt className="text-xs text-[var(--cc-text-muted)]">Temperature</dt><dd className="cc-tabular mt-1 font-bold">{vital.tempC ?? vital.temperature ?? '—'} °C</dd></div>
                    <div><dt className="text-xs text-[var(--cc-text-muted)]">SpO₂</dt><dd className="cc-tabular mt-1 font-bold">{vital.spo2 ?? '—'}%</dd></div>
                  </dl>
                  <p className="cc-tabular mt-3 border-t border-[var(--cc-border-subtle)] pt-2 text-xs text-[var(--cc-text-muted)]">
                    {formatTimestamp(vital.recordedAt || vital.timestamp)}
                  </p>
                </article>
              )
            })}
          </div>
        ) : (
          <p className="cc-alert cc-alert--info mt-4">No recorded vitals are available yet.</p>
        )}
      </section>

      <section className="cc-card">
        <h2 className="font-display text-base">Lab &amp; Radiology Results</h2>
        {labOrders.length ? (
          <div className="mt-4 grid gap-3">
            {labOrders.map((order, index) => {
              const status = String(order.status || '').toUpperCase()
              const abnormal = order.isAbnormal === true
              const normalOrResulted =
                abnormal === false && (status === 'RESULTED' || status === 'COMPLETED' || status === 'NORMAL')

              return (
                <article
                  className="rounded-[10px] border border-[var(--cc-border-subtle)] p-3"
                  key={order.accessionNo || order.id || index}
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="cc-tabular text-sm font-bold text-cc-primary">
                      {order.accessionNo || 'No accession'}
                    </p>
                    {abnormal ? (
                      <span className="cc-badge cc-badge--danger">Abnormal</span>
                    ) : normalOrResulted ? (
                      <span className="cc-badge cc-badge--success">Normal / Resulted</span>
                    ) : (
                      <span className="cc-badge cc-badge--primary">{order.status || 'Pending'}</span>
                    )}
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                    <div><dt className="text-xs text-[var(--cc-text-muted)]">Modality</dt><dd className="mt-1 font-semibold">{order.modality || '—'}</dd></div>
                    <div><dt className="text-xs text-[var(--cc-text-muted)]">Test Name</dt><dd className="mt-1 font-semibold">{order.testName || '—'}</dd></div>
                    <div><dt className="text-xs text-[var(--cc-text-muted)]">Status</dt><dd className="mt-1 font-semibold">{order.status || '—'}</dd></div>
                    <div><dt className="text-xs text-[var(--cc-text-muted)]">Result Value</dt><dd className="cc-tabular mt-1 font-bold">{order.resultValue || 'Awaiting result'}</dd></div>
                  </dl>
                </article>
              )
            })}
          </div>
        ) : (
          <p className="cc-alert cc-alert--info mt-4">No lab or radiology orders are available yet.</p>
        )}
      </section>
    </div>
  )
}
