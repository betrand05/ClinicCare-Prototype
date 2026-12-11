import { useState } from 'react'

export default function BedsideTabletPage() {
  const [request, setRequest] = useState('')
  const [notice, setNotice] = useState('')

  function sendRequest(event) {
    event.preventDefault()
    setNotice(request ? 'Care request sent to the ward team.' : '')
  }

  return (
    <div className="grid gap-4">
      <section className="cc-card--aqua">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs text-[var(--cc-text-muted)]">Patient 1</p><h1 className="font-display mt-1 text-xl">Amina Ndongo</h1></div><span className="cc-badge cc-badge--primary cc-tabular">PED-204-B</span></div>
        <p className="mt-3 text-sm text-[var(--cc-text-secondary)]">Pediatric Ward • 2nd Floor East Wing</p>
      </section>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="cc-card">
          <h2 className="font-display text-base">Care Team</h2>
          <div className="mt-4 grid gap-2"><div className="cc-subtile"><strong>Dr. Emmanuel Fon</strong><p className="text-xs text-[var(--cc-text-muted)]">Attending Physician</p></div><div className="cc-subtile"><strong>Claire Moreau, RN</strong><p className="text-xs text-[var(--cc-text-muted)]">Primary Ward Nurse</p></div></div>
        </section>
        <section className="cc-card">
          <h2 className="font-display text-base">Upcoming Care &amp; Medication</h2>
          <div className="mt-4 grid gap-2">
            <div className="cc-subtile"><strong>14:00 • Paracetamol</strong><p className="text-xs text-[var(--cc-text-muted)]">PRN • 500 mg</p></div>
            <div className="cc-subtile"><strong>16:30 • Temperature Check</strong><p className="text-xs text-[var(--cc-text-muted)]">Routine observation</p></div>
          </div>
        </section>
      </div>
      <section className="cc-card">
        <h2 className="font-display text-base">Comfort &amp; Care Request</h2>
        {notice && <p className="cc-alert cc-alert--success mt-3" role="status">{notice}</p>}
        <form className="mt-3 flex flex-col gap-3 sm:flex-row" onSubmit={sendRequest}>
          <input className="cc-search-input max-w-none flex-1" value={request} onChange={(event) => setRequest(event.target.value)} placeholder="Request assistance, hydration, or comfort care" />
          <button className="cc-btn cc-btn--primary" type="submit">Send Request</button>
        </form>
      </section>
    </div>
  )
}
