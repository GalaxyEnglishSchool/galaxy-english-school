import { useCallback, useEffect, useRef, useState } from 'react'

const ERROR_MESSAGES = {
  'not-allowed': 'Microphone is blocked. Allow it in the browser address bar and try again.',
  'service-not-allowed': 'Microphone is blocked. Allow it in the browser address bar and try again.',
  'no-speech': "Didn't hear anything. Tap the mic and try again.",
  'audio-capture': 'No microphone found.',
  network:
    "The browser's speech service could not be reached. Use Google Chrome or Microsoft Edge (not Brave), "
    + 'and make sure your network or VPN does not block it. You can still type.',
}

function getRecognitionConstructor() {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition || window.webkitSpeechRecognition || null
}

/**
 * Thin wrapper around the browser Web Speech API (speech to text).
 *
 * @param {object} options
 * @param {string} [options.lang] BCP-47 language, e.g. 'en-IN' or 'mr-IN'
 * @param {boolean} [options.continuous] keep listening through pauses until stop() is called
 * @param {(text: string, isFinal: boolean) => void} options.onTranscript
 *        receives everything said since start(), updated while the user speaks
 */
export function useSpeechRecognition({ lang = 'en-IN', continuous = false, onTranscript }) {
  const [listening, setListening] = useState(false)
  const [error, setError] = useState('')
  const recognitionRef = useRef(null)
  const onTranscriptRef = useRef(onTranscript)
  const startSessionRef = useRef(() => {})
  const wantListeningRef = useRef(false)
  const committedRef = useRef('') // text from earlier sessions (the browser ends a session after a long pause)
  const latestTextRef = useRef('')
  const supported = Boolean(getRecognitionConstructor())

  useEffect(() => {
    onTranscriptRef.current = onTranscript
  })

  const startSession = useCallback(() => {
    const Recognition = getRecognitionConstructor()
    if (!Recognition) return

    recognitionRef.current?.abort()

    const recognition = new Recognition()
    recognition.lang = lang
    recognition.interimResults = true
    recognition.continuous = continuous
    recognition.maxAlternatives = 1

    // Used to explain a session that ends without any text and without an error
    // (usually the wrong or a silent microphone is selected).
    let audioStarted = false
    let speechHeard = false
    let gotResult = false

    recognition.onstart = () => {
      setError('')
      setListening(true)
    }

    recognition.onaudiostart = () => {
      audioStarted = true
    }

    recognition.onspeechstart = () => {
      speechHeard = true
    }

    recognition.onresult = (event) => {
      gotResult = true
      let sessionText = ''
      for (let i = 0; i < event.results.length; i += 1) {
        sessionText += event.results[i][0].transcript
      }
      const full = [committedRef.current, sessionText.trim()].filter(Boolean).join(' ')
      latestTextRef.current = full
      const isFinal = event.results[event.results.length - 1].isFinal
      onTranscriptRef.current?.(full, isFinal)
    }

    let errored = false

    recognition.onerror = (event) => {
      if (event.error === 'aborted') return
      if (continuous && event.error === 'no-speech') return // just a pause, onend restarts
      errored = true
      wantListeningRef.current = false
      setError(ERROR_MESSAGES[event.error] || 'Voice input failed. Please try again.')
    }

    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return
      recognitionRef.current = null
      if (continuous && wantListeningRef.current) {
        committedRef.current = latestTextRef.current
        startSessionRef.current()
        return
      }
      wantListeningRef.current = false
      setListening(false)
      if (!gotResult && !errored) {
        setError(
          audioStarted && !speechHeard
            ? 'The microphone is on but hears no sound. Check that the right microphone is selected '
              + '(lock icon in the address bar > Site settings > Microphone) and that it is not muted in Windows.'
            : audioStarted
              ? "Could not understand the speech. Speak clearly and tap the mic again."
              : 'The microphone could not start. Allow the microphone for this site and tap the mic again.',
        )
      }
    }

    recognitionRef.current = recognition
    try {
      recognition.start()
    } catch {
      wantListeningRef.current = false
      setListening(false)
    }
  }, [lang, continuous])

  useEffect(() => {
    startSessionRef.current = startSession
  }, [startSession])

  const start = useCallback(() => {
    committedRef.current = ''
    latestTextRef.current = ''
    wantListeningRef.current = true
    setError('')
    startSession()
  }, [startSession])

  const stop = useCallback(() => {
    wantListeningRef.current = false
    recognitionRef.current?.stop()
  }, [])

  // Stop the microphone when the component goes away.
  useEffect(
    () => () => {
      wantListeningRef.current = false
      recognitionRef.current?.abort()
    },
    [],
  )

  return { supported, listening, processing: false, error, start, stop }
}
