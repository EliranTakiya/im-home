import {readDisplay,applyDisplay} from './display.js'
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
  const [display,setDisplay]=useState(readDisplay)
  const [side,setSide]=useState(()=>{try{return localStorage.getItem('manor-pad-side')==='left'?'left':'right'}catch{return 'right'}})
  const [warning,warn]=useState(false)
  function change(key,value){
    const next={...display,[key]:value}
    setDisplay(next)
    applyDisplay(next)
    try{localStorage.setItem('home-display-v1',JSON.stringify(next))}catch{warn(true)}
  }
  const [preferences, setPreferences] = useState(() => audioManager.getPreferences())

  useEffect(() => audioManager.subscribe(setPreferences), [])
  useEffect(() => {
    const closeOnEscape = (event) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  return <div className="audio-settings-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section className="audio-settings-dialog" role="dialog" aria-modal="true" aria-labelledby="audio-settings-title" dir="rtl">
      <header><div><span>העדפות משחק</span><h2 id="audio-settings-title">הגדרות המשחק</h2></div><button type="button" className="audio-settings-close" onClick={onClose} aria-label="סגירת הגדרות שמע">×</button></header>
      <div className="audio-settings-body">
        <h3>צלילים ומוזיקה</h3>
        <Toggle label="מוזיקת רקע" checked={preferences.musicEnabled} onChange={(musicEnabled) => audioManager.setPreferences({ musicEnabled })} />
        <VolumeControl label="עוצמת מוזיקה" value={preferences.musicVolume} onChange={(musicVolume) => audioManager.setPreferences({ musicVolume })} />
        <Toggle label="אפקטים קוליים" checked={preferences.effectsEnabled} onChange={(effectsEnabled) => audioManager.setPreferences({ effectsEnabled })} />
        <VolumeControl label="עוצמת אפקטים" value={preferences.effectsVolume} onChange={(effectsVolume) => audioManager.setPreferences({ effectsVolume })} />
        <h3>תצוגה ונגישות</h3>
        <Toggle label="חיסכון באפקטים ב־2.5D" checked={!!display.eco} onChange={v=>change('eco',v)}/>
        <Toggle label="צמצום אנימציות הממשק" checked={!!display.calm} onChange={v=>change('calm',v)}/>
        <Toggle label="ניגודיות מוגברת" checked={!!display.contrast} onChange={v=>change('contrast',v)}/>
        <label className="audio-toggle-row">מיקום המצפן ב־2.5D בביקור הבא<select value={side} onChange={e=>{
          try{localStorage.setItem('manor-pad-side',e.target.value);setSide(e.target.value)}catch{warn(true)}
        }}><option value="right">ימין</option><option value="left">שמאל</option></select></label>
        {warning&&<p role="alert">הדפדפן לא אפשר שמירה של ההעדפה.</p>}
      </div>
      <footer><button type="button" className="audio-settings-restore" onClick={() => audioManager.restoreDefaults()}>איפוס שמע</button><button type="button" className="audio-settings-done" onClick={onClose}>סיום</button></footer>
    </section>
  </div>
}
