import { useState } from 'react'
import CashierBillingPage from './CashierBillingPage'
import DischargeSummaryPage from './DischargeSummaryPage'

export default function CashierPage() {
  const [tab, setTab] = useState('Billing')

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {['Billing', 'Discharge Summary'].map((item) => (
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
      {tab === 'Billing' ? <CashierBillingPage /> : <DischargeSummaryPage />}
    </div>
  )
}
