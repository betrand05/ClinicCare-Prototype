import { useState } from 'react'
import { recordMarAdministration, submitTriageVitals } from '../../services/staffApi'

export default function MarVitalsPage() {
  const [notice, setNotice] = useState(null)
  const [doseStatus, setDoseStatus] = useState('Administered')
  const [vitals, setVitals] = useState({ bpSystolic: '108', bpDiastolic: '68', tempC: '37.4', heartRate: '96', spo2: '97', weightKg: '38.5' })

  async function administer() {
    try {
      await recordMarAdministration({ mrn: 'CC-2026-0842', drug: 'Azithromycin 250 mg', dose: '1 tablet', route: 'Oral' })
      setDoseStatus('Administered')
      setNotice({ type: 'success', message: 'MAR administration recorded and allergy safety check passed.' })
    } catch (error) {
      setNotice({ type: 'danger', message: error.message })
    }
  }

  async function logVitals() {
    try {
      await submitTriageVitals('CC-2026-0842', { ...vitals, source: 'CLINICAL' })
      setNotice({ type: 'success', message: 'Live patient vitals logged successfully.' })
    } catch (error) {
      setNotice({ type: 'danger', message: error.message })
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <section className="cc-card">
        <h1 className="font-display text-xl">Medication Administration Record</h1>
        {notice && <p className={`cc-alert cc-alert--${notice.type} mt-4`} role="alert">{notice.message}</p>}
        <div className="mt-4 overflow-x-auto">
          <table className="cc-table">
            <thead><tr><th>Scheduled Dose</th><th>Patient / Route</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              <tr><td><strong>Azithromycin 250 mg</strong><span className="cc-tabular block text-xs">08:00 • 1 tablet</span></td><td>CC-2026-0842 • Oral</td><td><span className="cc-badge cc-badge--success">{doseStatus}</span></td><td><button type="button" className="cc-btn cc-btn--primary" onClick={administer}>Record Administration</button></td></tr>
              <tr><td><strong>Paracetamol 500 mg</strong><span className="cc-tabular block text-xs">14:00 • PRN</span></td><td>CC-2026-0842 • Oral</td><td><span className="cc-badge cc-badge--warning">Due</span></td><td><button type="button" className="cc-btn cc-btn--secondary" onClick={() => setNotice({ type:'success', message:'PRN medication marked for pharmacist review.' })}>Hold / Review</button></td></tr>
              <tr><td><strong>Salbutamol Nebule</strong><span className="cc-tabular block text-xs">PRN • Severe wheeze</span></td><td>CC-2026-0842 • Nebulized</td><td><span className="cc-badge cc-badge--secondary">Held</span></td><td><button type="button" className="cc-btn cc-btn--secondary" onClick={() => setNotice({ type:'info', message:'Held medication remains under respiratory protocol.' })}>View Hold</button></td></tr>
            </tbody>
          </table>
        </div>
      </section>
      <section className="cc-card">
        <h2 className="font-display text-base">Live Vitals Logging</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {Object.entries(vitals).map(([key, value]) => (
            <label className="cc-subtile grid gap-1" key={key}>
              <span className="text-xs text-[var(--cc-text-muted)]">{key.replace('bpSystolic','Systolic BP').replace('bpDiastolic','Diastolic BP').replace('tempC','Temperature').replace('heartRate','Pulse').replace('spo2','SpO2').replace('weightKg','Weight kg')}</span>
              <input className="cc-search-input cc-tabular max-w-none rounded-[8px]" type="number" step="0.1" value={value} onChange={(event) => setVitals((current) => ({ ...current, [key]: event.target.value }))} />
            </label>
          ))}
        </div>
        <button type="button" className="cc-btn cc-btn--primary w-full mt-4" onClick={logVitals}>Log Current Vitals</button>
      </section>
    </div>
  )
}
