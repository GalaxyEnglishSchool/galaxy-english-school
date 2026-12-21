/**
 * Cloud speech to text through the Supabase Edge Function in supabase/functions/transcribe.
 *
 * It is opt-in: set VITE_CLOUD_SPEECH=true (plus the Supabase URL and key) once the function is
 * deployed. Otherwise the app uses the browser's built-in speech recognition.
 */

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
const ENABLED = import.meta.env.VITE_CLOUD_SPEECH === 'true'

export function isCloudSpeechEnabled() {
  return ENABLED && Boolean(SUPABASE_URL && SUPABASE_KEY)
}

/** 'en-IN' -> 'en', 'mr-IN' -> 'mr' */
function toLanguageCode(lang) {
  return String(lang || '').split('-')[0].toLowerCase()
}

function fileExtension(mimeType) {
  if (mimeType.includes('mp4')) return 'm4a'
  if (mimeType.includes('ogg')) return 'ogg'
  if (mimeType.includes('wav')) return 'wav'
  return 'webm'
}

/**
 * @param {Blob} audio recorded audio
 * @param {{ lang?: string, prompt?: string }} [options]
 * @returns {Promise<string>} the transcribed text
 */
export async function transcribeAudio(audio, { lang, prompt } = {}) {
  const form = new FormData()
  form.append('audio', audio, `speech.${fileExtension(audio.type || '')}`)
  const language = toLanguageCode(lang)
  if (language) form.append('language', language)
  if (prompt) form.append('prompt', prompt)

  const response = await fetch(`${SUPABASE_URL}/functions/v1/transcribe`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
    body: form,
  })

  if (!response.ok) {
    let detail = ''
    try {
      detail = (await response.json()).error ?? ''
    } catch {
      // not JSON
    }
    throw new Error(detail || `Speech service error (${response.status}).`)
  }

  const data = await response.json()
  return String(data.text ?? '').trim()
}
