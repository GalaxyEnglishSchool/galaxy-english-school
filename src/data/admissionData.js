/** Office-use fee config — official school fee structure. */

export const academicYear = '2026-27'

export const gradeFees = [
  { id: 'playgroup', label: 'Play Group', annualTuition: 7000, admissionFee: 0 },
  { id: 'nursery', label: 'Nursery', annualTuition: 10000, admissionFee: 0 },
  { id: 'jrkg', label: 'Jr. KG', annualTuition: 12000, admissionFee: 0 },
  { id: 'srkg', label: 'Sr. KG', annualTuition: 14000, admissionFee: 0 },
  { id: 'std1', label: '1st', annualTuition: 17000, admissionFee: 0 },
  { id: 'std2', label: '2nd', annualTuition: 18000, admissionFee: 4000 },
  { id: 'std3', label: '3rd', annualTuition: 27000, admissionFee: 4000 },
  { id: 'std4', label: '4th', annualTuition: 29000, admissionFee: 4000 },
  { id: 'std5', label: '5th', annualTuition: 31000, admissionFee: 4000 },
  { id: 'std6', label: '6th', annualTuition: 32000, admissionFee: 4000 },
  { id: 'std7', label: '7th', annualTuition: 33000, admissionFee: 4000 },
  { id: 'std8', label: '8th', annualTuition: 34000, admissionFee: 4000 },
  { id: 'std9', label: '9th', annualTuition: 35000, admissionFee: 4000 },
  { id: 'std10', label: '10th', annualTuition: 36000, admissionFee: 4000 },
]

/** Display order for Joy / office help (highest band first). */
export const scholarshipTiers = [
  { minPercent: 98, scholarshipPercent: 15, label: 'Galaxy Star', band: 'Above 98%' },
  { minPercent: 90, scholarshipPercent: 5, label: 'Galaxy Merit', band: '90% – 98%' },
]

export const maxScholarshipPercent = 15

export const admissionDiscounts = {
  siblingPercent: 10,
}

export function getScholarshipForScore(percent) {
  const score = Number(percent)
  if (Number.isNaN(score) || score < 90) {
    return { scholarshipPercent: 0, label: 'Standard Admission' }
  }
  if (score > 98) {
    return { scholarshipPercent: 15, label: 'Galaxy Star' }
  }
  return { scholarshipPercent: 5, label: 'Galaxy Merit' }
}

/** Monthly bus fee by road distance from school (km). Update rates here. */
export const busDistanceSlabs = [
  { maxKm: 3, monthlyFee: 1200, label: '0 – 3 km' },
  { maxKm: 6, monthlyFee: 1500, label: '3 – 6 km' },
  { maxKm: 10, monthlyFee: 1800, label: '6 – 10 km' },
  { maxKm: 15, monthlyFee: 2200, label: '10 – 15 km' },
  { maxKm: Infinity, monthlyFee: 2600, label: '15+ km' },
]

export function getBusFeeForDistance(distanceKm) {
  const slab = busDistanceSlabs.find((s) => distanceKm <= s.maxKm)
  return slab ?? busDistanceSlabs[busDistanceSlabs.length - 1]
}

export const busFeeOptions = {
  siblingDiscountPercent: 10,
  tripOptions: [
    {
      id: 'once',
      label: '1 Time',
      description: 'One-way — morning OR evening only',
      feePercent: 70,
    },
    {
      id: 'twice',
      label: '2 Time',
      description: 'Round trip — morning & evening',
      feePercent: 100,
    },
  ],
}

export const busServiceHighlights = [
  {
    icon: '📍',
    title: 'GPS Enabled',
    description: 'Real-time bus tracking for safer, accountable school transport.',
  },
  {
    icon: '🔧',
    title: 'Proper Maintenance',
    description: 'Regular servicing and safety checks on every school bus.',
  },
  {
    icon: '✨',
    title: 'Clean & Hygienic',
    description: 'Daily cleaning and hygiene standards maintained on all routes.',
  },
]

/**
 * Important bus rules. One list for the calculator, the WhatsApp quote and the parent PDF / print.
 * Keep each rule short; the fee increase stays first.
 */
export const busFeeRules = [
  'Fee increase: Rs. 200/- per month is added to the bus fee every year (each new June session).',
  'Only school-authorised buses are allowed. Outside / private buses are not permitted.',
  'Minimum bus service period is 6 months.',
  'Bus fee is paid in 3 installments per year (1st at the start of the bus service). Paying on this schedule is compulsory for the betterment of the service.',
  'Fee cycle is June to June. Diwali vacation fees apply and are already adjusted in the yearly fee.',
  'Pay ONLY through the official school QR code. Payment to any other QR, UPI ID, bank account or person is not valid. Keep the receipt / screenshot and transaction ID.',
  'Late fine: Rs. 100/- per month if the fee is not paid within that month. It will not be waived.',
  'Fees may change if petrol / diesel prices rise.',
  'Bus runs only on routes and areas decided by the school, as per availability.',
  'Follow the pickup and drop timings. The student must be ready at the pickup point on time; the bus will not wait.',
  'Route, pickup or drop changes must be requested at the school office and are subject to approval.',
]
