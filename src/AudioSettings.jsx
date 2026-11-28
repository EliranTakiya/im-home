import { useEffect, useState } from 'react'
import { audioManager } from './audioManager.js'
import './AudioSettings.css'

function Toggle({ label, checked, onChange }) {
  return <label className="audio-toggle-row"><span>{label}</span><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} /><i aria-hidden="true" /></label>
}

function VolumeControl({ label, value, onChange }) {
  return <label className="audio-volume-row"><span>{label}</span><output>{Math.round(value * 100)}%</output><input type="range" min="0" max="1" step="0.01" value={value} onChange={(event) => onChange(Number(event.target.value))} /></label>
}

export default function AudioSettings({ onClose }) {
  const [preferences, setPreferences] = useState(() => audioManager.getPreferences())

  useEffect(() => audioManager.subscribe(setPreferences), [])
  useEffect(() => {
    const closeOnEscape = (event) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  return <div className="audio-settings-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section className="audio-settings-dialog" role="dialog" aria-modal="true" aria-labelledby="audio-settings-title" dir="rtl">
      <header><div><span>העדפות משחק</span><h2 id="audio-settings-title">הגדרות שמע</h2></div><button type="button" className="audio-settings-close" onClick={onClose} aria-label="סגירת הגדרות שמע">×</button></header>
      <div className="audio-settings-body">
        <Toggle label="מוזיקת רקע" checked={preferences.musicEnabled} onChange={(musicEnabled) => audioManager.setPreferences({ musicEnabled })} />
        <VolumeControl label="עוצמת מוזיקה" value={preferences.musicVolume} onChange={(musicVolume) => audioManager.setPreferences({ musicVolume })} />
        <Toggle label="אפקטים קוליים" checked={preferences.effectsEnabled} onChange={(effectsEnabled) => audioManager.setPreferences({ effectsEnabled })} />
        <VolumeControl label="עוצמת אפקטים" value={preferences.effectsVolume} onChange={(effectsVolume) => audioManager.setPreferences({ effectsVolume })} />
        <p className="audio-settings-note">מוזיקת הרקע תופעל לאחר חיבור קובצי פסקול מורשים. אפקטי הממשק זמינים כעת.</p>
      </div>
      <footer><button type="button" className="audio-settings-restore" onClick={() => audioManager.restoreDefaults()}>שחזור הגדרות ברירת מחדל</button><button type="button" className="audio-settings-done" onClick={onClose}>סיום</button></footer>
    </section>
  </div>
}
