import { useCallback, useEffect, useRef, useState } from 'react'
import { isCloudSpeechEnabled } from '../utils/cloudSpeech'
import { fixSpeechText } from '../utils/speechVocabulary'
import { useCloudRecorder } from './useCloudRecorder'
import { useSpeechRecognition } from './useSpeechRecognition'

/**
 * One voice input hook for the whole app.
 *
 * - Cloud engine (when VITE_CLOUD_SPEECH=true): records the microphone and sends the audio to
 *   our transcriber. More accurate for Indian accents and names, works in any browser.
 * - Browser engine: the built-in Web Speech API (Chrome / Edge). Used when the cloud engine is
 *   switched off, not supported, or has failed.
 *
 * Words that engines commonly get wrong ("Chate English School") are repaired before the text
 * is handed to onTranscript.
 *
 * @param {object} options
 * @param {string} [options.lang] e.g. 'en-IN', 'hi-IN', 'mr-IN'
 * @param {boolean} [options.continuous] long dictation (several sentences)
 * @param {(text: string, isFinal: boolean) => void} options.onTranscript
 */
export function useVoiceCapture({ lang = 'en-IN', continuous = false, onTranscript }) {
  const [cloudFailed, setCloudFailed] = useState(false)
  const [notice, setNotice] = useState('')
  const onTranscriptRef = useRef(onTranscript)

  useEffect(() => {
    onTranscriptRef.current = onTranscript
  })

  const handleTranscript = useCallback((text, isFinal) => {
    onTranscriptRef.current?.(fixSpeechText(text), isFinal)
  }, [])

  const handleCloudFailure = useCallback(() => {
    setCloudFailed(true)
    setNotice('Cloud voice is not available, so the browser voice will be used. Tap the mic again.')
  }, [])

  const browser = useSpeechRecognition({ lang, continuous, onTranscript: handleTranscript })
  const cloud = useCloudRecorder({
    lang,
    continuous,
    onTranscript: handleTranscript,
    onFailure: handleCloudFailure,
  })

  const useCloud = isCloudSpeechEnabled() && cloud.supported && !cloudFailed
  const active = useCloud ? cloud : browser

  const start = () => {
    setNotice('')
    active.start()
  }

  return {
    engine: useCloud ? 'cloud' : 'browser',
    supported: useCloud || browser.supported,
    listening: active.listening,
    processing: active.processing,
    error: active.error || notice,
    start,
    stop: active.stop,
  }
}
