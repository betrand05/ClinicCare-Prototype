import { useMemo, useState } from 'react'
import { assignFloatNurse } from '../../services/staffApi'

const initialWards = [
  {
    name: 'Male Ward',
    code: 'W-M01',
    status: '3 / 3 Staffed',
    tone: 'success',
    staff: [
      { name: 'Marc Kouassi, RN', shift: '08:00-16:00', badge: 'Ward-Locked: Male', tone: 'primary' },
      { name: 'Ibrahim Diallo, RN', shift: '20:00-08:00', badge: '3rd Consecutive Night', tone: 'warning' },
    ],
  },
  {
    name: 'Female Ward',
    code: 'W-F02',
    status: '3 / 3 Staffed',
    tone: 'success',
    staff: [
      { name: 'Amina Traoré, RN', shift: '08:00-16:00', badge: 'Ward-Locked: Female', tone: 'primary' },
      { name: 'Sophie Ndiaye, RN', shift: '08:00-16:00', badge: 'Float Pool Nurse', tone: 'secondary' },
    ],
  },
  {
    name: 'Maternity / OB',
    code: 'W-OB3',
    status: '2 / 3 Alert',
    tone: 'warning',
    staff: [
      { name: 'Chantal Bâ, Midwife', shift: '08:00-20:00', badge: 'Ward-Locked: OB', tone: 'primary' },
      { name: 'Mariam Sow, RN', shift: '20:00-08:00', badge: '4th Consecutive Night', tone: 'warning' },
    ],
  },
  {
    name: 'Pediatric / NICU',
    code: 'W-PED4',
    status: '4 / 4 Staffed',
    tone: 'success',
    staff: [
      { name: 'Claire Moreau, RN', shift: '08:00-16:00', badge: 'Ward-Locked: Pediatric', tone: 'primary' },
      { name: 'Hélène Faye, RN', shift: '08:00-16:00', badge: 'Float Pool Nurse', tone: 'secondary' },
    ],
  },
]

const specialists = [
  { role: 'Primary • Pediatrics', status: 'On Duty / Reachable', initials: 'D1', name: 'Doctor 1', extension: '4102', sla: '2 min SLA' },
  { role: 'Backup + Internal MD', status: 'On Duty / Reachable', initials: 'D2', name: 'Doctor 2', extension: '4118', sla: '5 min SLA' },
  { role: 'Primary • Obstetrics', status: 'On Duty / Reachable', initials: 'D3', name: 'Doctor 3', extension: '4205', sla: '3 min SLA' },
]

export default function ShiftRosterPage() {
  const [view, setView] = useState('daily')
  const [search, setSearch] = useState('')
  const [showAssignModal, setShowAssignModal] = useState(false)
  const [floatNurse, setFloatNurse] = useState('Sophie Ndiaye, RN')
  const [targetWard, setTargetWard] = useState('Male Ward (W-M01)')
  const [shiftWindow, setShiftWindow] = useState('08:00-16:00')
  const [wards, setWards] = useState(initialWards)
  const [notice, setNotice] = useState('')

  const filteredWards = useMemo(() => {
    const needle = search.trim().toLowerCase()
    if (!needle) return wards
    return wards
      .map((ward) => ({
        ...ward,
        staff: ward.staff.filter((person) =>
          `${person.name} ${person.shift} ${person.badge} ${ward.name} ${ward.code}`
            .toLowerCase()
            .includes(needle),
        ),
      }))
      .filter((ward) => ward.staff.length > 0)
  }, [wards, search])

  async function submitAssignment(event) {
    event.prevent.preventDefault()
    const [name, codeWithParen] = targetWard.split(' (')
    const wardCode = codeWithParen?.replace(')', '') || ''
    try {
      await assignFloatNurse({
        nurseName: floatNurse,
        ward: name,
        wardCode,
        shift: shiftWindow,
      })
      setWards((current) =>
        current.map((ward) =>
          ward.code === wardCode
            ? {
                ...ward,
                staff: [
                  ...ward.staff,
                  {
                    name: floatNurse,
                    shift: shiftWindow,
                    badge: 'Float Pool Nurse',
                    tone: 'secondary',
                  },
                ],
              }
            : ward,
        ),
      )
      setNotice(`${floatNurse} assigned to ${name} • ${shiftWindow}`)
      setShowAssignModal(false)
    } catch (error) {
      setNotice(error.message)
    }
  }

  const weekDays = ['Mon 14', 'Tue 15', 'Wed 16', 'Thu 17', 'Fri 18', 'Sat 19', 'Sun 20']

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <span className="cc-badge cc-badge--primary">Directorate: Matron &amp; Roster | Shift: Day</span>
          <span className="cc-badge cc-badge--success">• Online Synced</span>
        </div>
        <input
          className="cc-search-input max-w-sm"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search staff, ward or specialist"
          aria-label="Roster search"
        />
      </div>

      {notice && (
        <p className="cc-alert cc-alert--success" role="status">
          {notice}
        </p>
      )}

      <section className="cc-card">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="font-display text-xl">Management Shift &amp; On-Call Roster Calendar</h1>
            <p className="mt-2 text-sm text-[var(--cc-text-secondary)]">
              Demographic ward staffing locks, float pool coverage, and active specialist escalation chains.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-full bg-[var(--cc-surface-subtle)] p-1">
              <button
                type="button"
                className={`cc-btn h-8 rounded-full ${view === 'daily' ? 'cc-btn--primary' : 'cc-btn--secondary'}`}
                onClick={() => setView('daily')}
              >
                Daily Active
              </button>
              <button
                type="button"
                className={`cc-btn h-8 rounded-full ${view === 'weekly' ? 'cc-btn--primary' : 'cc-btn--secondary'}`}
                onClick={() => setView('weekly')}
              >
                Weekly Grid
              </button>
            </div>
            <button type="button" className="cc-btn cc-btn--primary" onClick={() => setShowAssignModal(true)}>
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="9" cy="7" r="4" />
                <path d="M3 21v-2a6 6 0 0 1 12 0v2M18 8v6M15 11h6" />
              </svg>
              Assign Float Nurse
            </button>
          </div>
        </div>
      </section>

      {view === 'daily' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredWards.map((ward) => (
              <section className="cc-card" key={ward.code}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base">{ward.name}</h2>
                    <p className="cc-tabular mt-1 text-xs text-[var(--cc-text-muted)]">{ward.code}</p>
                  </div>
                  <span className={`cc-badge cc-badge--${ward.tone}`}>{ward.status}</span>
                </div>
                <div className="mt-4 grid gap-2">
                  {ward.staff.map((person) => (
                    <div className="cc-subtile" key={`${ward.code}-${person.name}-${person.shift}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold">{person.name}</p>
                          <p className="cc-tabular mt-1 text-xs text-[var(--cc-text-muted)]">{person.shift}</p>
                        </div>
                        <span className={`cc-badge cc-badge--${person.tone}`}>{person.badge}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <section className="cc-card">
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-display text-base">Active On-Call Specialists</h2>
              <span className="cc-badge cc-badge--success">Live</span>
            </div>
            <div className="mt-4 grid gap-3">
              {specialists.map((specialist) => (
                <article className="cc-subtile" key={specialist.name}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-cc-primary">{specialist.role}</p>
                    <span className="text-xs font-semibold text-cc-success">• {specialist.status}</span>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="grid h-10 w-10 place-items-center rounded-full bg-cc-primary text-sm font-bold text-white">
                      {specialist.initials}
                    </div>
                    <div>
                      <p className="font-bold">{specialist.name}</p>
                      <p className="cc-tabular mt-1 text-xs text-[var(--cc-text-muted)]">
                        Ext. {specialist.extension} • {specialist.sla}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <section className="cc-card overflow-x-auto">
          <h2 className="font-display text-base">Weekly Shift Matrix</h2>
          <div className="mt-4 min-w-[760px]">
            <table className="cc-table">
              <thead>
                <tr>
                  <th>Ward</th>
                  {weekDays.map((day) => <th key={day}>{day}</th>)}
                </tr>
              </thead>
              <tbody>
                {wards.map((ward) => (
                  <tr key={ward.code}>
                    <td>
                      <strong>{ward.name}</strong>
                      <span className="cc-tabular block text-xs text-[var(--cc-text-muted)]">{ward.code}</span>
                    </td>
                    {weekDays.map((day) => (
                      <td key={`${ward.code}-${day}`}>
                        <span className="cc-badge cc-badge--secondary">AM / PM</span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {showAssignModal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4" role="dialog" aria-modal="true">
          <section className="cc-card w-full max-w-md">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-base">Assign Float Nurse</h2>
              <button type="button" className="cc-btn cc-btn--secondary h-8 px-2" onClick={() => setShowAssignModal(false)}>
                Close
              </button>
            </div>
            <form className="mt-4 grid gap-3" onSubmit={submitAssignment}>
              <label className="grid gap-1 text-sm font-semibold">
                Available Float Nurse
                <select className="cc-search-input max-w-none rounded-[8px]" value={floatNurse} onChange={(event) => setFloatNurse(event.target.value)}>
                  <option>Sophie Ndiaye, RN</option>
                  <option>Hélène Faye, RN</option>
                </select>
              </label>
              <label className="grid gap-1 text-sm font-semibold">
                Target Ward
                <select className="cc-search-input max-w-none rounded-[8px]" value={targetWard} onChange={(event) => setTargetWard(event.target.value)}>
                  <option>Male Ward (W-M01)</option>
                  <option>Female Ward (W-F02)</option>
                  <option>Maternity / OB (W-OB3)</option>
                  <option>Pediatric / NICU (W-PED4)</option>
                </select>
              </label>
              <label className="grid gap-1 text-sm font-semibold">
                Shift Window
                <select className="cc-search-input cc-tabular max-w-none rounded-[8px]" value={shiftWindow} onChange={(event) => setShiftWindow(event.target.value)}>
                  <option>08:00-16:00</option>
                  <option>20:00-08:00</option>
                </select>
              </label>
              <button type="submit" className="cc-btn cc-btn--primary w-full">
                Assign &amp; Update Roster
              </button>
            </form>
          </section>
        </div>
      )}

      <div className="text-xs text-[var(--cc-text-muted)]">
        Doctor 1, Clinical Director
      </div>
    </div>
  )
}
