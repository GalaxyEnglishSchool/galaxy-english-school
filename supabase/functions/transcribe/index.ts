// Supabase Edge Function: speech to text for the Office voice input.
//
// The browser records the microphone and POSTs the audio here. We forward it to OpenAI's
// transcription API, which understands Indian-accented English (the app sends language=en), and return
// { text }. The OpenAI key lives only in a Supabase secret and never reaches the browser.
//
// Deploy:  supabase functions deploy transcribe --no-verify-jwt
// Secrets: supabase secrets set OPENAI_API_KEY=sk-... ALLOWED_ORIGINS=https://<your-site>,http://localhost:5173
// See supabase/README.md ("Voice input").

const MAX_AUDIO_BYTES = 8 * 1024 * 1024 // about 90 seconds of speech
const SUPPORTED_LANGUAGES = new Set(['en', 'hi', 'mr', 'gu', 'bn', 'ta', 'te', 'kn', 'ml', 'pa', 'ur'])

function corsHeaders(origin: string | null) {
  return {
    'Access-Control-Allow-Origin': origin ?? '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}

function json(body: unknown, status: number, origin: string | null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (request) => {
  const origin = request.headers.get('origin')

  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders(origin) })
  }
  if (request.method !== 'POST') {
    return json({ error: 'Use POST.' }, 405, origin)
  }

  // Only our own website may use this function (stops casual use of our OpenAI credit).
  const allowedOrigins = (Deno.env.get('ALLOWED_ORIGINS') ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
  if (allowedOrigins.length > 0 && (!origin || !allowedOrigins.includes(origin))) {
    return json({ error: 'This website is not allowed to use voice input.' }, 403, origin)
  }

  const apiKey = Deno.env.get('OPENAI_API_KEY')
  if (!apiKey) {
    return json({ error: 'Voice service is not configured (missing OPENAI_API_KEY).' }, 500, origin)
  }

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return json({ error: 'Send the audio as multipart form data.' }, 400, origin)
  }

  const audio = form.get('audio')
  if (!(audio instanceof File) || audio.size === 0) {
    return json({ error: 'No audio received.' }, 400, origin)
  }
  if (audio.size > MAX_AUDIO_BYTES) {
    return json({ error: 'Recording is too long. Please speak for under a minute.' }, 413, origin)
  }

  const language = String(form.get('language') ?? '').toLowerCase()
  const prompt = String(form.get('prompt') ?? '').slice(0, 800)

  const upstream = new FormData()
  upstream.append('file', audio, audio.name || 'speech.webm')
  upstream.append('model', Deno.env.get('SPEECH_MODEL') ?? 'gpt-4o-transcribe')
  upstream.append('response_format', 'json')
  if (SUPPORTED_LANGUAGES.has(language)) upstream.append('language', language)
  if (prompt) upstream.append('prompt', prompt) // vocabulary hint: school name, Indian names, places

  let response: Response
  try {
    response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: upstream,
    })
  } catch {
    return json({ error: 'Could not reach the speech service.' }, 502, origin)
  }

  if (!response.ok) {
    console.error('transcription failed', response.status, await response.text())
    return json({ error: 'The speech service could not transcribe this recording.' }, 502, origin)
  }

  const data = await response.json()
  return json({ text: String(data.text ?? '').trim() }, 200, origin)
})
