// src/useSpeech.js
// Browser speech recognition (Chrome/Edge). Hinglish is NOT a real recognition language:
// we use English (India) or Hindi and let the AI step make sense of the result.

import { useState, useRef, useEffect, useCallback } from 'react'

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition

export const LANGUAGES = [
  { id: 'hindi', label: 'Hindi', code: 'hi-IN' },
  { id: 'english', label: 'English', code: 'en-IN' },
  { id: 'hinglish', label: 'Hinglish', code: 'en-IN' },
]

const ERROR_TEXT = {
  'not-allowed': 'Microphone access is blocked. Allow the microphone in your browser (lock icon near the address bar), or write your complaint instead.',
  'service-not-allowed': 'Microphone access is blocked. Allow the microphone in your browser, or write your complaint instead.',
  'no-speech': "We didn't hear anything. Tap Start listening and try again, or write your complaint instead.",
  'audio-capture': 'No microphone was found. Please check your device, or write your complaint instead.',
  network: 'Voice recognition needs an internet connection. Please check your network, or write your complaint instead.',
}

export function formatTimer(totalSeconds) {
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0')
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
}

export function useSpeech() {
  const [listening, setListening] = useState(false)
  const [transcript, setTranscriptState] = useState('')
  const [error, setError] = useState('')
  const [seconds, setSeconds] = useState(0)

  const recognitionRef = useRef(null)
  const transcriptRef = useRef('')
  const baseRef = useRef('') // text that was already there when listening started
  const heardRef = useRef(false)
  const failedRef = useRef(false)
  const timerRef = useRef(null)

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const setTranscript = useCallback((value) => {
    transcriptRef.current = value
    setTranscriptState(value)
  }, [])

  const start = useCallback(
    (languageCode) => {
      if (!Recognition) return

      // Stop any older session. Its events are ignored because it is no longer the current one.
      if (recognitionRef.current) recognitionRef.current.abort()

      const recognition = new Recognition()
      recognition.lang = languageCode
      recognition.continuous = true
      recognition.interimResults = true
      recognition.maxAlternatives = 1

      baseRef.current = transcriptRef.current.trim() ? transcriptRef.current.trim() + ' ' : ''
      heardRef.current = false
      failedRef.current = false
      setError('')
      setSeconds(0)

      recognition.onresult = (event) => {
        if (recognitionRef.current !== recognition) return
        let spoken = ''
        for (let i = 0; i < event.results.length; i++) {
          spoken += event.results[i][0].transcript
        }
        if (spoken.trim()) heardRef.current = true
        setTranscript(baseRef.current + spoken)
      }

      recognition.onerror = (event) => {
        if (recognitionRef.current !== recognition) return
        if (event.error === 'aborted') return
        failedRef.current = true
        setError(ERROR_TEXT[event.error] || `Voice recognition problem (${event.error}). Please write your complaint instead.`)
      }

      recognition.onend = () => {
        if (recognitionRef.current !== recognition) return
        recognitionRef.current = null
        stopTimer()
        setListening(false)
        if (!heardRef.current && !failedRef.current) setError(ERROR_TEXT['no-speech'])
      }

      recognitionRef.current = recognition
      try {
        recognition.start()
        setListening(true)
        stopTimer()
        timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000)
      } catch {
        recognitionRef.current = null
        setError('Could not start the microphone. Please try again, or write your complaint instead.')
      }
    },
    [setTranscript, stopTimer],
  )

  const stop = useCallback(() => {
    if (recognitionRef.current) recognitionRef.current.stop()
  }, [])

  const reset = useCallback(() => {
    const current = recognitionRef.current
    recognitionRef.current = null
    if (current) current.abort()
    stopTimer()
    setListening(false)
    setTranscript('')
    setError('')
    setSeconds(0)
  }, [setTranscript, stopTimer])

  // Turn the microphone off if the student leaves the screen.
  useEffect(() => {
    return () => {
      stopTimer()
      const current = recognitionRef.current
      recognitionRef.current = null
      if (current) current.abort()
    }
  }, [stopTimer])

  return { supported: Boolean(Recognition), listening, transcript, setTranscript, error, seconds, start, stop, reset }
}