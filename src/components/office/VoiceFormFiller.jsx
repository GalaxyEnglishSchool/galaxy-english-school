import { useState } from 'react'
import { useVoiceCapture } from '../../hooks/useVoiceCapture'
import { parseAdmissionSpeech } from '../../utils/parseAdmissionSpeech'
import './VoiceFormFiller.css'

const LANGUAGE = 'en-IN' // Indian English

const EXAMPLE =
  'Student name is Yash Dilip Kadam. Date of birth 15/06/2001. Applying for second standard. '
  + 'Parent name is Dilip Kadam. WhatsApp number 9876543210.'

/**
 * One microphone for the whole "Student & parent details" form.
 * The user says all the details in one go and the matching fields are filled in.
 *
 * @param {{ onFill: (fields: object) => void, onStart?: () => void }} props
 *        onStart is called when the mic is tapped, so the form can clear the old details first
 *        onFill receives only the fields that were understood, keyed like the form state
 *        (name, dob, gradeId, parentName, parentPhone)
 */
export default function VoiceFormFiller({ onFill, onStart }) {
  const [heard, setHeard] = useState('')
  const [result, setResult] = useState(null)

  const { supported, listening, processing, error, start, stop } = useVoiceCapture({
    lang: LANGUAGE,
    continuous: true,
    onTranscript: (text) => {
      setHeard(text)
      // Fill the form while the user is still speaking.
      const parsed = parseAdmissionSpeech(text)
      setResult(parsed)
      if (Object.keys(parsed.fields).length) onFill(parsed.fields)
    },
  })

  if (!supported) return null

  const toggle = () => {
    if (listening) {
      stop()
      return
    }
    setHeard('')
    setResult(null)
    onStart?.()
    start()
  }

  return (
    <section className="voice-filler" aria-label="Fill the form by voice">
      <div className="voice-filler__controls">
        <button
          type="button"
          className={`voice-filler__mic${listening ? ' voice-filler__mic--listening' : ''}`}
          onClick={toggle}
          disabled={processing}
          aria-pressed={listening}
        >
          <span aria-hidden="true">{listening ? '⏹' : '🎤'}</span>
          {listening ? 'Stop and fill' : 'Speak all details'}
        </button>
      </div>

      {!listening && !processing && !heard && (
        <p className="voice-filler__hint">
          Tap the mic and say everything in one go, for example: <em>&ldquo;{EXAMPLE}&rdquo;</em>
        </p>
      )}

      {listening && (
        <p className="voice-filler__status" role="status">
          Listening... say the details, then tap <strong>Stop and fill</strong>.
        </p>
      )}
      {processing && (
        <p className="voice-filler__status" role="status">Understanding what you said...</p>
      )}

      {heard && (
        <p className="voice-filler__heard">
          <span className="voice-filler__heard-label">Heard:</span> {heard}
        </p>
      )}

      {result && result.filled.length > 0 && (
        <ul className="voice-filler__filled" aria-label="Fields filled by voice">
          {result.filled.map((item) => (
            <li key={item.key}>
              <span aria-hidden="true">✓</span> {item.label}: <strong>{item.value}</strong>
            </li>
          ))}
        </ul>
      )}

      {!listening && result?.warnings.map((warning) => (
        <p key={warning} className="voice-filler__warning">{warning}</p>
      ))}

      {error && <p className="voice-filler__error" role="alert">{error}</p>}
    </section>
  )
}
