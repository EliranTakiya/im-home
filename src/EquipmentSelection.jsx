import Treasury from './Treasury.jsx'
import Seal from './Seal.jsx'
import {audioManager} from './audioManager.js'
import {ALL_TRAPS} from './traps.js'
import {loadChallengeProgress,challengeAchievementStats} from './challenges/progress.js'
import { useMemo, useState } from 'react'
import { EQUIPMENT_CATALOG, loadEquipmentStore, saveEquipmentStore, selectTools, validateToolSelection } from './equipment.js'
import { ActionFooter, GameShell, MessageLayer } from './GameShell.jsx'
import './EquipmentSelection.css'
import './PreparationUI.css'

export default function EquipmentSelection({ onStart, onCancel, stepLabel = 'שלב שני', continueLabel = 'שמירת התיק וכניסה לבית', startError = '' }) {
  const [wins]=useState(()=>challengeAchievementStats(loadChallengeProgress()).completedHouses)
  const [store, setStore] = useState(() => {
    const data=loadEquipmentStore()
    for(const tool of Object.values(EQUIPMENT_CATALOG)){
      if(tool.unlock && wins>=tool.unlock){
        data.upgrades[tool.id]=Math.max(data.upgrades[tool.id]??0,Math.min(tool.maxUpgradeLevel,Math.floor((wins-tool.unlock)/3)))
      }
    }
    return data
  })
  const [selected, setSelected] = useState(store.selectedToolIds)
  const [notice, setNotice] = useState('')
  const tools = useMemo(() => Object.values(EQUIPMENT_CATALOG), [])
  const equipmentFamilyNames = { electric: 'חשמל', gas: 'גז', floor: 'רצפה נופלת', door: 'דלתות' }
  const usedSpace = validateToolSelection(store, selected).usedSpace ?? 0
  function effectLabel(tool, level) {
    if(tool.impact.kind==='neutralize') return 'נטרול מלא · '+(1+level)+' שימושים'
    if(tool.impact.kind==='thaw') return 'קיצור ב־'+(1+level)+' תורות'
    if (tool.impact.kind === 'reduce-next-damage') return `הפחתת ${tool.impact.amount + level * 5} נזק בהפעלה אחת`
    if (tool.impact.kind === 'reduce-damage-per-turn') return `הפחתת ${tool.impact.amount + level * 5} נזק בכל תור חשיפה`
    if (tool.impact.kind === 'prevent-restart') return 'מונע חזרה לכניסה; העצירה נשארת'
    return `קיצור נעילה מתוזמנת ב־${tool.impact.turns + level} תורות`
  }

  function toggle(id) {
    const next = selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]
    const result = selectTools(store, next)
    if (!result.ok) { setNotice('הציוד חורג מקיבולת התיק. הסירו כלי או שדרגו את התיק.'); return }
    audioManager.playSound(selected.includes(id)?'close':'select')
    setSelected(result.store.selectedToolIds)
    setNotice('')
  }

  function start() {
    const result = selectTools(store, selected)
    if (!result.ok || !saveEquipmentStore(result.store)) { setNotice('לא ניתן לשמור את בחירת הציוד במכשיר.'); return }
    setStore(result.store)
    onStart(selected)
  }

  return <GameShell className="preparation-game-shell equipment-game-shell"><main className="equipment-selection" dir="rtl">
    <header><button onClick={onCancel}>← חזרה</button><div><span>הכנות לביקור · {stepLabel}</span><h1>תיק הכלים של האורח</h1></div><b>{usedSpace} / {store.backpackCapacity} מקום</b></header>
    <p className="equipment-intro">בחרו ציוד לפני הכניסה. הכלים והשימושים שלהם יישמרו בתוך הביקור, וניתן יהיה להפעיל אותם ידנית במפגש מתאים.</p>
    <div className="equipment-families" aria-label="משפחות הציוד"><Treasury/>{tools.map((tool) => <span key={tool.id}><i>{({ electric: '⚡', gas: '◉', floor: '▱', door: '▣' })[tool.compatibleTrapTypes[0]]??tool.icon}</i>{equipmentFamilyNames[tool.compatibleTrapTypes[0]]??ALL_TRAPS[tool.compatibleTrapTypes[0]].name}</span>)}</div>
    <section className="equipment-grid">{tools.map((tool) => {
      const chosen = selected.includes(tool.id)
      const level = store.upgrades[tool.id] ?? tool.upgradeLevel
      return <article key={tool.id} className={chosen ? 'equipment-card chosen' : 'equipment-card'}>
        <div className="equipment-card-top"><span>{wins<tool.unlock?"נעול · ":"זמין · "}{tool.type === 'protection' ? 'ציוד הגנה' : 'כלי'}</span><b>{tool.space} מקום</b></div>
        <h2><Seal id={tool.id}/>{tool.name}</h2><p>{tool.description}{tool.unlock && " · שדרוג בכל שלושה בתים נוספים"}</p>
        <dl><div><dt>מתאים למלכודת</dt><dd>{tool.compatibleTrapTypes.map((type) => ({ electric: 'חשמלית', gas: 'גז', floor: 'רצפה נופלת', door: 'דלת ננעלת' })[type]??ALL_TRAPS[type].name).join(', ')}</dd></div><div><dt>שימושים לביקור</dt><dd>{tool.usesPerVisit + level}</dd></div><div><dt>שדרוג {level}</dt><dd>{effectLabel(tool, level)}</dd></div><div><dt>זיהוי</dt><dd>{level >= tool.detection.minUpgradeLevel ? `סכנה סמוכה · טווח ${tool.detection.radius + Math.max(0, level - tool.detection.minUpgradeLevel)}` : `נפתח בדרגה ${tool.detection.minUpgradeLevel}`}</dd></div></dl>
        <button disabled={!chosen && wins<tool.unlock} onClick={() => toggle(tool.id)}>{!chosen && wins<tool.unlock?"נפתח לאחר השלמת בתים בארד ומעלה · "+tool.unlock+" · ":null}{chosen ? 'הסרה מהתיק' : 'הוספה לתיק'}</button>
      </article>
    })}</section>
    <MessageLayer messages={[...(notice ? [{ id: 'equipment-notice', text: notice, type: 'status' }] : []), ...(startError ? [{ id: 'equipment-error', text: startError, type: 'error' }] : [])]} className="preparation-inline-message" />
    <ActionFooter className="equipment-selection-footer"><span>המלכודות יופעלו לפי חוקי הביקור הקיימים; הכלי אינו מנטרל אותן אוטומטית.</span><button onClick={start}>{continueLabel} ←</button></ActionFooter>
  </main></GameShell>
}
