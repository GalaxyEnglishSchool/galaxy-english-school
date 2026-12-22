import { useCallback, useEffect, useRef, useState } from 'react'
import { SPEECH_PROMPT } from '../utils/speechVocabulary'
import { transcribeAudio } from '../utils/cloudSpeech'

const VOICE_LEVEL = 0.02 // 0..1, above this counts as someone speaking
const SILENCE_STOP_MS = 1600 // short fields: stop this long after the user went quiet
const LONG_SILENCE_STOP_MS = 12000 // form dictation: only stop after a really long pause
const NO_SPEECH_STOP_MS = 8000 // nothing said at all
const MAX_MS = { short: 20000, long: 90000 }

function pickMimeType() {
  if (typeof MediaRecorder === 'undefined') return ''
  return ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((type) => MediaRecorder.isTypeSupported(type)) ?? ''
}

/**
 * Records the microphone and sends the audio to the cloud transcriber when it stops.
 * Same shape as useSpeechRecognition so the two can be swapped.
 *
 * @param {object} options
 * @param {string} [options.lang]
 * @param {boolean} [options.continuous] long dictation: does not stop on short pauses
 * @param {(text: string, isFinal: boolean) => void} options.onTranscript
 * @param {(error: Error) => void} [options.onFailure] the cloud service could not be used
 */
export function useCloudRecorder({ lang = 'en-IN', continuous = false, onTranscript, onFailure }) {
  const [status, setStatus] = useState('idle') // idle | listening | processing
  const [error, setError] = useState('')
  const recorderRef = useRef(null)
  const resourcesRef = useRef({ stream: null, audioContext: null, timer: null })
  const onTranscriptRef = useRef(onTranscript)
  const onFailureRef = useRef(onFailure)
  const mountedRef = useRef(true)

  const supported =
    typeof navigator !== 'undefined'
    && Boolean(navigator.mediaDevices?.getUserMedia)
    && typeof window !== 'undefined'
    && typeof window.MediaRecorder !== 'undefined'

  useEffect(() => {
    onTranscriptRef.current = onTranscript
    onFailureRef.current = onFailure
  })

  const releaseMicrophone = useCallback(() => {
    const resources = resourcesRef.current
    window.clearInterval(resources.timer)
    resources.stream?.getTracks().forEach((track) => track.stop())
    resources.audioContext?.close().catch(() => {})
    resourcesRef.current = { stream: null, audioContext: null, timer: null }
  }, [])

  const stop = useCallback(() => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop()
  }, [])

  const start = useCallback(async () => {
    setError('')

    let stream
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, noiseSuppression: true, echoCancellation: true },
      })
    } catch (err) {
      setError(
        err?.name === 'NotFoundError'
          ? 'No microphone found.'
          : 'Microphone is blocked. Allow it in the browser address bar and try again.',
      )
      return
    }

    const mimeType = pickMimeType()
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
    const chunks = []
    let heardSpeech = false
    const startedAt = Date.now()
    let lastVoiceAt = startedAt

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data)
    }

    recorder.onstop = async () => {
      releaseMicrophone()
      recorderRef.current = null
      if (!mountedRef.current) return

      const audio = new Blob(chunks, { type: recorder.mimeType || mimeType || 'audio/webm' })
      if (!heardSpeech || audio.size < 1500) {
        setStatus('idle')
        setError("Didn't hear anything. Tap the mic and try again.")
        return
      }

      setStatus('processing')
      try {
        const text = await transcribeAudio(audio, { lang, prompt: SPEECH_PROMPT })
        if (!mountedRef.current) return
        if (text) onTranscriptRef.current?.(text, true)
        else setError("Didn't catch that. Please try again.")
      } catch (err) {
        if (!mountedRef.current) return
        setError(err.message || 'Voice input failed. Please try again.')
        onFailureRef.current?.(err)
      }
      setStatus('idle')
    }

    // Watch the microphone level so recording can stop by itself after the user goes quiet.
    let analyser = null
    let samples = null
    let audioContext = null
    try {
      audioContext = new (window.AudioContext || window.webkitAudioContext)()
      analyser = audioContext.createAnalyser()
      analyser.fftSize = 1024
      audioContext.createMediaStreamSource(stream).connect(analyser)
      samples = new Uint8Array(analyser.fftSize)
    } catch {
      heardSpeech = true // cannot measure, so never discard the recording
    }

    const maxMs = continuous ? MAX_MS.long : MAX_MS.short
    const silenceMs = continuous ? LONG_SILENCE_STOP_MS : SILENCE_STOP_MS
    const timer = window.setInterval(() => {
      const now = Date.now()
      if (analyser) {
        analyser.getByteTimeDomainData(samples)
        let peak = 0
        for (const sample of samples) peak = Math.max(peak, Math.abs(sample - 128) / 128)
        if (peak > VOICE_LEVEL) {
          heardSpeech = true
          lastVoiceAt = now
        }
      }
      const quietFor = now - lastVoiceAt
      if (
        now - startedAt > maxMs
        || (heardSpeech && quietFor > silenceMs)
        || (!heardSpeech && now - startedAt > NO_SPEECH_STOP_MS)
      ) {
        stop()
      }
    }, 100)

    resourcesRef.current = { stream, audioContext, timer }
    recorderRef.current = recorder
    recorder.start()
    setStatus('listening')
  }, [continuous, lang, releaseMicrophone, stop])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (recorderRef.current?.state === 'recording') recorderRef.current.stop()
      releaseMicrophone()
    }
  }, [releaseMicrophone])

  return {
    supported,
    listening: status === 'listening',
    processing: status === 'processing',
    error,
    start,
    stop,
  }
}
