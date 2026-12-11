import { useState } from 'react'
import ShiftRosterPage from './ShiftRosterPage'
import WardLockOverridePage from './WardLockOverridePage'
import AuditLogPage from './AuditLogPage'

export default function GovernanceRosterPage() {
  const [tab, setTab] = useState('Roster')

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {['Roster', 'Ward-Lock Override', 'Audit Log'].map((item) => (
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
      {tab === 'Roster' && <ShiftRosterPage />}
      {tab === 'Ward-Lock Override' && <WardLockOverridePage />}
      {tab === 'Audit Log' && <AuditLogPage />}
    </div>
  )
}
