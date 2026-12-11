export const STAFF_ROLE_CONFIG = {
  DOCTOR: {
    title: 'Doctor Consultation Workspace',
    roleLabel: 'Doctor',
    pageKey: 'doctor',
    tabs: [],
  },
  NURSE: {
    title: 'Ward & Triage Nursing Workspace',
    roleLabel: 'Nurse',
    pageKey: 'nursing',
    tabs: ['Triage', 'MAR & Vitals', 'Ward & Bed', 'Bedside'],
  },
  TRIAGE: {
    title: 'Ward & Triage Nursing Workspace',
    roleLabel: 'Triage Nurse',
    pageKey: 'nursing',
    tabs: ['Triage', 'MAR & Vitals', 'Ward & Bed', 'Bedside'],
  },
  WARD_RN: {
    title: 'Ward & Triage Nursing Workspace',
    roleLabel: 'Ward RN',
    pageKey: 'nursing',
    tabs: ['Triage', 'MAR & Vitals', 'Ward & Bed', 'Bedside'],
  },
  RECEPTION: {
    title: 'Reception & OPD Check-In',
    roleLabel: 'Reception',
    pageKey: 'reception',
    tabs: [],
  },
  LAB: {
    title: 'Diagnostics Lab & Radiology',
    roleLabel: 'Laboratory',
    pageKey: 'diagnostics',
    tabs: ['Lab', 'Radiology'],
  },
  RADIOLOGY: {
    title: 'Diagnostics Lab & Radiology',
    roleLabel: 'Radiology',
    pageKey: 'diagnostics',
    tabs: ['Lab', 'Radiology'],
  },
  PHARMACY: {
    title: 'Clinical Pharmacy Dispensing',
    roleLabel: 'Pharmacy',
    pageKey: 'pharmacy',
    tabs: [],
  },
  CASHIER: {
    title: 'Cashier Billing & Discharge Gate',
    roleLabel: 'Cashier',
    pageKey: 'cashier',
    tabs: ['Billing', 'Discharge Summary'],
  },
  ADMIN: {
    title: 'Governance & Roster Command',
    roleLabel: 'Administrator',
    pageKey: 'governance',
    tabs: ['Roster', 'Ward-Lock Override', 'Audit Log'],
  },
  CLINICAL_DIRECTOR: {
    title: 'Governance & Roster Command',
    roleLabel: 'Clinical Director',
    pageKey: 'governance',
    tabs: ['Roster', 'Ward-Lock Override', 'Audit Log'],
  },
  ROSTER_MANAGER: {
    title: 'Governance & Roster Command',
    roleLabel: 'Roster Manager',
    pageKey: 'governance',
    tabs: ['Roster', 'Ward-Lock Override', 'Audit Log'],
  },
}

export function getRolePage(role) {
  return STAFF_ROLE_CONFIG[role] || null
}
