import Discovery from './Discovery.jsx'
import {detects,commitDiscovery} from './treasures.js'
import {recordPuzzles} from './puzzleHistory.js'
import Rune from './Rune.jsx'
import Seal from './Seal.jsx'
import {journalCue,stepCue} from './cues.js'
import {styles} from './appearance.js'
import {movementBlocked} from './compassFeedback.js'
import {noticePages} from './visitNotificationLayout.js'
import {protectionSince} from './adventureEffects.js'
import {AdventureHud, SiteMarker} from './AdventureHud.jsx'
import {startAdventure, interact} from './adventure.js'
import {adventureConfig} from './adventureConfig.js'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { advanceVisit, calculateVisitScore, clearActiveVisit, resolvePendingTrap, saveActiveVisit, saveVisitResult } from './visitEngine.js'
import { activatePerk, canRevealHiddenTraps, loadPerkStore, PERK_CATALOG, savePerkStore } from './perks.js'
import { ALL_TRAPS } from './traps.js'
import { audioManager, soundForVisitEvent } from './audioManager.js'
import { EQUIPMENT_CATALOG, equipmentDetectsTrap, toolsForTrapEncounter } from './equipment.js'
import { facingRotationDegrees } from './navigation.js'
import { clearActiveChallenge, saveActiveChallenge } from './challenges/progress.js'
import ChallengeResults from './ChallengeResults.jsx'
import { applySelectedPerkEffect, hasNearbyTrapWarning, hostPerkAvailability } from './perkEffects.js'
import { createGuardianState, evaluateGuardian, guardianAllowedForVisit, humanOwnerCanAct, GUARDIAN_DIFFICULTIES } from './guardianAI.js'
import { elapsedGameplayMs, formatGameplayTime, pauseGameplayTimer, resumeGameplayTimer } from './gameTimer.js'
import { createVisitTrapPlacement, legalVisitTrapTiles } from './trapPlacement.js'
import { getRecentVisitEvents } from './visitJournal.js'
import { ActionFooter, FloatingInspector, MapFirstLayout, WorkspaceFrame } from './GameShell.jsx'
import './VisitGame.css'
import './VisitGameShell.css'
import VisitNotifications from './VisitNotifications.jsx'
import ManorPad from './ManorPad.jsx'
import ManorView from './ManorView.jsx'
import { moveOnFloor } from './manorDirections.js'

function trapStyle(t){
  if(!(t?.index>=0)) return
  return {color:t.color,borderColor:t.color,'--spin':(t.index%2?-1:1)*(18+6*t.index)+'deg','--jump':-(4+t.index%5*2)+'px'}
}
const trapColors = { electric: '⚡', floor: '⌄', gas: '◉', door: '▣' }

function VisitMap({ iso, resultRef, ...props }) {
  return iso ? <ManorView theme={props.theme} resultRef={resultRef} compound={props.compound} visit={props.visit} /> : <OriginalMap {...props} />
}

function OriginalMap({ compound, visit, decor = [], material = '', guardian = null, ownerView = false }) {
  const columns = compound.map.width
  const rows = compound.map.height
  const traps = useMemo(() => compound.items.filter((item) => item.type === 'trap'), [compound])
  const rooms = compound.map.rooms
  const cursor=visit.adventure?.journal.length??0
  const [seen,setSeen]=useState(cursor)
  const [flash,setFlash]=useState(null)
  if(cursor!==seen){
    setSeen(cursor)
    const hit=protectionSince(visit,seen)
    if(hit) setFlash(hit)
  }
  const damageCount = visit.events.filter((event) => event.type === 'damage').length
  const equipmentCount = visit.events.filter((event) => event.type === 'equipment').length
  return <div className={`visit-map-wrap ${material ? `visit-grain-${material}` : ''}`} aria-label="מפת הביקור" style={{ '--map-cols': columns, '--map-rows': rows, aspectRatio: `${columns} / ${rows}` }}>
    <div className="visit-map" style={{ '--map-cols': columns, '--map-rows': rows }}>
      {Array.from({ length: rows * columns }, (_, index) => {
        const x = index % columns
        const y = Math.floor(index / columns)
        const room = rooms.find((item) => x >= item.x && x < item.x + item.w && y >= item.y && y < item.y + item.h)
        const passage = compound.map.passages.some((item) => x >= item.x && x < item.x + item.width && y >= item.y && y < item.y + item.height)
        const entrance = compound.map.entrances.some((point) => point.x === x && point.y === y)
        const exit = compound.map.exits.some((point) => point.x === x && point.y === y)
        const wall = !room && !passage && !entrance && !exit
        const trap = traps.find((item) => item.x === x && item.y === y)
        const decoration = decor.find((item) => item.x === x && item.y === y)
        const discovered = trap && (trap.visibility !== 'hidden' || ownerView && canRevealHiddenTraps(visit, 'owner') || detects(visit,trap) || equipmentDetectsTrap(visit.equipment, trap, visit.guest.position))
        const gas = traps.find((item) => item.trapType === 'gas' && (visit.trapStates[item.id]?.triggered && visit.trapStates[item.id]?.gasTurnsRemaining > 0 || equipmentDetectsTrap(visit.equipment, item, visit.guest.position)) && Math.max(Math.abs(item.x - x), Math.abs(item.y - y)) <= (item.effect?.radius ?? 1))
        const triggered = trap && visit.trapStates[trap.id]?.triggered
        return <div key={`${x}-${y}`} className={`visit-tile ${wall ? 'tile-wall' : ''} ${room ? 'tile-room' : ''} ${passage ? 'tile-passage' : ''} ${entrance ? 'tile-entrance' : ''} ${gas ? 'tile-gas' : ''} ${gas && trap?.trapType === 'gas' && triggered ? 'tile-gas-active' : ''}`}>
          {room && x === room.x && y === room.y && <span className="visit-room-label">{room.label}</span>}
          {entrance && <span className="visit-entrance-label">כניסה</span>}
          {visit.exhibits?.filter(e=>e.x===x&&e.y===y).map(e=><span className="treasure-plinth" key={e.icon}>{e.icon}</span>)}
          {decoration && <span className="visit-decor" title={decoration.label} aria-hidden="true">{decoration.glyph}</span>}
          {visit.adventure && <SiteMarker sites={visit.adventure.sites} x={x} y={y} />}
          {discovered && <span className={`visit-trap visit-trap-${trap.trapType} ${triggered ? 'visit-trap-triggered' : ''}`} style={trapStyle(ALL_TRAPS[trap.trapType])} title={ALL_TRAPS[trap.trapType]?.name}><Rune type={trap.trapType} fallback={trapColors[trap.trapType]??ALL_TRAPS[trap.trapType]?.glyph}/></span>}
        </div>
      })}
      <div className="visit-guest-layer" aria-hidden="true">
        <span className="visit-guest" style={{ left: `${((visit.guest.position.x + 0.5) / columns) * 100}%`, top: `${((visit.guest.position.y + 0.5) / rows) * 100}%`, '--facing-rotation': `${facingRotationDegrees(visit.guest.facing ?? 'north')}deg` }} aria-label={`מיקום האורח, פונה ${visit.guest.facing ?? 'north'}`}>
          <i />
          {flash?.colors.map((color,i)=><span key={flash.id+'-'+i} className="adv-aura" style={{color,inset:(-65-i*25)+'%'}}/>)}
          {damageCount > 0 && <b key={`damage-${damageCount}`} className="visit-guest-reaction visit-guest-damage" />}
          {equipmentCount > 0 && <b key={`equipment-${equipmentCount}`} className="visit-guest-reaction visit-guest-equipment" />}
        </span>
      </div>
      {guardian?.phase === 'present' && <span className="visit-guardian-actor" aria-label="שומר הבית נכנס למתחם" title="שומר הבית" style={{ left: `${(((guardian.position??visit.entrance).x + 0.72) / columns) * 100}%`, top: `${(((guardian.position??visit.entrance).y + 0.28) / rows) * 100}%` }}>◆</span>}
    </div>
  </div>
}

function DirectionPad({ disabled, facing, onMove, iso, compass, feedback }) {
  const facingLabels = { north: 'צפון', south: 'דרום', east: 'מזרח', west: 'מערב' }
  return <div className="visit-floating-controls">
    <div className="visit-control-heading"><span>תנועה</span><b>מבט {facingLabels[facing] ?? 'צפון'}</b></div>
    {compass ? <ManorPad visit={compass} feedback={feedback} iso={false} disabled={disabled} onMove={onMove}/> :
    <div className="visit-direction-pad" role="group" aria-label="תנועת האורח">
      <button data-sound="gameplay" disabled={disabled} onClick={() => onMove('forward')} aria-label="קדימה">↑<small>קדימה</small></button>
      <button data-sound="gameplay" disabled={disabled} onClick={() => onMove('left')} aria-label="שמאלה">←<small>שמאלה</small></button>
      <button data-sound="gameplay" disabled={disabled} onClick={() => onMove('backward')} aria-label="אחורה">↓<small>אחורה</small></button>
      <button data-sound="gameplay" disabled={disabled} onClick={() => onMove('right')} aria-label="ימינה">→<small>ימינה</small></button>
    </div>}
    <small className="visit-compass-hint">{iso ? 'במפה: ↗ צפון · ↘ מזרח · ↙ דרום · ↖ מערב' : 'במפה: ↑ צפון · → מזרח · ↓ דרום · ← מערב'}</small>
    <small className="visit-control-hint">חצים / WASD · בחרו כיוון כדי לחקור את המתחם</small>
  </div>
}

const toolIcons = { 'insulated-gloves': '⚡', 'gas-mask': '◉', 'floor-kit': '▱', 'door-kit': '🔧' }

function describeToolImpact(tool) {
  const impact = tool.impact ?? {}
  if (impact.kind === 'reduce-next-damage') return `הפחתת ${impact.amount} נקודות מהנזק בפגיעה הקרובה.`
  if (impact.kind === 'reduce-damage-per-turn') return `הפחתת ${impact.amount} נקודות נזק בכל תור חשיפה לאירוע הגז.`
  if(impact.kind==='neutralize') return 'נטרול מלא של המלכודת בשימוש אחד'
  if(impact.kind==='thaw') return 'קיצור העיכוב בקרח ב־'+impact.turns+' תורות'
  if (impact.kind === 'prevent-restart') return 'מניעת החזרה לכניסה; האורח עדיין ייעצר.'
  if (impact.kind === 'shorten-timed-lock') return `קיצור הנעילה ב־${impact.turns} תורות.`
  return 'הכלי יסייע בהתמודדות עם המלכודת לפי ההשפעה שלו.'
}

function attachGuardianState(current, guardianState) {
  const knownEvents = current.guardian?.eventLog?.length ?? 0
  const newEvents = (guardianState?.eventLog ?? []).slice(knownEvents)
  const messageFor = (type) => type==='defense'?'השומר חוסם את הצד שלו עד לצעד הבא. אפשר לעקוף או להמתין לנסיגה.':type === 'entered' ? 'שומר הבית נכנס למתחם.' : type === 'retreated' || type === 'retreated-early' ? 'שומר הבית נסוג ונעלם.' : type === 'trap-placed' ? 'שומר הבית הציב מלכודת במסלול.' : 'שומר הבית הפעיל יכולת.'
  return {
    ...current,
    guardian: guardianState,
    events: [...current.events, ...newEvents.map((entry) => ({ turn: current.guest.turns, type: 'guardian', message: messageFor(entry.type), guardianEvent: entry.type }))],
  }
}

function TrapDecisionDialog({ trap, tools, actionKind, disabled, onResolve }) {
  if (!trap) return null
  const tool = tools[0] ?? null
  const isAutomatic = actionKind === 'auto-trap'
  const trapGlyph = ALL_TRAPS[trap.trapType]?.glyph ?? '⚠'
  return <div className="trap-decision-backdrop" role="presentation">
    <section className="trap-decision-dialog" role="dialog" aria-modal="true" aria-labelledby="trap-decision-title" aria-describedby="trap-decision-description">
      <div className="trap-decision-eyebrow">{isAutomatic ? 'המלכודת עומדת לפעול' : 'המלכודת ממתינה להפעלה'}</div>
      <div className="trap-decision-title-row"><span className={`decision-trap-icon trap-kind-${trap.trapType}`} aria-hidden="true"><Rune type={trap.trapType} fallback={trapGlyph}/></span><div><h2 id="trap-decision-title">{trap.name}</h2><span>{ALL_TRAPS[trap.trapType]?.name ?? 'מלכודת'}</span></div></div>
      <div className="trap-decision-content"><p id="trap-decision-description" className="trap-decision-description">{trap.description || 'האורח נתקל במלכודת במתחם.'}</p>
      {tool && <div className="decision-tool-card"><span className="decision-tool-icon" aria-hidden="true">{toolIcons[tool.id] ?? <Seal id={tool.id}/>}</span><div className="decision-tool-copy"><b>{EQUIPMENT_CATALOG[tool.id]?.name ?? tool.id}</b><span>{tool.usesRemaining} שימושים נותרו בביקור</span><small>{describeToolImpact(tool)}</small></div></div>}</div>
      <div className="trap-decision-actions">
        {tool && <button data-sound="gameplay" className="decision-use-tool" autoFocus disabled={disabled} onClick={() => onResolve(true, tool.id)}><span>{toolIcons[tool.id] ?? <Seal id={tool.id}/>}</span>השתמש בכלי</button>}
        <button data-sound="gameplay" className="decision-continue" autoFocus={!tool} disabled={disabled} onClick={() => onResolve(true)}>{tool ? 'המשך ללא כלי' : 'הפעל מלכודת'}</button>
        {!isAutomatic && <button className="decision-skip" disabled={disabled} onClick={() => onResolve(false)}>דלג על ההפעלה</button>}
      </div>
      {disabled && <small className="decision-processing" role="status">ההחלטה מתבצעת…</small>}
    </section>
  </div>
}
export default function VisitGame({ compound, initialVisit, onHome, onRestart, isActive = true, challengeHouse = null, onChallengeResult }) {
  const [activeCompound, setActiveCompound] = useState(compound)
  const [preview, setPreview] = useState(false)
  const eligible = Boolean(activeCompound?.map?.rooms)
  const iso = eligible && preview
  const guestResultRef = useRef(null)
  const [padSide, setPadSide] = useState(() => {
    try { return localStorage.getItem('manor-pad-side') === 'left' ? 'left' : 'right' }
    catch { return 'right' }
  })
  function changePadSide(event) {
    const side = event.target.value
    setPadSide(side)
    try { localStorage.setItem('manor-pad-side', side) }
    catch { /* Keep the setting in memory when storage is unavailable. */ }
  }
  const legend = <div className="visit-legend"><span><i className="legend-guest" /> אורח</span><span><i className="legend-trap" /> מלכודת ידועה</span><span><i className="legend-gas" /> אזור גז</span></div>
  const [visit, setVisit] = useState(() => {
    if (!challengeHouse) {
      const regularVisit = { ...initialVisit }
      delete regularVisit.guardian
      if (regularVisit.perks) delete regularVisit.perks.ownerActor
      return resumeGameplayTimer({ ...regularVisit, visitType: ['regular', 'player-house'].includes(initialVisit.visitType) ? initialVisit.visitType : 'regular', mapSource: initialVisit.mapSource ?? 'legacy-local-compound', houseId: initialVisit.houseId ?? null, ownerMode: initialVisit.ownerMode === 'human' && initialVisit.visitType !== 'player-house' ? 'human' : 'absent' })
    }
    const configuredPerks = challengeHouse.guardianPerks ?? []
    const perks = initialVisit.perks ?? { selections: { owner: configuredPerks, guest: [] }, active: { owner: [], guest: [] }, activations: { owner: {}, guest: {} }, effectLedger: [], events: [] }
    return startAdventure(compound,resumeGameplayTimer({
      ...initialVisit,
      visitType: 'challenge',
      mapSource: initialVisit.mapSource ?? 'challenge-catalog',
      houseId: initialVisit.houseId ?? challengeHouse.id,
      ownerMode: 'ai',
      guardian: initialVisit.guardian ?? createGuardianState(initialVisit.id, challengeHouse.guardianDifficulty ?? 'normal'),
      perks: { ...perks, ownerActor: 'guardian', selections: { ...perks.selections, owner: perks.selections?.owner?.length ? perks.selections.owner : configuredPerks } },
    }))
  })
  const outcomeSoundRef = useRef(visit.outcome === 'active' ? '' : `${visit.id}:${visit.outcome}`)
  const [decisionSubmittedFor, setDecisionSubmittedFor] = useState(null)
  const [equipmentOpen, setEquipmentOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [hostTrapId, setHostTrapId] = useState('')
  const [hostTrapType, setHostTrapType] = useState('electric')
  const [hostTrapTile, setHostTrapTile] = useState('')
  const [clockNow, setClockNow] = useState(0)
  const [perkStore, setPerkStore] = useState(() => loadPerkStore())
  const [manualNotice, setPerkNotice] = useState('')
  useEffect(()=>{
    recordPuzzles(visit)
    try{commitDiscovery(visit)}catch{const timer=setTimeout(()=>setPerkNotice('לא ניתן לשמור את האוצרות במכשיר'),0);return ()=>clearTimeout(timer)}
  },[visit])
  const journal=visit.adventure?.journal
  const [seen,setSeen]=useState(journal?.length??0)
  const [discoveries,reveal]=useState([])
  const [notices,setNotices]=useState([])
  if(journal && journal.length>seen){
    const added=journal.slice(seen)
    const rewards=added.filter(e=>['relic','chest','key','wind','decision','redeem','trail'].includes(e.type))
    if(rewards.length)reveal([...discoveries,...rewards])
    const hits=added.filter(e=>e.type==='protection')
    const last=added.at(-1)
    const batch=hits.length ? [...hits,...(last.type==='protection'?[]:[last]),...notices.filter(n=>n.type!=='discover')] : [...notices.filter(n=>n.type!=='discover'),last]
    setNotices(batch.slice(0,5))
    setSeen(journal.length)
  }
  const currentNotice=notices[0]
  const priority=currentNotice?.type==='protection'
  const perkNotice=priority?currentNotice.text:manualNotice || currentNotice?.text || ''
  const paused=!!manualNotice && !priority
  useEffect(()=>{
    if(!currentNotice || paused) return
    const duration=Math.max(adventureConfig.noticeMs,noticePages(currentNotice.text).length*1600)
    const timer=setTimeout(()=>setNotices(q=>q.slice(1)),duration)
    return ()=>clearTimeout(timer)
  },[currentNotice,paused])
  function dismissNotice(){
    if(paused) setPerkNotice('')
    else setNotices(q=>q.slice(1))
  }
  function adventureAction(action) {
    setVisit(current => interact(activeCompound,current,action))
  }
  const newestEvent = visit.events.at(-1)
  const newestEventKey = newestEvent ? `${visit.id}:${visit.events.length - 1}:${newestEvent.turn}:${newestEvent.type}:${newestEvent.trapId ?? ''}` : ''
  const journalVisitIdRef = useRef(visit.id)
  const seenNewestEventRef = useRef(newestEventKey)
  const [highlightedEventKey, setHighlightedEventKey] = useState('')
  const visitRef = useRef(visit)
  const previousSoundVisitRef = useRef(visit)
  const challengeResultRef = useRef(onChallengeResult)
  const decisionLockRef = useRef(null)
  const activatePerkRef = useRef(null)
  const terminal = visit.outcome !== 'active'
  const compassFeedback = useRef(null)
  const performMove = useCallback((command, advance = advanceVisit) => {
    const current = visitRef.current
    const next = advance(activeCompound, current, command)
    compassFeedback.current?.attempt(command,current.guest.facing,movementBlocked(current,next))
    if (next === current) {
      audioManager.playSound('blocked', `${current.id}:blocked-input:${current.guest.turns}:${command}:${globalThis.performance?.now?.() ?? Date.now()}`)
      return
    }
    visitRef.current = next
    setVisit(next)
  }, [activeCompound])
  useEffect(() => {
    if (visit.outcome === 'active') return
    const outcomeKey = `${visit.id}:${visit.outcome}`
    if (outcomeSoundRef.current === outcomeKey) return
    outcomeSoundRef.current = outcomeKey
    audioManager.playOutcome(visit.outcome === 'completed' ? 'victory' : 'defeat', visit.id)
  }, [visit.id, visit.outcome])

  useEffect(() => { visitRef.current = visit }, [visit])
  useEffect(() => {
    const previous = previousSoundVisitRef.current
    previousSoundVisitRef.current = visit
    if (previous.id !== visit.id) return
    const positionChanged = previous.guest.position.x !== visit.guest.position.x || previous.guest.position.y !== visit.guest.position.y
    if (positionChanged) audioManager.playSound(stepCue(challengeHouse?.theme?.grain??activeCompound.appearance?.grain), `${visit.id}:move:${visit.guest.turns}:${visit.guest.position.x}:${visit.guest.position.y}`)
    for(const entry of visit.adventure?.journal.slice(previous.adventure?.journal.length??0)??[]){
      const cue=entry.type==='trail'?'award':journalCue(entry)
      if(cue)audioManager.playSound(cue,visit.id+':journal:'+entry.id)
    }
    if(visit.pendingAction && !previous.pendingAction)audioManager.playSound('warning',visit.id+':warn:'+visit.guest.turns)
    const fired=new Set()
    for(const item of activeCompound.items){
      if(item.type==='trap'&&visit.trapStates[item.id]?.triggered&&!previous.trapStates[item.id]?.triggered){
        fired.add(item.id)
        audioManager.playSound(item.trapType,visit.id+':trap:'+item.id)
      }
    }
    const newEvents = visit.events.slice(previous.events.length)
    for (const [index, entry] of newEvents.entries()) {
      const sound = soundForVisitEvent(entry)
      if (sound && sound !== 'victory' && !(sound==='trap'&&fired.has(entry.trapId))) audioManager.playSound(sound, `${visit.id}:event:${previous.events.length + index}:${entry.type}`)
    }
    const oldPerkEvents = previous.perks?.events ?? []
    const newPerkEvents = (visit.perks?.events ?? []).slice(oldPerkEvents.length)
    for (const [index, entry] of newPerkEvents.entries()) {
      if (entry.type !== 'perk-activated') continue
      const sound = entry.role === 'owner' ? 'hostPerk' : 'guestPerk'
      audioManager.playSound(sound, `${visit.id}:perk:${oldPerkEvents.length + index}:${entry.perkId}`)
    }
  }, [visit,activeCompound,challengeHouse])
  useEffect(() => { challengeResultRef.current = onChallengeResult }, [onChallengeResult])

  useEffect(() => {
    if (journalVisitIdRef.current !== visit.id) {
      journalVisitIdRef.current = visit.id
      seenNewestEventRef.current = newestEventKey
      setHighlightedEventKey('')
      return undefined
    }
    if (!newestEventKey || newestEventKey === seenNewestEventRef.current) return undefined
    seenNewestEventRef.current = newestEventKey
    setHighlightedEventKey(newestEventKey)
    const timeout = window.setTimeout(() => setHighlightedEventKey((current) => current === newestEventKey ? '' : current), 1200)
    return () => window.clearTimeout(timeout)
  }, [newestEventKey, visit.id])

  useEffect(() => {
    if (!visit.pendingAction) decisionLockRef.current = null
  }, [visit.pendingAction])

  useEffect(() => {
    if (!visit.pendingAction || !isActive) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previousOverflow }
  }, [isActive, visit.pendingAction])

  useEffect(() => {
    if (!isActive) return undefined
    const keyCommands = { ArrowUp: 'forward', w: 'forward', W: 'forward', ArrowDown: 'backward', s: 'backward', S: 'backward', ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' }
    const onKeyDown = (event) => {
      if(document.querySelector('.reward-reveal[open]'))return
      const command = keyCommands[event.key]
      if (!command || (event.target instanceof HTMLElement && event.target.closest('input,textarea,select,[contenteditable="true"]'))) return
      if (visitRef.current.pendingAction) return
      if (document.querySelector('.adventure-dialog[open]')) return
      event.preventDefault()
      performMove(command)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeCompound, isActive, performMove])

  useEffect(() => {
    if (challengeHouse) {
      if (terminal) {
        challengeResultRef.current?.(visit, challengeHouse.id)
        clearActiveChallenge(globalThis.localStorage, visit.id)
      } else saveActiveChallenge({ houseId: challengeHouse.id, compound: activeCompound, visit })
    } else if (terminal) {
      saveVisitResult(visit)
      clearActiveVisit(globalThis.localStorage, visit.id)
    } else saveActiveVisit(activeCompound, visit)
  }, [challengeHouse, activeCompound, terminal, visit])

  useEffect(() => {
    const saveBeforePageExit = () => {
      const latestVisit = visitRef.current
      if (challengeHouse) {
        if (latestVisit.outcome === 'active') saveActiveChallenge({ houseId: challengeHouse.id, compound: activeCompound, visit: latestVisit })
        else { challengeResultRef.current?.(latestVisit, challengeHouse.id); clearActiveChallenge(globalThis.localStorage, latestVisit.id) }
      } else if (latestVisit.outcome === 'active') saveActiveVisit(activeCompound, latestVisit)
      else {
        saveVisitResult(latestVisit)
        clearActiveVisit(globalThis.localStorage, latestVisit.id)
      }
    }
    window.addEventListener('pagehide', saveBeforePageExit)
    return () => window.removeEventListener('pagehide', saveBeforePageExit)
  }, [challengeHouse, activeCompound])

  const guest = visit.guest
  const trapsFound = Object.values(visit.trapStates).filter((state) => state.triggered).length
  const availableToolCount = Object.values(visit.equipment?.tools ?? {}).filter((tool) => tool.usesRemaining > 0).length
  const totalToolCount = Object.keys(visit.equipment?.tools ?? {}).length
  const latestDamage = [...visit.events].reverse().find((entry) => entry.type === 'damage' && entry.turn === guest.turns)
  const ownerSelectedPerks = visit.perks?.selections?.owner ?? []
  const ownerMapActive = canRevealHiddenTraps(visit, 'owner')
  const hostTrapChoices = activeCompound.items.filter((item) => item.type === 'trap' && !visit.trapStates[item.id]?.triggered)
  const selectedHostTrapId = hostTrapChoices.some((trap) => trap.id === hostTrapId) ? hostTrapId : hostTrapChoices[0]?.id ?? ''
  const guestSelectedPerks = visit.perks?.selections?.guest ?? []
  const trapWarningActive = visit.perks?.active?.guest?.includes('trap-warning') === true
  const nearbyTrapWarning = trapWarningActive && hasNearbyTrapWarning(activeCompound, visit, 2)
  const score = calculateVisitScore(visit)
  const gameplayTime = formatGameplayTime(elapsedGameplayMs(visit, clockNow))
  const ownerPlacementTiles = legalVisitTrapTiles(activeCompound, visit)
  const selectedOwnerTile = ownerPlacementTiles.some((point) => `${point.x}:${point.y}` === hostTrapTile) ? hostTrapTile : ownerPlacementTiles[0] ? `${ownerPlacementTiles[0].x}:${ownerPlacementTiles[0].y}` : ''
  const pendingTrap = visit.pendingAction ? activeCompound.items.find((item) => item.id === visit.pendingAction.trapId) : null
  const pendingTools = pendingTrap ? toolsForTrapEncounter(visit.equipment, pendingTrap) : []
  const pendingDecisionKey = visit.pendingAction ? `${visit.id}:${visit.pendingAction.trapId}:${visit.pendingAction.kind}` : null
  const decisionSubmitting = decisionSubmittedFor === pendingDecisionKey
  const detectedTraps = activeCompound.items.filter((item) => item.type === 'trap' && equipmentDetectsTrap(visit.equipment, item, guest.position))
  const detectionDescription = (trap) => trap.trapType === 'door'
    ? trap.effect?.openMode === 'key' ? 'דלת זו דורשת מפתח; ערכת הדלתות אינה פותחת אותה.' : `נעילה מתוזמנת: ${trap.effect?.lockDuration ?? 1} תורות.`
    : trap.trapType === 'gas' ? `אזור גז ברדיוס ${trap.effect?.radius ?? 1}.`
      : trap.trapType === 'floor' ? 'זוהתה רצפה נופלת.' : 'זוהתה מלכודת חשמלית.'
  const status = { active: visit.stage === 'outbound' ? 'בדרך ליעד' : 'בדרך ליציאה', completed: 'הביקור הושלם', dead: 'האורח הובס', stalled: 'המסלול נחסם' }[visit.outcome]

  function leaveVisit() {
    setEquipmentOpen(false)
    setDetailsOpen(false)
    const pausedVisit = pauseGameplayTimer(visit)
    if (challengeHouse && pausedVisit.outcome === 'active') saveActiveChallenge({ houseId: challengeHouse.id, compound: activeCompound, visit: pausedVisit })
    else if (challengeHouse) { challengeResultRef.current?.(pausedVisit, challengeHouse.id); clearActiveChallenge(globalThis.localStorage, pausedVisit.id) }
    else if (pausedVisit.outcome === 'active') saveActiveVisit(activeCompound, pausedVisit)
    else saveVisitResult(pausedVisit)
    onHome(pausedVisit)
  }

  function moveGuest(command) {
    performMove(command)
  }

  function activateVisitPerk(role, perkId, trapId = null, options = {}) {
    const { actor = 'human', baseVisit = null, guardianState = null } = options
    const current = baseVisit ?? visitRef.current
    const isOwnerPerk = role === 'owner'
    const isGuardian = actor === 'guardian'
    const ownerAuthorized = isGuardian
      ? Boolean(challengeHouse) && guardianAllowedForVisit({ visitType: current.visitType, ownerMode: current.ownerMode }) && (guardianState?.phase ?? current.guardian?.phase) === 'present'
      : humanOwnerCanAct(current, Boolean(challengeHouse))
    if (isOwnerPerk && !ownerAuthorized) { setPerkNotice('Host Perks זמינים רק לבעלים אנושי שהצטרף או ל־AI בבית אתגר.'); return }
    if (!current.perks?.selections?.[role]?.includes(perkId)) return
    const definition = PERK_CATALOG.find((perk) => perk.id === perkId && perk.role === role)
    if (!definition) return
    if (perkId === 'spectator-control') {
      const availability = hostPerkAvailability(current, definition)
      if (!availability.ok) { setPerkNotice(availability.reason === 'energy' ? 'אין מספיק אנרגיה להפעלת Spectator Control.' : availability.reason === 'cooldown' ? 'Spectator Control עדיין בהמתנה.' : 'האורח כבר עצור.'); return }
    }
    if (perkId === 'trap-reinforcement') {
      const targetTrap = activeCompound.items.find((item) => item.id === trapId && item.type === 'trap')
      if (!targetTrap || current.trapStates[targetTrap.id]?.triggered || current.trapStates[targetTrap.id]?.reinforcementMultiplier) { setPerkNotice('בחרו מלכודת פעילה שטרם חוזקה.'); return }
    }
    if (perkId === 'extra-steps') {
      const remaining = Math.max(0, current.stepBudget - current.guest.stepsTaken)
      if (remaining > Math.ceil(current.stepBudget * definition.effectConfig.triggerRemainingRatio)) { setPerkNotice('Extra Steps ייפתח כאשר יישארו 25% ממכסת הצעדים.'); return }
    }

    const activationNumber = (current.perks.activations?.[role]?.[perkId] ?? 0) + 1
    const activationId = `${current.id}:${role}:${perkId}:${activationNumber}`
    if (current.perks.effectLedger?.includes(activationId)) return
    const activated = activatePerk(perkStore, current.perks, { visitId: current.id, profileId: isGuardian ? `challenge-owner:${challengeHouse.id}` : role === 'owner' ? 'local-owner' : 'local-guest', role, actorRole: isGuardian ? 'guardian' : role, perkId, activationId })
    if (!activated.ok) { setPerkNotice('היכולת אינה זמינה או שמכסת השימושים שלה הסתיימה.'); return }
    const next = structuredClone(guardianState ? attachGuardianState(current, guardianState) : current)
    next.perks = activated.visitPerks
    next.perks.effectLedger ??= []
    const applied = applySelectedPerkEffect(next, definition, { trapId, activationId })
    if (!applied.ok) { setPerkNotice('היכולת כבר הופעלה או שתנאיה אינם מתקיימים.'); return }
    const effectedVisit = applied.visit
    if (!savePerkStore(activated.store)) { setPerkNotice('לא ניתן לשמור את השימוש ביכולת במכשיר הזה.'); return }
    const saved = challengeHouse
      ? saveActiveChallenge({ houseId: challengeHouse.id, compound: activeCompound, visit: effectedVisit })
      : saveActiveVisit(activeCompound, effectedVisit)
    if (!saved) { setPerkNotice('לא ניתן לשמור את מצב הביקור ואת הפעלת היכולת.'); return }
    setPerkStore(activated.store)
    setPerkNotice(`${definition.name} הופעל.`)
    setVisit(effectedVisit)
  }

  useEffect(() => { activatePerkRef.current = activateVisitPerk })

  useEffect(() => {
    if (!challengeHouse || !isActive || terminal || visit.visitType !== 'challenge' || visit.ownerMode !== 'ai') return undefined
    const timer = window.setInterval(() => {
      const current = visitRef.current
      if (current.outcome !== 'active') return
      const guardian = current.guardian ?? createGuardianState(current.id)
      const decision = evaluateGuardian(guardian, activeCompound, current)
      if (!decision.changed) return
      if (decision.action?.type === 'place-trap') {
        const placement = createVisitTrapPlacement(activeCompound, current, { x: decision.action.x, y: decision.action.y, trapType: decision.action.trapType, id: `guardian-trap-${current.id}-${decision.guardian.trapsPlaced}` })
        if (!placement.ok) setVisit(attachGuardianState(current, { ...decision.guardian, trapsPlaced: Math.max(0, (decision.guardian.trapsPlaced ?? 1) - 1) }))
        else {
          setActiveCompound(placement.compound)
          setVisit(attachGuardianState(placement.visit, decision.guardian))
        }
      } else if (decision.action) {
        activatePerkRef.current?.('owner', decision.action.perkId, decision.action.trapId ?? null, {
          actor: 'guardian', baseVisit: current, guardianState: decision.guardian,
        })
      } else {
        setVisit(attachGuardianState(current, decision.guardian))
      }
    }, 500)
    return () => window.clearInterval(timer)
  }, [challengeHouse, activeCompound, isActive, terminal, visit.ownerMode, visit.visitType])

  useEffect(() => {
    if (!isActive) return undefined
    const timer = window.setInterval(() => setClockNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [isActive])

  function resolveTrapDecision(activate, toolId = null) {
    const pendingAction = visitRef.current.pendingAction
    if (!pendingAction) return
    const decisionKey = `${visitRef.current.id}:${pendingAction.trapId}:${pendingAction.kind}`
    if (decisionLockRef.current === decisionKey) return
    decisionLockRef.current = decisionKey
    setDecisionSubmittedFor(decisionKey)
    setVisit((current) => resolvePendingTrap(activeCompound, current, activate, toolId))
  }

  function placeOwnerTrap() {
    const current = visitRef.current
    if (!humanOwnerCanAct(current) || current.outcome !== 'active' || !hostTrapTile) return
    const [x, y] = hostTrapTile.split(':').map(Number)
    const placement = createVisitTrapPlacement(activeCompound, current, { x, y, trapType: hostTrapType, id: `owner-trap-${current.id}-${(current.runtimeTrapsPlaced ?? 0) + 1}` })
    if (!placement.ok) { setPerkNotice('אי אפשר להציב מלכודת במשבצת הזאת בלי לחסום את היעד.'); return }
    setActiveCompound(placement.compound)
    setVisit({ ...placement.visit, runtimeTrapsPlaced: (current.runtimeTrapsPlaced ?? 0) + 1 })
    setPerkNotice(`${placement.trap.name} הוצבה בעלות ${placement.trap.price}.`)
  }

  const theme = challengeHouse?.theme??activeCompound.appearance
  useEffect(()=>{
    if(!isActive||terminal)return
    audioManager.setScene({id:challengeHouse?.id??styles[theme?.music]?.[1]??'old-manor',ambient:theme?.ambient!==false,
      danger:visit.guardian?.phase==='present'||visit.guest.health<=25,challenge:Boolean(visit.pendingAction||visit.adventure?.sites?.some(s=>s.status==='playing'))})
  },[visit,challengeHouse,theme,isActive,terminal])
  useEffect(()=>{
    if(isActive && !terminal)return ()=>audioManager.setScene(null)
  },[isActive,terminal])
  const themeStyle = theme ? { '--visit-theme-wall': theme.wall, '--visit-theme-room': theme.room, '--visit-theme-corridor': theme.corridor, '--visit-theme-floor': theme.floor, '--visit-theme-frame': theme.frame, '--visit-theme-lamp': theme.lamp, '--visit-theme-accent': theme.accent } : undefined

  return <main className="visit-shell" data-pad-side={iso ? padSide : undefined} data-challenge={Boolean(challengeHouse)} dir="rtl" data-world={theme?.id??"classic"} style={themeStyle}>
    <header className="visit-header"><button className="visit-back" onClick={leaveVisit}>← למסך הבית</button><div><span className="visit-kicker">מצב משחק · ביקור חי</span><h1>הגנת המתחם</h1></div><div className="visit-seed">מפה v{visit.compoundVersion} <i /> ללא שינוי</div></header>
    <WorkspaceFrame className="visit-workspace">
    <section className={`visit-layout ${visit.status === 'completed' ? 'visit-success' : ''}`}>
      <div className="visit-world-panel">
        <div className="visit-panel-heading"><div><span>{challengeHouse ? `${challengeHouse.name} · בית אתגר` : `אורח #${visit.id.slice(-5)}`}</span><h2>{challengeHouse?.title ?? 'מבט על המתחם'}</h2></div>
          {iso && legend}
          {iso && <label className="manor-preference">צד הלוח
            <select aria-label="צד לוח התנועה" value={padSide} onChange={changePadSide}>
              <option value="right">ימין</option><option value="left">שמאל</option>
            </select>
          </label>}
          {eligible && <button className="manor-switch" aria-pressed={iso} onClick={() => setPreview(value => !value)}>{iso ? '2D' : '2.5D'}</button>}
          <span className={`visit-live ${terminal ? 'visit-ended' : ''}`}><i /> {status}</span></div>
        <div className="visit-hud" aria-label="מצב משחק">
          <div className={`visit-hud-item visit-hud-health ${latestDamage ? 'visit-hud-damaged' : ''}`}><span>חיים</span><b key={`health-${guest.health}-${guest.turns}`}>{guest.health}</b></div>
          <div title="אנרגיית בעל הבית להפעלת יכולות הגנה" className="visit-hud-item visit-hud-energy"><span>אנרגיה</span><b>{visit.spectator?.energy ?? 0}/{visit.spectator?.maxEnergy ?? 0}</b></div>
          {visit.adventure
            ? <div className="visit-hud-item visit-hud-steps"><span>בוצעו / נותרו</span><b dir="ltr">{guest.stepsTaken} / {Math.max(0,visit.stepBudget-guest.stepsTaken)}</b></div>
            : <div className="visit-hud-item visit-hud-steps"><span>צעדים שבוצעו</span><b>{guest.stepsTaken}</b></div>}
          <div className="visit-hud-item visit-hud-time"><span>זמן משחק</span><b>{gameplayTime}</b></div>
          <div className="visit-hud-item visit-hud-score"><span>ניקוד</span><b key={score.total}>{score.total}</b></div>
          {visit.adventure && <AdventureHud visit={visit} compound={activeCompound} act={adventureAction} />}
        </div>
        {equipmentOpen && <FloatingInspector title="תיק הציוד" eyebrow="ציוד אורח" onClose={() => setEquipmentOpen(false)} className="visit-equipment-inspector">
          <div className="visit-hud-equipment-popover" role="region" aria-label="תיק הכלים">
          {totalToolCount ? Object.values(visit.equipment.tools).map((tool) => <div className="visit-popover-tool" key={tool.id}><span>{({ 'insulated-gloves': '⚡', 'gas-mask': '◉', 'floor-kit': '▱', 'door-kit': '🔧' })[tool.id] ?? '🔧'} {EQUIPMENT_CATALOG[tool.id]?.name ?? tool.id}</span><b>{tool.usesRemaining} שימושים</b></div>) : <small>אין כלים בתיק הביקור.</small>}
          </div>
        </FloatingInspector>}
        <MapFirstLayout className="visit-map-stage" startRail={<div className="visit-action-rail">
          <div className="visit-secondary-status"><span>נזק <b>{guest.damageTaken}</b></span><span>כיוון <b>{({ north: 'צפון', east: 'מזרח', south: 'דרום', west: 'מערב' })[guest.facing ?? 'north']}</b></span><span>תנועה <b>ידנית</b></span><span>תפקיד <b>{visit.ownerMode === 'human' ? 'מארח' : 'אורח'}</b></span></div>
          <button className="visit-equipment-toggle" aria-expanded={equipmentOpen} onClick={() => setEquipmentOpen((open) => !open)}>ציוד · {availableToolCount}/{totalToolCount}</button>
          <div className="visit-hud-actions">
            {terminal
              ? <button className="visit-hud-step" onClick={onRestart}>התחילו ביקור חדש</button>
              : <button data-sound="gameplay" className="visit-hud-step" disabled={Boolean(visit.pendingAction)} onClick={() => moveGuest('forward')}>התקדם צעד קדימה</button>}
            <button className="visit-hud-inspector-button" aria-expanded={detailsOpen} onClick={() => setDetailsOpen((open) => !open)}>נתוני ביקור ויכולות</button>
          </div>
          {!iso && legend}
          {iso && <ManorPad visit={visit} feedback={compassFeedback} disabled={!isActive || terminal || Boolean(visit.pendingAction)}
            onMove={direction => performMove(direction, moveOnFloor)} />}
        </div>} map={<VisitMap theme={theme} iso={iso} resultRef={guestResultRef} compound={activeCompound} visit={visit} decor={challengeHouse?.decor ?? []} material={theme?.grain} guardian={challengeHouse && visit.ownerMode === 'ai' ? visit.guardian : null} ownerView={!challengeHouse && visit.ownerMode === 'human'} />} endRail={<div className="visit-control-rail">
          {challengeHouse ? <section className="guardian-status-panel" aria-label="שומר הבית של אתגר המחשב">
            <div><span className="guardian-status-icon" aria-hidden="true">◆</span><div><b>בעל הבית: מחשב</b><small>{({ waiting: 'ממתין להזדמנות', present: 'נמצא במתחם', absent: 'לא יופיע בביקור הזה', retreated: 'נסוג מהמתחם' })[visit.guardian?.phase] ?? 'פעיל'}</small></div></div>
            <span className="guardian-locked-difficulty" aria-label="רמת קושי נעולה">{GUARDIAN_DIFFICULTIES[visit.guardian?.difficulty ?? 'normal']?.label ?? 'רגיל'} · קושי נעול</span>
          </section> : <section className={`guardian-status-panel ${visit.ownerMode === 'human' ? 'guardian-human-present' : 'guardian-owner-absent'}`} aria-label="נוכחות בעל המתחם">
            <div><span className="guardian-status-icon" aria-hidden="true">⌂</span><div><b>{visit.ownerMode === 'human' ? 'בעל המתחם משתתף' : 'המתחם ללא שמירה אנושית'}</b><small>{visit.ownerMode === 'human' ? 'הבעלים מחובר ושולט ב־Host Perks.' : 'לא הופעל AI Guardian; הביקור מתנהל ללא בעלים.'}</small></div></div>
            <button className="owner-participation-toggle" disabled={terminal || visit.visitType === 'player-house'} onClick={() => setVisit((current) => current.visitType === 'regular' ? ({ ...current, ownerMode: current.ownerMode === 'human' ? 'absent' : 'human' }) : current)}>{visit.ownerMode === 'human' ? 'הבעלים עזב' : visit.visitType === 'player-house' ? 'הרשאות הבעלים אינן זמינות לאורח' : 'בעל הבית מצטרף'}</button>
          </section>}
          {!iso && <DirectionPad iso={iso} disabled={terminal || Boolean(visit.pendingAction)} facing={guest.facing ?? 'north'} onMove={moveGuest} compass={eligible?visit:null} feedback={compassFeedback} />}
          <section className="visit-live-journal" aria-label="יומן אירועים חי" aria-live="polite">
            <span className="visit-live-journal-heading">יומן משחק</span>
            {visit.events.length ? <ol>{getRecentVisitEvents(visit.events).map((entry, index) => {
              const eventIndex = visit.events.length - 1 - index
              const eventKey = `${visit.id}:${eventIndex}:${entry.turn}:${entry.type}:${entry.trapId ?? ''}`
              return <li key={eventKey} className={highlightedEventKey === eventKey ? 'visit-journal-event-new' : ''} title={entry.message}><i aria-hidden="true" />{entry.message}</li>
            })}</ol> : <p>הביקור התחיל.</p>}
          </section>
        </div>} />
      </div>
      </section>
      {detailsOpen && <FloatingInspector title="נתוני ביקור ויכולות" eyebrow="מצב משחק" onClose={() => setDetailsOpen(false)} className="visit-details-inspector" footer={<ActionFooter className="visit-inspector-footer"><button type="button" onClick={() => setDetailsOpen(false)}>חזרה למשחק</button></ActionFooter>}><aside className="visit-side-panel">
        <details className="visit-details">
          <summary>מצב והתקדמות</summary>
          <section className="guest-card">
            <span className="visit-kicker">מצב האורח</span>
            <h2>{guest.name}</h2>
            <div className="guest-health"><span>נקודות חיים</span><b>{guest.health} / 100 {latestDamage && <em className="damage-pop">−{latestDamage.amount}</em>}</b></div>
            <div className="health-track"><i style={{ width: `${guest.health}%` }} /></div>
            {guest.gasExposure?.length > 0 && <div className="gas-exposure">חשוף לגז · נותרו {guest.gasTurnsRemaining} תורות</div>}
            <div className="guest-state"><span>{guest.status || status}</span><b>תור {guest.turns}</b></div>
            {visit.outcome !== 'active' && <>
              <div className="progress-copy"><span>התקדמות</span><b>{guest.progress}%</b></div>
              <div className="visit-progress"><i style={{ width: `${guest.progress}%` }} /></div>
            </>}
            <div className="step-budget-copy">
              <span>צעדים שבוצעו: {guest.stepsTaken}</span>
              {visit.outcome !== 'active' && <b>מכסת צעדים: {visit.stepBudget}</b>}
            </div>
          </section>
        </details>
        {guestSelectedPerks.length > 0 && <section className="visit-guest-perks"><div className="visit-perk-panel-heading"><span className="visit-kicker">יכולות האורח</span><b>{guestSelectedPerks.length} נבחרו</b></div>
          {guestSelectedPerks.map((perkId) => {
            const perk = PERK_CATALOG.find((item) => item.id === perkId)
            if (!perk) return null
            const uses = visit.perks.activations?.guest?.[perkId] ?? 0
            const remainingSteps = Math.max(0, visit.stepBudget - guest.stepsTaken)
            const stepReady = remainingSteps <= Math.ceil(visit.stepBudget * (perk.effectConfig?.triggerRemainingRatio ?? 0.25))
            const active = visit.perks.active?.guest?.includes(perkId)
            const buttonDisabled = terminal || Boolean(visit.pendingAction) || uses >= (perk.maxActivationsPerVisit ?? 1) || perkId === 'extra-steps' && !stepReady
            return <div className="visit-perk-row" key={perkId}><div><b>{perk.name}</b><small>{perk.description}</small></div>{perkId === 'extra-steps' && uses === 0 && <small>{stepReady ? 'מוכנה להפעלה' : `מופעלת כשיישארו ${Math.ceil(visit.stepBudget * 0.25)} צעדים`}</small>}{perkId === 'emergency-shield' && active && <small>המגן מוכן לפגיעה הבאה</small>}{perkId === 'trap-warning' && active && <small>סריקה פעילה</small>}<button data-sound="gameplay" disabled={buttonDisabled} onClick={() => activateVisitPerk('guest', perkId)}>{uses ? 'נוצלה' : perkId === 'extra-steps' && !stepReady ? 'ממתינה' : active ? 'פעילה' : 'הפעילו'}</button></div>
          })}
        </section>}
            {(challengeHouse || visit.ownerMode === 'human') && ownerSelectedPerks.length > 0 && <section className="visit-controls visit-host-perks guardian-perk-summary">
              <div className="visit-perk-panel-heading"><b>{challengeHouse ? 'יכולות בעל הבית של המחשב' : 'Host Perks של הבעלים'}</b><span>אנרגיה {visit.spectator?.energy ?? 50} / {visit.spectator?.maxEnergy ?? 50}</span></div>
              {ownerSelectedPerks.map((perkId) => {
                const perk = PERK_CATALOG.find((item) => item.id === perkId)
                if (!perk) return null
                const uses = visit.perks.activations?.owner?.[perkId] ?? 0
                if (challengeHouse) return <div className="visit-perk-row" key={perkId}><div><b>{perk.name}</b><small>{perk.description}</small></div><span>{uses}/{perk.maxActivationsPerVisit} שימושים · ה־AI מחליט</span></div>
                const unavailable = terminal || Boolean(visit.pendingAction) || uses >= perk.maxActivationsPerVisit
                if (perkId === 'trap-map') return <div className="visit-perk-row" key={perkId}><div><b>{perk.name}</b><small>{perk.description}</small></div><button data-sound="gameplay" disabled={unavailable || ownerMapActive} onClick={() => activateVisitPerk('owner', perkId)}>{ownerMapActive ? 'פעילה' : uses ? 'נוצלה' : 'הפעילו'}</button></div>
                if (perkId === 'trap-reinforcement') return <div className="visit-perk-row" key={perkId}><div><b>{perk.name}</b><small>{perk.description}</small></div><select aria-label="בחירת מלכודת לחיזוק" value={selectedHostTrapId} onChange={(event) => setHostTrapId(event.target.value)}>{hostTrapChoices.map((trap) => <option key={trap.id} value={trap.id}>{trap.name}</option>)}</select><button data-sound="gameplay" disabled={unavailable || !selectedHostTrapId} onClick={() => activateVisitPerk('owner', perkId, selectedHostTrapId)}>{uses ? 'נוצלה' : 'חזקו מלכודת'}</button></div>
                const cooldownUntil = visit.spectator?.cooldowns?.[perkId] ?? 0
                const cooldownRemaining = Math.max(0, Math.ceil((cooldownUntil - clockNow) / 1000))
                return <div className="visit-perk-row" key={perkId}><div><b>{perk.name}</b><small>{perk.description}</small></div><button data-sound="gameplay" disabled={unavailable || cooldownRemaining > 0 || (visit.spectator?.energy ?? 50) < perk.effectConfig.energyCost} onClick={() => activateVisitPerk('owner', perkId)}>{uses >= perk.maxActivationsPerVisit ? 'נוצלה' : cooldownRemaining ? `המתנה ${cooldownRemaining} שנ׳` : `הפעילו · ${perk.effectConfig.energyCost} אנרגיה`}</button></div>
              })}
            </section>}
        
        
        {humanOwnerCanAct(visit) && <section className="visit-controls visit-host-perks" aria-label="הגנת בעל הבית בזמן אמת"><div className="visit-perk-panel-heading"><b>הצבת מלכודת בזמן אמת</b><span>{visit.runtimeTrapsPlaced ?? 0} הוצבו</span></div><select aria-label="בחירת משבצת למלכודת" value={selectedOwnerTile} onChange={(event) => setHostTrapTile(event.target.value)}>{ownerPlacementTiles.map((point) => <option key={`${point.x}:${point.y}`} value={`${point.x}:${point.y}`}>{String.fromCharCode(65 + point.x)}{point.y + 1}</option>)}</select><select aria-label="סוג המלכודת להצבה" value={hostTrapType} onChange={(event) => setHostTrapType(event.target.value)}>{Object.values(ALL_TRAPS).filter(type=>!type.special).map((trap) => <option key={trap.id} value={trap.id}>{trap.name} · {trap.price}</option>)}</select><button disabled={terminal || Boolean(visit.pendingAction) || !selectedOwnerTile} onClick={placeOwnerTrap}>הציבו מלכודת</button><small>המלכודת תופיע במפה ותפעל בביקור הנוכחי. המחיר ומגבלת הבנייה הקיימים נאכפים.</small></section>}
        {detectedTraps.length > 0 && <details className="visit-details"><summary>סכנות שזוהו ({detectedTraps.length})</summary><div className="equipment-detections">{detectedTraps.map((trap) => <span key={trap.id}>{EQUIPMENT_CATALOG[Object.values(visit.equipment?.tools ?? {}).find((tool) => EQUIPMENT_CATALOG[tool.id]?.compatibleTrapTypes.includes(trap.trapType))?.id]?.name}: {detectionDescription(trap)}</span>)}</div></details>}<details className="visit-details"><summary>יומן ותוצאות</summary>
          <section className="visit-summary"><span className="visit-kicker">תוצאות בזמן אמת</span><div><span>זמן משחק</span><b>{gameplayTime}</b></div><div><span>צעדים</span><b>{guest.stepsTaken}</b></div><div><span>מלכודות שהופעלו</span><b>{trapsFound}</b></div><div><span>נזק מצטבר</span><b>{guest.damageTaken}</b></div><div><span>חיפושי מסלול מחדש</span><b>{visit.reroutes}</b></div></section>
          <section className="visit-log"><span className="visit-kicker">יומן ביקור מלא</span>{visit.events.length ? <ol>{[...visit.events].reverse().map((entry, index) => <li key={`${visit.id}-${visit.events.length - 1 - index}-${entry.turn}-${entry.type}`}><i />{entry.message}</li>)}</ol> : <p>הביקור התחיל. האורח ממתין לפקודה.</p>}</section>
          {terminal && <section className="visit-score-panel"><span className="visit-kicker">ניקוד ביקור</span><b>{score.total}</b><small>יעילות {score.efficiency} · חיים {score.survival} · התמודדות {score.handledTraps} · ציוד {score.equipment} · השלמה {score.completion}</small></section>}
        </details>
      </aside></FloatingInspector>}
    </WorkspaceFrame>
    <VisitNotifications warning={nearbyTrapWarning} notice={perkNotice} iso={iso} onDismiss={dismissNotice} />
    {isActive && visit.pendingAction && <TrapDecisionDialog trap={pendingTrap} tools={pendingTools} actionKind={visit.pendingAction.kind} disabled={decisionSubmitting} onResolve={resolveTrapDecision} />}
    {isActive && discoveries.length>0 && <Discovery entries={discoveries} visit={visit} close={()=>reveal([])}/>}
    {challengeHouse && terminal && <ChallengeResults guestResultRef={iso ? guestResultRef : null} house={challengeHouse} visit={visit} onReplay={onRestart} onHouses={() => onHome(visit)} />}
  </main>
}




