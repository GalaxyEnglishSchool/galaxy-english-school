import { useVoiceCapture } from '../../hooks/useVoiceCapture'
import './VoiceInput.css'

/** "rahul kumar" -> "Rahul Kumar" (only raises the first letter, so "D'Souza" is kept). */
function toNameCase(text) {
  return text.replace(/\S+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1))
}

function formatSpoken(text, kind) {
  const cleaned = text.replace(/[.,]+$/, '').trim()
  return kind === 'name' ? toNameCase(cleaned) : cleaned
}

/**
 * Text input with a microphone button for dictation.
 *
 * Tapping the mic clears the old value first; what the user says becomes the new value.
 * - kind="name"    : the spoken text is capitalised
 * - kind="address" : the spoken text is used as said
 * Falls back to a plain input when the browser has no speech recognition.
 *
 * @param {object} props
 * @param {string} props.value
 * @param {(value: string) => void} props.onValueChange
 * @param {'name' | 'address'} [props.kind]
 * @param {string} [props.lang] speech language, default English (India)
 * @param {string} props.voiceLabel what is being dictated, used for the button label
 * @param {(value: string) => void} [props.onVoiceDone] called once with the final spoken text
 */
export default function VoiceInput({
  value,
  onValueChange,
  onVoiceDone,
  kind = 'name',
  lang = 'en-IN',
  voiceLabel,
  className = '',
  ...inputProps
}) {
  const { supported, listening, processing, error, start, stop } = useVoiceCapture({
    lang,
    onTranscript: (text, isFinal) => {
      if (!text) return
      const spoken = formatSpoken(text, kind)
      onValueChange(spoken)
      if (isFinal) onVoiceDone?.(spoken)
    },
  })

  const toggleListening = () => {
    if (listening) {
      stop()
      return
    }
    onValueChange('') // start fresh: the old value is cleared
    start()
  }

  return (
    <span className="voice-input">
      <input
        {...inputProps}
        className={`${className} voice-input__field`.trim()}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
      />
      {supported && (
        <button
          type="button"
          className={`voice-input__btn${listening ? ' voice-input__btn--listening' : ''}`}
          onClick={toggleListening}
          disabled={processing}
          aria-pressed={listening}
          aria-label={listening ? `Stop voice input for ${voiceLabel}` : `Speak ${voiceLabel}`}
          title={listening ? 'Listening... tap to stop' : 'Tap and speak'}
        >
          <span aria-hidden="true">{listening ? '⏹' : '🎤'}</span>
        </button>
      )}
      {listening && (
        <span className="voice-input__status" role="status">
          Listening... speak now
        </span>
      )}
      {processing && (
        <span className="voice-input__status voice-input__status--busy" role="status">
          Understanding what you said...
        </span>
      )}
      {error && (
        <span className="voice-input__error" role="alert">
          {error}
        </span>
      )}
    </span>
  )
}
