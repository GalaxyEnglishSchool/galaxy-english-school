// Purpose: manually check parseAdmissionSpeech() with sample sentences.
// Triggered by: user request to fill the admission details form by voice.
import { parseAdmissionSpeech } from '../src/utils/parseAdmissionSpeech.js'
import { fixSpeechText } from '../src/utils/speechVocabulary.js'

const samples = [
  // the user's own example, including the narration
  "student name is Yash Dilip Kadam, date of birth is 15/06/2001. Then I will say, he is applying for second standard. Then I will say his parent or guardian name is Dilip Nagarov Kadam. And its parent's WhatsApp number is 9 9 9 9 9 9 9",
  'Student name is Yash Dilip Kadam. Date of birth 15 June 2001. Applying for 2nd standard. Parent name is Dilip Kadam. WhatsApp number 98765 43210.',
  'parent / guardian name is suresh patil, student name anaya patil, dob 5th of march 2019, joining nursery, mobile number +91 98765 43210',
  'child name is rohan, birthday 03-11-18, applying for jr kg, father name is amit deshmukh, whatsapp number nine eight double seven six five four three two one',
  'विद्यार्थ्याचे नाव यश दिलीप कदम जन्मतारीख १५/०६/२००१ प्रवेश दुसरी वडिलांचे नाव दिलीप कदम व्हॉट्सअॅप नंबर ९८७६५४३२१०',
  'hello this has no keywords',
]

for (const sample of samples) {
  const { fields, warnings } = parseAdmissionSpeech(sample, new Date(2026, 11, 21))
  console.log('\nINPUT :', sample)
  console.log('FIELDS:', JSON.stringify(fields))
  if (warnings.length) console.log('WARN  :', warnings.join(' | '))
}

console.log('\nFIX   :', fixSpeechText('chate english school near what is up number sambaji nagar'))
