import { gradeFees } from '../data/admissionData.js'

/**
 * Turns a spoken sentence such as
 *   "Student name is Yash Dilip Kadam, date of birth 15/06/2001, applying for second standard,
 *    parent name is Dilip Kadam, WhatsApp number 9876543210"
 * into the fields of the admission details form.
 *
 * The text is split at keywords ("student name", "date of birth", ...) and the words between
 * two keywords become the value of the first one, so the fields can be spoken in any order.
 * Indian English only.
 */

const FIELD_LABELS = {
  name: 'Student name',
  dob: 'Date of birth',
  gradeId: 'Class',
  parentName: 'Parent / guardian name',
  parentPhone: 'WhatsApp number',
}

// "is", ":" ... that may follow a keyword and is not part of the value
const CONNECTOR = '\\s*(?:\\b(?:is|are|was)\\b|[:=-])?'

function compile(parts) {
  return new RegExp(`(?:${parts.join('|')})${CONNECTOR}`, 'giu')
}

const MARKER_PATTERNS = {
  name: [
    "\\b(?:student|child|pupil|kid|applicant|candidate)(?:['’]s)?\\s+(?:full\\s+)?name",
    '\\bname\\s+of\\s+(?:the\\s+)?(?:student|child|pupil|kid)',
    '\\b(?:his|her)\\s+(?:full\\s+)?name',
  ],
  parentName: [
    "\\b(?:(?:his|her|their)\\s+)?(?:parents?|guardian|father|mother|papa|mummy)(?:\\s*(?:or|and|/|slash)\\s*(?:guardian|parents?))?(?:['’]s)?\\s+(?:full\\s+)?name",
  ],
  parentPhone: [
    "\\b(?:(?:parents?|guardian|his|her|their|its|father|mother)(?:['’]s)?\\s+)*(?:whats\\s?app|what['’]s\\s?app|watsapp|mobile|phone|contact|cell)(?:\\s+(?:number|no\\.?|num))?",
  ],
  dob: [
    '\\bdate\\s+of\\s+birth',
    '\\bbirth\\s*date',
    '\\bbirthday',
    '\\bd\\.?\\s?o\\.?\\s?b\\b',
    '\\bborn\\s+on',
  ],
  gradeId: [
    '\\b(?:(?:he|she|they)\\s+(?:is|are)\\s+)?(?:applying|seeking\\s+admission|admission|admitted|joining|wants?\\s+to\\s+join)\\s*(?:for|in|to|into)?',
    '\\b(?:class|standard|grade)\\s+(?:is|:)',
  ],
}

const MARKERS = Object.fromEntries(
  Object.entries(MARKER_PATTERNS).map(([field, parts]) => [field, compile(parts)]),
)

// ---------------------------------------------------------------- helpers

function normalizeText(raw) {
  return String(raw ?? '').replace(/\s+/gu, ' ').trim()
}

function findMarkers(text) {
  const found = []
  for (const [field, pattern] of Object.entries(MARKERS)) {
    pattern.lastIndex = 0
    let match = pattern.exec(text)
    while (match) {
      found.push({ field, start: match.index, end: match.index + match[0].length })
      if (match[0].length === 0) pattern.lastIndex += 1
      match = pattern.exec(text)
    }
  }
  found.sort((a, b) => a.start - b.start || b.end - a.end)

  // Drop markers that overlap an earlier one, e.g. "parent's whatsapp number"
  const markers = []
  for (const marker of found) {
    const previous = markers[markers.length - 1]
    if (!previous || marker.start >= previous.end) markers.push(marker)
  }
  return markers
}

const FILLER_WORDS = 'and|then|also|so|now|next|he|she|they|his|her|their|its|is|are|the|of|number|no|parent(?:s|[\'’]s)?|guardian'
const TRAILING_FILLER = new RegExp(`(?:^|\\s)(?:${FILLER_WORDS})$`, 'iu')
const NARRATION = /[\s,.;]*\b(?:and\s+then|then|next|now\s+i|i\s+will(?:\s+say)?|i\s+say)\b.*$/isu

function trimFiller(value) {
  let out = value.trim()
  let previous
  do {
    previous = out
    out = out.replace(/[\s,.;:!?-]+$/u, '').replace(TRAILING_FILLER, '')
  } while (out !== previous)
  return out.replace(/^[\s,.;:!?-]+/u, '')
}

function toNameCase(text) {
  return text.replace(/\S+/gu, (word) => word.charAt(0).toUpperCase() + word.slice(1))
}

function cleanName(value) {
  let name = value.replace(NARRATION, '')
  // Cut at the end of a sentence, but not after an initial such as "D. K. Patil"
  name = name.replace(/(?<=\p{L}{2})[.!?;]\s.*$/su, '')
  name = trimFiller(name)
  name = name.replace(/[^\p{L}\p{M}\s.'’-]/gu, ' ').replace(/\s+/gu, ' ').trim()
  return toNameCase(name)
}

// ------------------------------------------------------------------- date

const MONTH_PATTERN =
  '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)'
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

function toIsoDate(day, month, year, now) {
  let fullYear = year
  if (year < 100) fullYear = year <= now.getFullYear() % 100 ? 2000 + year : 1900 + year
  let d = day
  let m = month
  if (m > 12 && d <= 12) [d, m] = [m, d] // said month first by mistake
  if (m < 1 || m > 12 || d < 1 || d > 31) return ''
  const date = new Date(fullYear, m - 1, d)
  const valid = date.getFullYear() === fullYear && date.getMonth() === m - 1 && date.getDate() === d
  if (!valid || date > now || fullYear < 1990) return ''
  return `${fullYear}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

// Spoken numbers: "fifteen", "twenty first", "two thousand two", "nineteen ninety nine"
const SMALL_NUMBERS = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19,
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9,
  tenth: 10, eleventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14, fifteenth: 15,
  sixteenth: 16, seventeenth: 17, eighteenth: 18, nineteenth: 19,
}
const TENS_NUMBERS = {
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  twentieth: 20, thirtieth: 30,
}
const NUMBER_WORD_LIST = [...Object.keys(SMALL_NUMBERS), ...Object.keys(TENS_NUMBERS), 'hundred', 'thousand']
const NUMBER_WORD = `(?:${NUMBER_WORD_LIST.join('|')})`
const NUMBER_RUN = new RegExp(`\\b${NUMBER_WORD}(?:\\s+(?:and\\s+)?${NUMBER_WORD})*\\b`, 'giu')

function spokenRunToNumbers(run) {
  const tokens = run.toLowerCase().split(/\s+/u).filter((token) => token !== 'and')

  if (tokens.includes('hundred') || tokens.includes('thousand')) {
    let total = 0
    let current = 0
    for (const token of tokens) {
      if (token === 'thousand') {
        total += (current || 1) * 1000
        current = 0
      } else if (token === 'hundred') {
        current = (current || 1) * 100
      } else {
        current += SMALL_NUMBERS[token] ?? TENS_NUMBERS[token]
      }
    }
    return String(total + current)
  }

  // "twenty one" is one number, "nineteen ninety nine" is two (a year)
  const chunks = []
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]
    const next = tokens[i + 1]
    if (token in TENS_NUMBERS && next && next in SMALL_NUMBERS && SMALL_NUMBERS[next] >= 1 && SMALL_NUMBERS[next] <= 9) {
      chunks.push(TENS_NUMBERS[token] + SMALL_NUMBERS[next])
      i += 1
    } else {
      chunks.push(SMALL_NUMBERS[token] ?? TENS_NUMBERS[token])
    }
  }
  if (chunks.length === 2 && [19, 20].includes(chunks[0]) && chunks[1] >= 10) {
    return String(chunks[0] * 100 + chunks[1])
  }
  return chunks.join(' ')
}

/** "15th of March, 2002" / "15 slash 6 slash 2002" / "fifteen june two thousand two" -> plain digits */
function normalizeDateText(value) {
  let text = String(value ?? '').toLowerCase()
  text = text
    .replace(/(?<=[a-z])-(?=[a-z])/gu, ' ') // twenty-first
    .replace(/\b(?:slash|stroke|dash|hyphen|minus|dot|point|period)\b/gu, ' / ')
    .replace(NUMBER_RUN, (run) => ` ${spokenRunToNumbers(run)} `)
  return text
    .replace(/(?<=\d)(?:st|nd|rd|th)\b/gu, '')
    .replace(/\b(?:of|the|on)\b/gu, ' ')
    .replace(/,/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
}

/**
 * Understands a date of birth said in almost any way and returns "YYYY-MM-DD" (or "").
 * 15/06/2002, 15-6-2002, 15.6.02, 15 6 2002, 15062002, 2002-06-15, 15 slash 6 slash 2002,
 * 15th of March 2002, March 15th 2002, fifteen june two thousand two ...
 * Day first (Indian style) is assumed for numbers.
 */
export function parseDob(value, now = new Date()) {
  const text = normalizeDateText(value)

  const yearFirst = text.match(/\b(\d{4})\s*[/.\-\s]\s*(\d{1,2})\s*[/.\-\s]\s*(\d{1,2})\b/u)
  if (yearFirst) return toIsoDate(Number(yearFirst[3]), Number(yearFirst[2]), Number(yearFirst[1]), now)

  const numeric = text.match(/\b(\d{1,2})\s*[/.\-\s]\s*(\d{1,2})\s*[/.\-\s]\s*(\d{4}|\d{2})\b/u)
  if (numeric) return toIsoDate(Number(numeric[1]), Number(numeric[2]), Number(numeric[3]), now)

  const compact = text.match(/\b(\d{2})(\d{2})(\d{4})\b/u)
  if (compact) return toIsoDate(Number(compact[1]), Number(compact[2]), Number(compact[3]), now)

  const dayFirst = text.match(new RegExp(`\\b(\\d{1,2})\\s*[/.\\-\\s]?\\s*${MONTH_PATTERN}\\s*[/.\\-\\s]?\\s*(\\d{4}|\\d{2})\\b`, 'iu'))
  if (dayFirst) {
    const month = MONTHS.indexOf(dayFirst[2].slice(0, 3).toLowerCase()) + 1
    return toIsoDate(Number(dayFirst[1]), month, Number(dayFirst[3]), now)
  }

  const monthFirst = text.match(new RegExp(`\\b${MONTH_PATTERN}\\s*[/.\\-\\s]?\\s*(\\d{1,2})\\s*[/.\\-\\s]?\\s*(\\d{4}|\\d{2})\\b`, 'iu'))
  if (monthFirst) {
    const month = MONTHS.indexOf(monthFirst[1].slice(0, 3).toLowerCase()) + 1
    return toIsoDate(Number(monthFirst[2]), month, Number(monthFirst[3]), now)
  }
  return ''
}

// ------------------------------------------------------------------ class

const NUMBER_WORDS = {
  first: 1, '1st': 1, one: 1,
  second: 2, '2nd': 2, two: 2,
  third: 3, '3rd': 3, three: 3,
  fourth: 4, '4th': 4, four: 4,
  fifth: 5, '5th': 5, five: 5,
  sixth: 6, '6th': 6, six: 6,
  seventh: 7, '7th': 7, seven: 7,
  eighth: 8, '8th': 8, eight: 8,
  ninth: 9, '9th': 9, nine: 9,
  tenth: 10, '10th': 10, ten: 10,
}

export function parseGradeId(value) {
  const text = String(value ?? '').toLowerCase()

  if (/\bplay\s*(?:group|school)\b|\bpre\s*-?\s*(?:primary|school)\b|\bpg\b/u.test(text)) return 'playgroup'
  if (/\bnursery\b/u.test(text)) return 'nursery'
  if (/\b(?:junior|jr|lower|l)\.?\s*-?\s*k\.?\s*g\b/u.test(text)) return 'jrkg'
  if (/\b(?:senior|sr|upper|u)\.?\s*-?\s*k\.?\s*g\b/u.test(text)) return 'srkg'

  const tokens = text.match(/[\p{L}\p{M}]+|\d+(?:st|nd|rd|th)?/gu) ?? []
  for (const token of tokens) {
    let number = NUMBER_WORDS[token]
    if (!number && /^\d+$/u.test(token)) number = Number(token)
    if (number >= 1 && number <= 10) return `std${number}`
  }
  return ''
}

// ------------------------------------------------------------------ phone

const DIGIT_WORDS = {
  zero: '0', one: '1', two: '2', three: '3', four: '4',
  five: '5', six: '6', seven: '7', eight: '8', nine: '9',
}
const REPEAT_WORDS = { double: 2, triple: 3 }

export function parsePhone(value) {
  const tokens = String(value ?? '').toLowerCase().match(/[a-z]+|\d+/gu) ?? []
  let digits = ''
  let repeat = 1
  for (const token of tokens) {
    if (REPEAT_WORDS[token]) {
      repeat = REPEAT_WORDS[token]
    } else if (/^\d+$/u.test(token)) {
      digits += token
      repeat = 1
    } else if (DIGIT_WORDS[token]) {
      digits += DIGIT_WORDS[token].repeat(repeat)
      repeat = 1
    }
  }
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2)
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1)
  if (digits.length > 10) digits = digits.slice(-10)
  return digits
}

// ------------------------------------------------------------------- main

/**
 * @param {string} rawText what the user said
 * @param {Date} [now]
 * @returns {{
 *   fields: Partial<{ name: string, dob: string, gradeId: string, parentName: string, parentPhone: string }>,
 *   filled: { key: string, label: string, value: string }[],
 *   warnings: string[],
 * }}
 */
export function parseAdmissionSpeech(rawText, now = new Date()) {
  const text = normalizeText(rawText)
  const result = { fields: {}, filled: [], warnings: [] }
  if (!text) return result

  const markers = findMarkers(text)
  const slices = {}
  markers.forEach((marker, index) => {
    const next = markers[index + 1]
    const value = text.slice(marker.end, next ? next.start : text.length)
    if (value.trim()) slices[marker.field] = value // a later correction wins
  })

  if (slices.name) {
    const name = cleanName(slices.name)
    if (name) result.fields.name = name
  }

  if (slices.parentName) {
    const parentName = cleanName(slices.parentName)
    if (parentName) result.fields.parentName = parentName
  }

  if (slices.dob) {
    const dob = parseDob(slices.dob, now)
    if (dob) result.fields.dob = dob
    else result.warnings.push('Could not understand the date of birth. Say it like 15/06/2001.')
  }

  // The class may also be said without a keyword, e.g. "he is in second standard"
  let gradeText = slices.gradeId ?? ''
  if (!gradeText) {
    const loose = [...text.matchAll(/(\S+)\s+(?:standard|std|class|grade)\b|\b(?:standard|std|class|grade)\s+(\S+)/giu)]
    gradeText = loose.map((match) => match[1] ?? match[2]).join(' ')
  }
  if (gradeText) {
    const gradeId = parseGradeId(gradeText)
    if (gradeId) result.fields.gradeId = gradeId
    else if (slices.gradeId) result.warnings.push('Could not understand the class. Say it like "second standard".')
  }

  if (slices.parentPhone) {
    const phone = parsePhone(slices.parentPhone)
    if (phone) {
      result.fields.parentPhone = phone
      if (phone.length !== 10) {
        result.warnings.push(`The WhatsApp number has ${phone.length} digits, it should have 10.`)
      }
    }
  }

  for (const [key, value] of Object.entries(result.fields)) {
    const display = key === 'gradeId' ? gradeFees.find((grade) => grade.id === value)?.label ?? value : value
    result.filled.push({ key, label: FIELD_LABELS[key], value: display })
  }

  if (!markers.length) {
    result.warnings.push(
      'No field names heard. Say for example "Student name is ...", "Date of birth ...", "Parent name is ...".',
    )
  }
  return result
}
