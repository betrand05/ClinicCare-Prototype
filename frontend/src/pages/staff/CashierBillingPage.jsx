import { useEffect, useMemo, useState } from 'react'
import {
  getStaffDashboardData,
  settleInvoice,
} from '../../services/staffApi'

function formatXaf(amount) {
  return `${new Intl.NumberFormat('en-CM', { maximumFractionDigits: 0 }).format(amount)} XAF`
}

export default function CashierBillingPage({ selectedMrn = 'CC-2026-0842', onDepartmentSwitch }) {
  const [activeDepartment, setActiveDepartment] = useState('Cashier')
  const [query, setQuery] = useState(selectedMrn)
  const [invoice, setInvoice] = useState(null)
  const [paymentMethod, setPaymentMethod] = useState('MTN MoMo')
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    getStaffDashboardData()
      .then((dashboard) => {
        const matches = (dashboard.invoices || []).filter((item) =>
          item.mrn === selectedMrn ||
          item.invoiceNumber.toLowerCase().includes(query.trim().toLowerCase()),
        )
        setInvoice(matches[0] || dashboard.invoices?.find((item) => item.mrn === 'CC-2026-0842') || null)
      })
      .catch((error) => setNotice({ type: 'danger', message: error.message }))
  }, [selectedMrn])

  const settlementResults = useMemo(() => {
    if (!invoice) return { paid: false, balance: 0 }
    const paid = invoice.status === 'PAID'
    return {
      paid,
      balance: paid ? 0 : Number(invoice.coPayXaf ?? invoice.patientCoPayXaf ?? 0),
    }
  }, [invoice])

  async function searchInvoice() {
    setNotice(null)
    const needle = query.trim().toLowerCase()
    if (!needle) return
    try {
      const dashboard = await getStaffDashboardData()
      const found = (dashboard.invoices || []).find((item) =>
        item.invoiceNumber.toLowerCase().includes(needle) ||
        item.mrn.toLowerCase().includes(needle) ||
        item.patientName.toLowerCase().includes(needle),
      )
      if (!found) {
        setNotice({
          type: 'danger',
          message: 'No matching invoice or patient was found.',
        })
        return
      }
      setInvoice(found)
    } catch (error) {
      setNotice({ type: 'danger', message: error.message })
    }
  }

  async function settle() {
    if (!invoice || settlementResults.paid) return
    try {
      const result = await settleInvoice(invoice.invoiceNumber, { paymentMethod })
      setInvoice(result)
      setNotice({
        type: 'success',
        message: `Payment settled by ${paymentMethod}. Discharge unlocked and cleared.`,
      })
    } catch (error) {
      setNotice({ type: 'danger', message: error.message })
    }
  }

  if (!invoice) {
    return <div className="cc-card">Loading billing record...</div>
  }

  const lineItems = [
    ['OPD Consultation', 'Locked', '1 Visit (No duplicate)', 15000],
    ['Pediatric Ward Bed (PED-204-B)', '', '3 Days × 150,000', 450000],
    ['Lab & Radiology Tests', '', '2 Completed Tests', 80000],
    ['Dispensed Pharmacy Units', '', '20 Tablets (Unit-billed)', 55000],
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {['Lab', 'Radiology', 'Pharmacy', 'Cashier'].map((department) => (
            <button
              type="button"
              key={department}
              className={`cc-btn ${activeDepartment === department ? 'cc-btn--primary' : 'cc-btn--secondary'}`}
              onClick={() => {
                setActiveDepartment(department)
                if (onDepartmentSwitch) onDepartmentSwitch(department)
              }}
            >
              {department}
            </button>
          ))}
        </div>
        <form className="flex w-full max-w-sm gap-2" onSubmit={(event) => { event.preventDefault(); searchInvoice() }}>
          <input
            className="cc-search-input max-w-none"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="MRN or Invoice #"
            aria-label="Invoice search"
          />
          <button type="submit" className="cc-btn cc-btn--secondary">Search</button>
        </form>
      </div>

      {notice && (
        <p className={`cc-alert cc-alert--${notice.type}`} role="alert">
          {notice.message}
        </p>
      )}

      {settlementResults.paid ? (
        <section className="cc-alert cc-alert--success">
          <div>
            <p className="font-semibold">DISCHARGE CLEARED — Invoice {invoice.invoiceNumber} Settled</p>
            <p className="mt-1 text-sm">Ward discharge is now cleared. No remaining patient balance.</p>
          </div>
          <span className="cc-tabular font-bold">{invoice.invoiceNumber}</span>
        </section>
      ) : (
        <section className="cc-alert cc-alert--danger">
          <div className="flex items-start gap-2">
            <span aria-hidden="true">🔒</span>
            <div>
              <p className="font-semibold">
                DISCHARGE LOCKED: UNPAID BALANCE — Patient 1 ({invoice.mrn})
              </p>
              <p className="mt-1 text-sm">
                Track 3 Ward Discharge remains blocked until the {formatXaf(settlementResults.balance)} patient co-pay is settled.
              </p>
            </div>
          </div>
          <span className="cc-tabular font-bold text-cc-alert-red">{invoice.invoiceNumber}</span>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="cc-card">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="font-display text-base">Auto-Aggregated Itemized Invoice</h2>
            <span className="cc-badge cc-badge--secondary">Live Track 2–4 Sync</span>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="cc-table">
              <thead>
                <tr>
                  <th>Service / Department</th>
                  <th>Qty / Rate</th>
                  <th className="text-right">Subtotal (XAF)</th>
                </tr>
              </thead>
              <tbody>
                {lineItems.map(([service, lock, quantity, subtotal]) => (
                  <tr key={service}>
                    <td>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{service}</span>
                        {lock && <span className="cc-badge cc-badge--success">{lock}</span>}
                      </div>
                    </td>
                    <td>{quantity}</td>
                    <td className="cc-tabular text-right font-semibold">
                      {new Intl.NumberFormat('en-CM').format(subtotal)} XAF
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="cc-card">
          <h2 className="font-display text-base">Insurance Co-Pay Split</h2>
          <div className="cc-subtile mt-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-[var(--cc-text-secondary)]">Total Aggregated Bill</span>
              <strong className="cc-tabular text-right">{formatXaf(invoice.totalXaf ?? 600000)}</strong>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-sm text-[var(--cc-text-secondary)]">Insurance Covered (80%)</span>
              <strong className="cc-tabular text-right text-cc-success">
                -{formatXaf(invoice.insuranceXaf ?? 480000)}
              </strong>
            </div>
            <div className="mt-3 border-t border-[var(--cc-border)] pt-3">
              <div className="flex items-center justify-between gap-3">
                <span className="font-bold">Patient Payable Balance</span>
                <strong className={`cc-tabular text-right ${settlementResults.paid ? 'text-cc-success' : 'text-cc-alert-red'}`}>
                  {formatXaf(settlementResults.balance)}
                </strong>
              </div>
            </div>
          </div>

          <p className="mt-4 text-sm font-bold">Select Payment Method</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {['MTN MoMo', 'Orange Money', 'Cash (XAF)', 'Insurance Guarantee'].map((method) => (
              <button
                type="button"
                key={method}
                disabled={settlementResults.paid}
                onClick={() => setPaymentMethod(method)}
                className={`cc-btn h-11 ${paymentMethod === method ? 'cc-btn--primary' : 'cc-btn--secondary'}`}
              >
                {method}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="cc-btn cc-btn--primary w-full mt-4"
            disabled={settlementResults.paid}
            onClick={settle}
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="3" y="6" width="18" height="13" rx="2" />
              <path d="M16 12h5M7 12h5" />
            </svg>
            {settlementResults.paid
              ? 'Discharge Unlocked & Cleared'
              : `Settle ${formatXaf(settlementResults.balance)} & Unlock Discharge`}
          </button>
        </section>
      </div>

      <div className="text-xs text-[var(--cc-text-muted)]">
        JF — Jean-Marc Fotsing, Senior Cashier
      </div>
    </div>
  )
}
