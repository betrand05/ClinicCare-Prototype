export const staffRoles = [
  'RECEPTION',
  'TRIAGE',
  'DOCTOR',
  'LAB',
  'PHARMACY',
  'CASHIER',
  'ADMIN',
  'NURSE',
  'CLINICAL_DIRECTOR',
  'WARD_RN',
  'RADIOLOGY',
  'ROSTER_MANAGER',
]

export const staffDirectory = {
  RECEPTION: { name: 'Beatrice Nji', title: 'Reception Officer', initials: 'BN' },
  TRIAGE: { name: 'Grace Tanyi', title: 'Triage Nurse', initials: 'GT' },
  DOCTOR: { name: 'Dr. Emmanuel Fon', title: 'Consultant Physician', initials: 'EF' },
  LAB: { name: 'Samuel Kotto', title: 'Laboratory Scientist', initials: 'SK' },
  PHARMACY: { name: 'Lydie Mbarga', title: 'Clinical Pharmacist', initials: 'LM' },
  CASHIER: { name: 'Rose Owona', title: 'Cashier', initials: 'RO' },
  ADMIN: { name: 'Nadine Mballa', title: 'Hospital Administrator', initials: 'NM' },
  NURSE: { name: 'Claire Moreau', title: 'Ward Nurse', initials: 'CM' },
  CLINICAL_DIRECTOR: { name: 'Dr. Irene Ebong', title: 'Clinical Director', initials: 'IE' },
  WARD_RN: { name: 'Claire Moreau', title: 'Ward Registered Nurse', initials: 'CM' },
  RADIOLOGY: { name: 'Daniel Muna', title: 'Radiology Technologist', initials: 'DM' },
  ROSTER_MANAGER: { name: 'Victor Tamba', title: 'Roster Manager', initials: 'VT' },
}

export const staffMockData = {
  patients: [
    { mrn: 'CC-2026-0842', name: 'Amina Ndongo', dob: '2014-05-14', sex: 'Female', age: 12, allergy: 'Penicillin', acuity: 'EMERGENCY', ward: 'Pediatric Ward', roomBed: 'Room 204 • Bed B', status: 'Admitted', visitStatus: 'IN_PROGRESS', escalatedTo: null },
    { mrn: 'CC-2026-0815', name: 'Joseph Etonde', dob: '1988-02-20', sex: 'Male', age: 38, allergy: 'None', acuity: 'URGENT', ward: 'General Medicine', roomBed: 'Room 118 • Bed A', status: 'Admitted', visitStatus: 'IN_PROGRESS', escalatedTo: null },
    { mrn: 'CC-2026-0831', name: 'Linda Fomum', dob: '1996-09-08', sex: 'Female', age: 30, allergy: 'Sulfonamides', acuity: 'ROUTINE', ward: 'Maternity', roomBed: 'Outpatient', status: 'In OPD', visitStatus: 'WAITING', escalatedTo: null },
    { mrn: 'CC-2026-0845', name: 'Pierre Manga', dob: '1975-12-03', sex: 'Male', age: 50, allergy: 'None', acuity: 'URGENT', ward: 'Cardiology', roomBed: 'Room 302 • Bed C', status: 'Admitted', visitStatus: 'IN_PROGRESS', escalatedTo: null },
  ],
  opdQueue: [
    { token: 'OPD-019', mrn: 'CC-2026-0842', name: 'Amina Ndongo', department: 'CONSULTATION', status: 'IN_PROGRESS', waitMinutes: 12 },
    { token: 'OPD-020', mrn: 'CC-2026-0815', name: 'Joseph Etonde', department: 'TRIAGE', status: 'WAITING', waitMinutes: 4 },
    { token: 'OPD-021', mrn: 'CC-2026-0831', name: 'Linda Fomum', department: 'TRIAGE', status: 'WAITING', waitMinutes: 8 },
  ],
  labRadiology: [
    { accessionNo: 'LAB-9041', mrn: 'CC-2026-0842', modality: 'LABORATORY', testName: 'CBC + CRP', status: 'PROCESSING', isAbnormal: true, location: 'IPD Pediatric' },
    { accessionNo: 'RAD-3310', mrn: 'CC-2026-0842', modality: 'RADIOLOGY', testName: 'Chest X-Ray', status: 'PENDING', isAbnormal: false, location: 'Radiology (PA)' },
    { accessionNo: 'LAB-9044', mrn: 'CC-2026-0845', modality: 'LABORATORY', testName: 'Malaria RDT', status: 'RESULT READY', isAbnormal: false, location: 'OPD Token 017' },
  ],
  pharmacy: [
    { batch: 'LOT-2026-A84', drugName: 'Azithromycin 250 mg', status: 'ACTIVE', quantity: 420, expiry: '2027-09-15' },
    { batch: 'LOT-2026-B12', drugName: 'Paracetamol 500 mg', status: 'Expiring < 60d', quantity: 85, expiry: '2027-01-18' },
    { batch: 'LOT-2025-X04', drugName: 'Amoxicillin 500 mg', status: 'EXPIRED • LOCKED', quantity: 0, expiry: '2026-10-01', quarantined: true },
  ],
  invoices: [
    { invoiceNumber: 'INV-2026-0842', mrn: 'CC-2026-0842', patientName: 'Amina Ndongo', totalXaf: 600000, insuranceXaf: 480000, coPayXaf: 120000, patientCoPayXaf: 120000, status: 'UNPAID', dischargeCleared: false, wardLocked: true },
    { invoiceNumber: 'INV-2026-0411', mrn: 'CC-2026-0815', patientName: 'Joseph Etonde', totalXaf: 25000, insuranceXaf: 20000, coPayXaf: 5000, patientCoPayXaf: 5000, status: 'PAID', dischargeCleared: true, wardLocked: false },
  ],
  shiftRoster: [
    { staff: 'Beatrice Nji', role: 'RECEPTION', shift: '07:00–15:00', status: 'On Duty' },
    { staff: 'Dr. Emmanuel Fon', role: 'DOCTOR', shift: '08:00–16:00', status: 'On Duty' },
    { staff: 'Samuel Kotto', role: 'LAB', shift: '07:30–15:30', status: 'On Duty' },
    { staff: 'Claire Moreau', role: 'NURSE', shift: '19:00–07:00', status: 'Night Shift' },
  ],
  auditLogs: [
    { id: 'AUD-1007', actor: 'Beatrice Nji', action: 'Registered OPD patient', mrn: 'CC-2026-0842', timestamp: '2026-12-11 09:12' },
    { id: 'AUD-1008', actor: 'Samuel Kotto', action: 'Released abnormal lab result', mrn: 'CC-2026-0842', timestamp: '2026-12-11 10:03' },
    { id: 'AUD-1009', actor: 'Rose Owona', action: 'Payment clearance requested', mrn: 'CC-2026-0842', timestamp: '2026-12-11 10:18' },
  ],
  auditLogEntries: [
    { id: 'AUD-1001', timestamp: '2026-12-03 14:18:42', staffName: 'Marc Kouassi', role: 'Male Ward RN', mrn: 'CC-2026-0842', wardId: 'W-M01', action: '403 WARD-LOCKED', description: 'Attempted cross-ward patient access denied', ipAddress: '10.24.18.92', signature: 'LEDGER-SIG-7A31' },
    { id: 'AUD-1002', timestamp: '2026-12-03 14:21:09', staffName: 'Dr. Emmanuel Fon', role: 'Consultant Physician', mrn: 'CC-2026-0842', wardId: 'W-PED4', action: 'EMERGENCY OVERRIDE', description: 'Break-glass emergency chart access approved', ipAddress: '10.24.18.44', signature: 'LEDGER-SIG-7A32' },
    { id: 'AUD-1003', timestamp: '2026-12-03 14:26:31', staffName: 'Claire Moreau', role: 'Pediatric RN', mrn: 'CC-2026-0842', wardId: 'W-PED4', action: 'MAR ADMINISTERED', description: 'Azithromycin 250 mg administered', ipAddress: '10.24.19.12', signature: 'LEDGER-SIG-7A33' },
    { id: 'AUD-1004', timestamp: '2026-12-03 14:32:18', staffName: 'Dr. Emmanuel Fon', role: 'Consultant Physician', mrn: 'CC-2026-0842', wardId: 'W-PED4', action: 'RX ISSUED', description: 'Routine prescription signed and issued', ipAddress: '10.24.18.44', signature: 'LEDGER-SIG-7A34' },
    { id: 'AUD-1005', timestamp: '2026-12-03 14:38:05', staffName: 'Sophie Ndiaye', role: 'Float Pool RN', mrn: 'CC-2026-0842', wardId: 'W-PED4', action: 'FLOAT ACCESS', description: 'Temporary float-pool assignment approved', ipAddress: '10.24.20.06', signature: 'LEDGER-SIG-7A35' },
    { id: 'AUD-1006', timestamp: '2026-12-03 14:44:27', staffName: 'Jean-Marc Fotsing', role: 'Senior Cashier', mrn: 'CC-2026-0842', wardId: 'W-PED4', action: 'RX ISSUED', description: 'Billing receipt synchronized to discharge gate', ipAddress: '10.24.21.18', signature: 'LEDGER-SIG-7A36' },
  ],
}
