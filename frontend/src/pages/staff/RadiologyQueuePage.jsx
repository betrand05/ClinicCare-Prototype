import { useState } from 'react'
import { attachRadiologyReport } from '../../services/staffApi'

export default function RadiologyQueuePage() {
  const [fileName, setFileName] = useState('')
  const [notice, setNotice] = useState('')
  async function attach(file) {
    if (!file) return
    setFileName(file.name)
    await attachRadiologyReport('RAD-3310', { fileName: file.name, fileType: file.type })
    setNotice(`${file.name} attached to Chest X-Ray and synced to Doctor / Patient Book.`)
  }
  return (
    <div className="grid gap-4">
      <section className="cc-card">
        <div className="flex items-start justify-between gap-3"><div><h1 className="font-display text-xl">Radiology Imaging Queue</h1><p className="mt-1 text-sm text-[var(--cc-text-secondary)]">Chest X-Ray • DICOM / PDF attachments</p></div><span className="cc-badge cc-badge--warning">PENDING</span></div>
        {notice && <p className="cc-alert cc-alert--success mt-4" role="status">{notice}</p>}
        <article className="cc-subtile mt-4"><div className="flex items-start justify-between gap-3"><div><strong>Chest X-Ray (PA)</strong><p className="cc-tabular mt-1 text-xs text-[var(--cc-text-muted)]">RAD-3310 • CC-2026-0842 • Amina Ndongo</p></div><span className="cc-badge cc-badge--secondary">Radiologist Report Pending</span></div></article>
        <label className="mt-4 flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-[10px] border-2 border-dashed border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-4 text-center">
          <span className="text-cc-primary text-2xl">☁</span><strong className="mt-2">Attach DICOM or Radiologist Report</strong><span className="mt-1 text-xs text-[var(--cc-text-muted)]">.dcm or .pdf</span>
          <input className="hidden" type="file" accept=".dcm,.pdf" onChange={(event) => attach(event.target.files?.[0])} />
        </label>
        {fileName && <p className="cc-alert cc-alert--success mt-3">Attached: <strong>{fileName}</strong></p>}
      </section>
    </div>
  )
}
