import { useEffect, useMemo, useState } from 'react'
import { advanceTriageVisit, getStaffDashboardData, submitTriageVitals } from '../../services/staffApi'

export default function TriageAcuityPage() {
  const [queue, setQueue] = useState([])
  const [selected, setSelected] = useState(null)
  const [esi, setEsi] = useState('2')
  const [vitals, setVitals] = useState({ bpSystolic: '108', bpDiastolic: '68', tempC: '39.6', heartRate: '112', spo2: '91', weightKg: '38.5' })
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    getStaffDashboardData().then((dashboard) => {
      const triage = (dashboard.opdQueue || []).map((item, index) => ({ ...item, esi: item.esi || (index === 0 ? 1 : index === 1 ? 3 : 5) })).sort((a, b) => a.esi - b.esi)
      setQueue(triage)
      setSelected(triage[0] || null)
    })
  }, [])

  const sortedQueue = useMemo(() => [...queue].sort((a, b) => Number(a.esi) - Number(b.esi)), [queue])
  const abnormal = Number(vitals.tempC) >= 38 || Number(vitals.heartRate) > 100 || Number(vitals.spo2) <= 93 || Number(vitals.bpSystolic) >= 140

  async function advance() {
    if (!selected) return
    try {
      await submitTriageVitals(selected.mrn, { ...vitals, source: 'CLINICAL' })
      await advanceTriageVisit(selected.token, { esi: Number(esi), status: 'CONSULTATION' })
      setQueue((current) => current.filter((item) => item.token !== selected.token))
      setSelected(null)
      setNotice({ type: 'success', message: `ESI ${esi} assigned. Visit advanced to CONSULTATION.` })
    } catch (error) {
      setNotice({ type: 'danger', message: error.message })
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <section className="cc-card">
        <h1 className="font-display text-xl">Triage Acuity Queue</h1>
        {notice && <p className={`cc-alert cc-alert--${notice.type} mt-4`} role="alert">{notice.message}</p>}
        <div className="mt-4 grid gap-2">
          {sortedQueue.map((item) => (
            <button type="button" key={item.token} onClick={() => setSelected(item)} className={`cc-subtile text-left ${selected?.token === item.token ? 'ring-2 ring-cc-primary/20 border-cc-primary' : ''}`}>
              <div className="flex items-center justify-between gap-3">
                <div><strong>{item.name}</strong><p className="cc-tabular mt-1 text-xs text-[var(--cc-text-muted)]">{item.mrn} • {item.token}</p></div>
                <span className={`cc-badge ${item.esi <= 2 ? 'cc-badge--danger' : item.esi === 3 ? 'cc-badge--warning' : 'cc-badge--secondary'}`}>ESI {item.esi}</span>
              </div>
            </button>
          ))}
        </div>
      </section>
      <section className="cc-card">
        <div className="flex items-center justify-between gap-3"><h2 className="font-display text-base">Vitals &amp; Acuity</h2>{abnormal && <span className="cc-badge cc-badge--danger">ABNORMAL</span>}</div>
        {selected && <p className="mt-2 text-sm text-[var(--cc-text-secondary)]">Assessing <strong>{selected.name}</strong> • {selected.mrn}</p>}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {Object.entries(vitals).map(([key, value]) => (
            <label className={`cc-vital-tile grid gap-1 ${(['tempC','heartRate','spo2','bpSystolic'].includes(key) && abnormal) ? 'is-abnormal' : ''}`} key={key}>
              <span className="text-xs text-[var(--cc-text-muted)]">{key.replace('bpSystolic','BP Systolic').replace('bpDiastolic','BP Diastolic').replace('tempC','Temperature').replace('heartRate','Heart Rate').replace('spo2','SpO2').replace('weightKg','Weight kg')}</span>
              <input className="cc-search-input cc-tabular max-w-none rounded-[8px]" type="number" step="0.1" value={value} onChange={(event) => setVitals((current) => ({ ...current, [key]: event.target.value }))} />
            </label>
          ))}
        </div>
        <label className="mt-4 grid gap-1 text-sm font-semibold">ESI Acuity
          <select className="cc-search-input max-w-none rounded-[8px]" value={esi} onChange={(event) => setEsi(event.target.value)}>
            {[1,2,3,4,5].map((level) => <option value={level} key={level}>ESI {level} — {level === 1 ? 'Immediate' : level === 2 ? 'Emergent' : level === 3 ? 'Urgent' : level === 4 ? 'Less urgent' : 'Non-urgent'}</option>)}
          </select>
        </label>
        <button type="button" className="cc-btn cc-btn--primary w-full mt-4" onClick={advance} disabled={!selected}>Assign ESI &amp; Advance to Consultation</button>
      </section>
    </div>
  )
}
