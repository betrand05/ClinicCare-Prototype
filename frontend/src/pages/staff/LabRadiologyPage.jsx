import { useEffect, useRef, useState } from 'react'
import {
  attachRadiologyReport,
  getStaffDashboardData,
  publishLabResult,
  searchStaffPatients,
} from '../../services/staffApi'

function SpecimenBarcode({ accessionNo }) {
  const bars = accessionNo.replace(/[^0-9]/g, '90413310').padEnd(12, '0').slice(0, 12)
  return (
    <div className="rounded-[8px] bg-white p-2 text-slate-900" role="img" aria-label={`Barcode preview for ${accessionNo}`}>
      <div className="flex h-10 items-end gap-[2px]">
        {[...bars].map((digit, index) => (
          <span
            key={`${digit}-${index}`}
            style={{ width: `${2 + (Number(digit) % 3)}px`, height: `${28 + (Number(digit) % 10)}px` }}
            className="bg-slate-900"
          />
        ))}
      </div>
      <p className="cc-tabular mt-1 text-center text-[9px] font-bold">{accessionNo}</p>
    </div>
  )
}

export default function LabRadiologyPage({ onDepartmentSwitch }) {
  const [activeDepartment, setActiveDepartment] = useState('Lab')
  const [query, setQuery] = useState('')
  const [orders, setOrders] = useState([])
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [crp, setCrp] = useState('48.5')
  const [wbc, setWbc] = useState('16.2')
  const [hemoglobin, setHemoglobin] = useState('12.4')
  const [notice, setNotice] = useState(null)
  const [attachedFile, setAttachedFile] = useState('')
  const [barcodePreview, setBarcodePreview] = useState(false)
  const fileInputRef = useRef(null)

  useEffect(() => {
    getStaffDashboardData()
      .then((dashboard) => setOrders(dashboard.labRadiology || []))
      .catch(() => setOrders([]))
  }, [])

  useEffect(() => {
    if (!query.trim()) {
      getStaffDashboardData()
        .then((dashboard) => setOrders(dashboard.labRadiology || []))
      return undefined
    }
    const needle = query.trim().toLowerCase()
    const timer = window.setTimeout(async () => {
      const dashboard = await getStaffDashboardData().catch(() => null)
      const matches = (dashboard?.labRadiology || []).filter((order) =>
        `${order.accessionNo} ${order.mrn} ${order.testName}`
          .toLowerCase()
          .includes(needle),
      )
      if (matches.length) {
        setOrders(matches)
      } else {
        searchStaffPatients(needle).then(() => setOrders([])).catch(() => setOrders([]))
      }
    }, 180)
    return () => window.clearTimeout(timer)
  }, [query])

  const crpAbnormal = Number(crp) >= 5
  const wbcAbnormal = Number(wbc) < 4.5 || Number(wbc) > 13.5
  const hemoglobinAbnormal =
    Number(hemoglobin) < 11.5 || Number(hemoglobin) > 15.5
  const abnormal = crpAbnormal || wbcAbnormal || hemoglobinAbnormal

  async function publishResults() {
    try {
      await publishLabResult('LAB-9041', {
        crp: Number(crp),
        wbc: Number(wbc),
        hemoglobin: Number(hemoglobin),
        isAbnormal: abnormal,
        resultValue: `CRP: ${crp} mg/L${crpAbnormal ? ' (HIGH)' : ''}, WBC: ${wbc} x10^3/µL${wbcAbnormal ? ' (HIGH)' : ''}, Hemoglobin: ${hemoglobin} g/dL`,
        status: 'RESULTED',
      })
      setNotice({
        type: 'success',
        message: 'Verified lab results published successfully.',
      })
    } catch (error) {
      setNotice({ type: 'danger', message: error.message })
    }
  }

  async function attachFile(file) {
    if (!file) return
    setAttachedFile(file.name)
    try {
      await attachRadiologyReport('RAD-3310', {
        fileName: file.name,
        fileType: file.type,
        status: 'RESULT READY',
      })
      setNotice({
        type: 'success',
        message: `${file.name} attached and synced to the Doctor Console and Patient Book.`,
      })
    } catch (error) {
      setNotice({ type: 'danger', message: error.message })
    }
  }

  function handleDrop(event) {
    event.preventDefault()
    attachFile(event.dataTransfer.files?.[0])
  }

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
        <input
          className="cc-search-input max-w-sm"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search MRN or accession"
          aria-label="Lab and radiology search"
        />
      </div>

      {notice && (
        <p className={`cc-alert cc-alert--${notice.type}`} role="alert">
          {notice.message}
        </p>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[0.85fr_1.15fr] gap-4">
        <section className="cc-card">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-base">Incoming Order Queue</h2>
              <p className="mt-1 text-sm text-[var(--cc-text-secondary)]">
                OPD &amp; IPD specimen tracking
              </p>
            </div>
            <span className="cc-badge cc-badge--primary">{orders.length} Orders</span>
          </div>

          <div className="mt-4 grid gap-3">
            {orders.map((order) => {
              const selected = selectedOrder?.accessionNo === order.accessionNo
              const isResultReady = order.status === 'RESULT READY' || order.status === 'RESULTED'
              return (
                <article
                  key={order.accessionNo}
                  className={`cc-subtile cursor-pointer transition ${selected ? 'ring-2 ring-cc-primary/20 border-cc-primary' : 'hover:border-cc-primary'}`}
                  onClick={() => setSelectedOrder(order)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold">
                        {order.mrn === 'CC-2026-0842'
                          ? 'Patient 1'
                          : order.mrn === 'CC-2026-0845'
                            ? 'Patient 4'
                            : 'Patient'}
                        {' • '}{order.testName}
                      </p>
                      <p className="cc-tabular mt-1 text-xs text-[var(--cc-text-muted)]">
                        {order.mrn} • {order.location || (order.modality === 'RADIOLOGY' ? 'Radiology (PA)' : 'OPD')}
                      </p>
                      <p className="cc-tabular mt-1 text-[11px] text-[var(--cc-text-muted)]">
                        {order.accessionNo}
                      </p>
                    </div>
                    <span className={`cc-badge ${
                      order.status === 'PROCESSING'
                        ? 'cc-badge--warning'
                        : isResultReady
                          ? 'cc-badge--success'
                          : 'cc-badge--secondary'
                    }`}>
                      {order.status}
                    </span>
                  </div>

                  {order.testName === 'CBC + CRP' && (
                    <button
                      type="button"
                      className="cc-btn cc-btn--secondary mt-3 w-full"
                      onClick={(event) => {
                        event.stopPropagation()
                        setBarcodePreview(true)
                      }}
                    >
                      Print Specimen Barcode Sticker
                    </button>
                  )}
                </article>
              )
            })}
          </div>

          <div className="mt-4 border-t border-[var(--cc-border-subtle)] pt-3">
            <p className="text-sm font-bold">LT — Lucie Talla, Lead Lab Tech</p>
          </div>
        </section>

        <div className="space-y-4">
          <section className="cc-card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base">
                  Structured Lab Result Entry (CBC + CRP)
                </h2>
                <p className="mt-1 text-sm text-[var(--cc-text-secondary)]">
                  Out-of-range values automatically alert the attending physician.
                </p>
              </div>
              {abnormal && (
                <span className="cc-badge cc-badge--danger">
                  ABNORMAL — DOCTOR ALERTED
                </span>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className={`cc-subtile grid gap-2 ${crpAbnormal ? 'is-abnormal border-cc-alert-red' : ''}`}>
                <span className="text-sm font-bold">CRP (mg/L)</span>
                <span className={`text-xs font-bold ${crpAbnormal ? 'text-cc-alert-red' : 'text-cc-success'}`}>
                  {crpAbnormal ? 'HIGH' : 'NORMAL'}
                </span>
                <input
                  className="cc-search-input cc-tabular max-w-none rounded-[8px]"
                  type="number"
                  step="0.1"
                  value={crp}
                  onChange={(event) => setCrp(event.target.value)}
                />
                <span className="text-xs text-[var(--cc-text-muted)]">Ref: &lt; 5.0 mg/L</span>
              </label>

              <label className={`cc-subtile grid gap-2 ${wbcAbnormal ? 'is-abnormal border-cc-alert-red' : ''}`}>
                <span className="text-sm font-bold">WBC (x10^3/µL)</span>
                <span className={`text-xs font-bold ${wbcAbnormal ? 'text-cc-alert-red' : 'text-cc-success'}`}>
                  {wbcAbnormal ? 'HIGH' : 'NORMAL'}
                </span>
                <input
                  className="cc-search-input cc-tabular max-w-none rounded-[8px]"
                  type="number"
                  step="0.1"
                  value={wbc}
                  onChange={(event) => setWbc(event.target.value)}
                />
                <span className="text-xs text-[var(--cc-text-muted)]">Ref: 4.5-13.5</span>
              </label>

              <label className={`cc-subtile grid gap-2 ${hemoglobinAbnormal ? 'is-abnormal border-cc-alert-red' : ''}`}>
                <span className="text-sm font-bold">Hemoglobin</span>
                <span className={`text-xs font-bold ${hemoglobinAbnormal ? 'text-cc-alert-red' : 'text-cc-success'}`}>
                  {hemoglobinAbnormal ? 'ABNORMAL' : 'NORMAL'}
                </span>
                <input
                  className="cc-search-input cc-tabular max-w-none rounded-[8px]"
                  type="number"
                  step="0.1"
                  value={hemoglobin}
                  onChange={(event) => setHemoglobin(event.target.value)}
                />
                <span className="text-xs text-[var(--cc-text-muted)]">Ref: 11.5-15.5 g/dL</span>
              </label>
            </div>

            <div className="mt-4 flex justify-end">
              <button type="button" className="cc-btn cc-btn--primary" onClick={publishResults}>
                Publish Verified Lab Results
              </button>
            </div>
          </section>

          <section className="cc-card">
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-display text-base">Radiology DICOM / PDF Attachment</h2>
              <span className="cc-badge cc-badge--secondary">Chest X-Ray (PA)</span>
            </div>

            <button
              type="button"
              className="mt-4 flex min-h-36 w-full flex-col items-center justify-center rounded-[10px] border-2 border-dashed border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-4 text-center"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(event) => event.preventDefault()}
              onDrop={handleDrop}
            >
              <svg className="h-8 w-8 text-cc-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M12 16V4m0 0L7 9m5-5 5 5" />
                <path d="M5 14v5h14v-5" />
              </svg>
              <span className="mt-2 font-semibold">
                Drop DICOM (.dcm) or Radiologist Report (.pdf)
              </span>
              <span className="mt-1 text-xs text-[var(--cc-text-muted)]">
                Attached files sync directly to the Attending Doctor Console and Patient Book.
              </span>
            </button>
            <input
              ref={fileInputRef}
              className="hidden"
              type="file"
              accept=".dcm,.pdf"
              onChange={(event) => attachFile(event.target.files?.[0])}
            />
            {attachedFile && (
              <p className="cc-alert cc-alert--success mt-3">
                Attached: <strong>{attachedFile}</strong>
              </p>
            )}
          </section>
        </div>
      </div>

      {barcodePreview && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4" role="dialog" aria-modal="true">
          <section className="cc-card w-full max-w-xs text-center">
            <SpecimenBarcode accessionNo="LAB-9041" />
            <p className="mt-3 text-sm font-semibold">CBC + CRP • CC-2026-0842</p>
            <div className="mt-4 flex gap-2">
              <button type="button" className="cc-btn cc-btn--primary flex-1" onClick={() => window.print()}>
                Print Sticker
              </button>
              <button type="button" className="cc-btn cc-btn--secondary flex-1" onClick={() => setBarcodePreview(false)}>
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
