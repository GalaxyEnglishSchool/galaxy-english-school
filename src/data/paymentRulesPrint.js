import { busFeeRules } from './admissionData'

/** Shown on parent PDF / print summary. */

/** One-time fees at admission (edit amounts here). */
export const admissionProcessFees = [
  { label: 'ID card & diary fees', amount: 350 },
  { label: 'Nirgam form processing fees', amount: 350 },
]

export const parentDocumentChecklist = [
  'TC / LC (Transfer / Leaving Certificate) — Xerox copy',
  'Birth certificate — Xerox copy',
  'Aadhaar card — Xerox copy',
  'Xerox copies — 5 sets',
  'Passport-size student photographs — 5',
]

export function sumAdmissionProcessFees() {
  return admissionProcessFees.reduce((total, row) => total + (row.amount ?? 0), 0)
}

/** Estimated 1st year including tuition, admission fee, and process fees below. */
export function estimateFirstYearTotal(feeReport, walkInOnly) {
  if (!feeReport) return 0
  const tuitionPart = walkInOnly
    ? feeReport.tuition ?? 0
    : feeReport.tuitionPayable ?? feeReport.tuition ?? 0
  return tuitionPart + (feeReport.admissionFee ?? 0) + sumAdmissionProcessFees()
}

export function formatProcessFeeAmount(amount, formatFn) {
  if (amount == null || amount === 0) return '—'
  return formatFn(amount)
}

/** Page 2 — tuition payment choice (blank schedule for office to fill). */
export const schoolInstallmentSectionTitle = 'One-time or installment (max 3 per year)'

export const schoolInstallmentIntro =
  'Pay the full year in one payment, or in up to 3 installments. School office will note due dates and amounts below.'

export const schoolInstallmentTableHeaders = ['Installment', 'Due date', 'Amount (Rs.)']

/** Blank rows — dates and amounts filled by office at admission. */
export const schoolInstallmentScheduleRows = [
  { id: '1', label: '1st installment' },
  { id: '2', label: '2nd installment' },
  { id: '3', label: '3rd installment' },
]

export const schoolInstallmentOneTimeRow = { id: 'one-time', label: 'One-time (full year)' }

export const schoolInstallmentLateFeeNote =
  'If not paid by the due date, late fee Rs. 100/- per month applies until payment is received.'

export function schoolInstallmentTableBody() {
  return [
  [schoolInstallmentOneTimeRow.label, '', ''],
  ...schoolInstallmentScheduleRows.map((row) => [row.label, '', '']),
  ]
}

/** Page 2 — bus fee installments (shown only when the bus facility is opted). */
export const busInstallmentSectionTitle = 'Bus fee installments (3 per year)'

export const busInstallmentIntro =
  'School months: June, July, August, September, October, November, December, January, February, March. '
  + 'The bus fee is paid in 3 installments per year: the 1st at the start of the bus service, then the 2nd and the 3rd. '
  + 'Paying on this schedule is compulsory for the betterment and continuity of the bus service. '
  + 'School office will note due dates and amounts below.'

export const busInstallmentTableHeaders = ['Installment', 'Due date', 'Amount (Rs.)']

export const busInstallmentRows = [
  { id: 'bus-1', label: '1st installment (start of bus service)' },
  { id: 'bus-2', label: '2nd installment' },
  { id: 'bus-3', label: '3rd installment' },
]

export const busInstallmentLateFeeNote =
  'If not paid by the due date, late fine Rs. 100/- per month applies until payment is received.'

export function busInstallmentTableBody() {
  return busInstallmentRows.map((row) => [row.label, '', ''])
}

export const schoolPaymentRules = [
  'School fees should be paid before the half-year deadline communicated by the office.',
  'If payment is not received by the due date, late fee Rs. 100/- per month applies.',
  'A valid payment receipt from the school office is mandatory — parents must collect and keep it.',
]

/** Page 2 — after UPI QR — parent ethics & compliance (edit text here). */
export const parentEthicsSectionTitle = 'Parents — ethics & compliance'

export const parentEthicsRules = [
  'Parents and guardians must follow school policies, circulars, and ethical conduct as notified by the management.',
  'Every parent is requested to take their child\'s report home and review it with the student.',
  'The school is responsible for the wellbeing and development of your child, but it is equal responsibility of the parent to take care and guide the child at home and to make sure the child does the required study there, where the school has no control.',
  'If parents disrespect teachers or any concerned staff of the school, legal action will be taken against them.',
  'Parents must cooperate with the school on attendance, discipline, fees, safety, and all matters as per school rules.',
  'If the yearly fees are not paid, the school reserves the right to hold the admission and to file a legal complaint in case of violation of law.',
  'For misbehaviour or misconduct, parents accept reasonable disciplinary action by teachers, such as scolding, warnings and counselling.',
  'Parents must attend all meetings conducted by the school during the year. Attending is the parent\'s responsibility.',
]

/** Same short list as the Bus fees tool (see busFeeRules in admissionData.js). */
export const busPaymentRules = busFeeRules
