import { useState } from 'react'
import LabRadiologyPage from './LabRadiologyPage'
import RadiologyQueuePage from './RadiologyQueuePage'

export default function DiagnosticsPage() {
  const [tab, setTab] = useState('Lab')

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {['Lab', 'Radiology'].map((item) => (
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
      {tab === 'Lab'
        ? <LabRadiologyPage onDepartmentSwitch={(department) => department === 'Radiology' && setTab('Radiology')} />
        : <RadiologyQueuePage />}
    </div>
  )
}
