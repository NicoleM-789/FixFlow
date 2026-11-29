// src/Mic.jsx
import { useState, useRef, useEffect } from 'react'
import './mic.css'
import { Icon } from './icons.jsx'

export default function Mic({ onText, lang = 'en-IN', label = 'Dictate' }) {
  const [on, setOn] = useState(false)
  const rec = useRef(null)
  const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)

  useEffect(() => () => rec.current && rec.current.abort(), [])

  if (!SR) return null // hidden on browsers without speech support

  function toggle() {
    if (on) {
      rec.current.stop()
      return
    }
    const r = new SR()
    r.lang = lang
    r.interimResults = false
    r.onresult = (e) => onText(e.results[0][0].transcript)
    r.onend = () => setOn(false)
    r.onerror = () => setOn(false)
    rec.current = r
    r.start()
    setOn(true)
  }

  return (
    <button type="button" className={on ? 'mic-btn is-on' : 'mic-btn'} onClick={toggle} aria-pressed={on}>
      <Icon name={on ? 'stop' : 'mic'} size={18} />
      {on ? 'Listening… tap to stop' : label}
    </button>
  )
}