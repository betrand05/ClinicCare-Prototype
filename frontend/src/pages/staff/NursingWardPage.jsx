import { useState } from 'react'
import TriageAcuityPage from './TriageAcuityPage'
import MarVitalsPage from './MarVitalsPage'
import AdmissionWardPage from './AdmissionWardPage'
import BedsideTabletPage from './BedsideTabletPage'

export default function NursingWardPage() {
  const [tab, setTab] = useState('Triage')

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {['Triage', 'MAR & Vitals', 'Ward & Bed', 'Bedside'].map((item) => (
          <button
            type="button"
            key={item}
            className={`cc-btn ${tab === item ? 'cc-btn--primary' : 'cc-btn--secondary'}`}
            onClick={() => setTab(item)}
          >
            {item}
          </button>
        ))}
      </div>
      {tab === 'Triage' && <TriageAcuityPage />}
      {tab === 'MAR & Vitals' && <MarVitalsPage />}
      {tab === 'Ward & Bed' && <AdmissionWardPage />}
      {tab === 'Bedside' && <BedsideTabletPage />}
    </div>
  )
}
