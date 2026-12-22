/**
 * School specific words for speech recognition.
 *
 * - SPEECH_PROMPT is sent to the cloud transcriber so it expects these words.
 * - fixSpeechText() repairs words that speech engines commonly get wrong.
 */

export const SPEECH_PROMPT = [
  'Galaxy English School, Chhatrapati Sambhajinagar, Maharashtra.',
  'Admission details: student name, date of birth, applying for standard, parent or guardian name, WhatsApp number.',
  'Indian names and places: Yash Dilip Kadam, Patil, Deshmukh, Jadhav, Shinde, Pawar, Gaikwad, Kulkarni,',
  'Sambhajinagar, Aurangabad, CIDCO, Garkheda, Jalna Road, Beed Bypass, MIT college.',
].join(' ')

const FIXES = [
  // "Chate English School", "Gelaxy Inglish Skool" ... -> Galaxy English School
  [
    /\b(?:galaxy|galexy|gelaxy|galaksi|galaxi|galacsy|gelaksi|galexi|chate|chat|chet|gate|gala)\s+(?:english|inglish|englis)\s+(?:school|skool|scool)\b/giu,
    'Galaxy English School',
  ],
  [/\b(?:what['’]?s\s?up|whats\s?up|watsapp|whatsap|what\s?sap)\b/giu, 'WhatsApp'],
  [/\b(?:chhatrapati|chatrapati|chhatrapathi)\s+sambhaji\s?nagar\b/giu, 'Chhatrapati Sambhajinagar'],
  [/\b(?:sambhaji|sambaji|sambhaji|shambhaji)\s?nagar\b/giu, 'Sambhajinagar'],
  [/\binglish\b/giu, 'English'],
]

/** @param {string} text */
export function fixSpeechText(text) {
  if (!text) return ''
  return FIXES.reduce((value, [pattern, replacement]) => value.replace(pattern, replacement), text)
}
