import {recoverChallengeReturn} from './visitEngine.js'
import {createCombat} from './combat.js'
import {prepareRelics,loadProfile,exhibits} from './treasures.js'
import {readRecords} from './puzzleHistory.js'
import Citadel from './Citadel.jsx'
import {challengeAchievementStats} from './challenges/progress.js'
import { useCallback, useEffect, useState } from 'react'
import Builder from './Builder.jsx'
import {lazy,Suspense} from 'react'
import PerkSelection from './PerkSelection.jsx'
import EquipmentSelection from './EquipmentSelection.jsx'
import VisitSelection from './VisitSelection.jsx'
import ChallengeDifficulty from './ChallengeDifficulty.jsx'
import HostPerkBriefing from './HostPerkBriefing.jsx'
import ChallengeSummary from './ChallengeSummary.jsx'
import { GameShell } from './GameShell.jsx'
import OfficialLoadingScreen from './OfficialLoadingScreen.jsx'
import OrientationPrompt from './OrientationPrompt.jsx'
import AudioSettings from './AudioSettings.jsx'
import { audioManager, musicContextForScreen } from './audioManager.js'
import { createVisitEquipment, loadEquipmentStore } from './equipment.js'
import { createVisit, loadActiveVisit, saveActiveVisit } from './visitEngine.js'
import { startAdventure } from './challengeVisit.js'
import { CHALLENGE_HOUSES, getChallengeHouse } from './challenges/houses.js'
import { clearActiveChallenge, loadActiveChallenge, loadChallengeProgress, recordChallengeAttempt, rememberChallengeDestination, saveActiveChallenge, saveChallengeProgress } from './challenges/progress.js'
import { selectChallengeVisitTarget } from './visitSelection.js'
import { loadPerkStore, savePerkStore, syncGuestChallengePerkRewards } from './perks.js'
import './App.css'
import './CommandCenter.css'
import './VisitNavigation.css'
import './PhysicalButtons.css'

const VisitGame=lazy(()=>import('./VisitGame.jsx'))

function HomeMark() {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <path d="M5 18.5 20 6l15 12.5v15a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-15Z" stroke="currentColor" strokeWidth="2" />
      <path d="M15 35V22h10v13M3 19 20 5l17 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M29 9V5h4v7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function App() {
  const [screen, setScreen] = useState('loading')
  const [audioSettingsOpen, setAudioSettingsOpen] = useState(false)
  const [appReady, setAppReady] = useState(false)
  const [visit, setVisit] = useState(() => loadActiveVisit())
  const [visitDraft, setVisitDraft] = useState(null)
  const [visitSaveError, setVisitSaveError] = useState('')
  const [challengeProgress, setChallengeProgress] = useState(() => loadChallengeProgress())
  const stats=challengeAchievementStats(challengeProgress)
  const [activeChallenge, setActiveChallenge] = useState(() => loadActiveChallenge())
  const [challengeDraft, setChallengeDraft] = useState(null)

  useEffect(() => {
    const readyTask = window.setTimeout(() => setAppReady(true), 0)
    return () => window.clearTimeout(readyTask)
  }, [])

  useEffect(() => audioManager.attachLifecycleHandling(), [])

  useEffect(() => {
    let pressedSoundTarget = null
    let pointerDownAt = -Infinity
    const handleUserInteraction = (event) => {
      audioManager.unlockFromUserGesture()
      const target = event.target instanceof Element ? event.target.closest('button:not(:disabled),a[href],[role="button"]') : null
      if (target && target.dataset.sound !== 'none' && target.dataset.sound !== 'gameplay' && (target !== pressedSoundTarget || event.timeStamp - pointerDownAt > 1000)) audioManager.playUiClick(event.timeStamp)
      pressedSoundTarget = null
    }
    const pressedTarget = (event) => {
      if(event.target instanceof Element && event.target.closest('.preparation-game-shell button:disabled,.hero-actions button:disabled')){
        audioManager.unlockFromUserGesture()
        audioManager.playSound('close')
        return
      }
      const target = event.target instanceof Element ? event.target.closest('button:not(:disabled),a[href],[role="button"]') : null
      target?.classList.add('is-physically-pressed')
      if (target) {
        audioManager.unlockFromUserGesture()
        if (target.dataset.sound !== 'none' && target.dataset.sound !== 'gameplay') audioManager.playUiClick(event.timeStamp)
        pressedSoundTarget = target
        pointerDownAt = event.timeStamp
      }
    }
    const releasePressed = () => document.querySelectorAll('.is-physically-pressed').forEach((element) => element.classList.remove('is-physically-pressed'))
    const onKeyDown = (event) => {
      if (!['Enter', ' '].includes(event.key) || event.repeat) return
      const target = event.target instanceof Element ? event.target.closest('button:not(:disabled),a[href],[role="button"]') : null
      target?.classList.add('is-physically-pressed')
    }
    const onKeyUp = (event) => { if (['Enter', ' '].includes(event.key)) releasePressed() }
    const onPointerCancel = () => { pressedSoundTarget = null; releasePressed() }
    document.addEventListener('click', handleUserInteraction, true)
    document.addEventListener('pointerdown', pressedTarget, true)
    document.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('pointerup', releasePressed, true)
    window.addEventListener('pointercancel', onPointerCancel, true)
    window.addEventListener('blur', releasePressed)
    document.addEventListener('visibilitychange', releasePressed)
    document.addEventListener('keyup', onKeyUp, true)
    return () => {
      document.removeEventListener('click', handleUserInteraction, true)
      document.removeEventListener('pointerdown', pressedTarget, true)
      document.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('pointerup', releasePressed, true)
      window.removeEventListener('pointercancel', onPointerCancel, true)
      window.removeEventListener('blur', releasePressed)
      document.removeEventListener('visibilitychange', releasePressed)
      document.removeEventListener('keyup', onKeyUp, true)
    }
  }, [])

  const challengeDifficulty = activeChallenge?.visit?.guardian?.difficulty ?? activeChallenge?.visit?.difficulty ?? challengeDraft?.guardianDifficulty ?? 'normal'
  useEffect(() => {
    const context = musicContextForScreen(screen, challengeDifficulty)
    if (context) audioManager.setMusicContext(context)
    if(!['loading','visit','challenge-visit'].includes(screen)) audioManager.setScene({id:'old-manor',ambient:true})
  }, [screen, challengeDifficulty])

  const finishStartup = useCallback(() => setScreen('home'), [])

  function continueVisit() {
    const active = loadActiveVisit()
    if (!active) { setVisitSaveError('לא נמצא ביקור רגיל שמור ותקף להמשך. השמירה הקיימת לא נמחקה.'); return }
    setVisitSaveError('')
    setVisit(active)
    setScreen('visit')
  }

  function returnHome(session) {
    setVisit((current) => current ? { ...current, session } : current)
    setScreen('home')
  }

  function restartVisit() {
    setVisit(null)
    setScreen('visit-selection')
  }

  function continueToEquipment(selection) {
    setVisitDraft((draft) => ({ ...draft, perkSelection: selection }))
    setScreen('equipment')
  }

  function startVisitWithEquipment(selectedToolIds) {
    setVisitSaveError('')
    const target = visitDraft
    if (!target?.compound || target.visitType !== 'player-house' || target.mapSource !== 'player-house' || !target.houseId) return
    const session = createVisit(target.compound, { id: target.id, visitType: 'player-house', ownerMode: 'absent', mapSource: target.mapSource, houseId: target.houseId, perkSelection: target.perkSelection ?? {}, equipment: createVisitEquipment(loadEquipmentStore(), selectedToolIds) })
    try{session.exhibits=exhibits(target.compound,loadProfile())}catch{setVisitSaveError("לא ניתן לקרוא את האוצרות");return}
    if (!saveActiveVisit(target.compound, session)) {
      setVisitSaveError('לא ניתן לשמור את הביקור החדש. הביקור לא התחיל, והשמירה הקודמת נשארה ללא שינוי.')
      return
    }
    setVisit({ compound: target.compound, session })
    setVisitDraft(null)
    setScreen('visit')
  }

  function cancelVisitDraft() {
    setVisitDraft(null)
    setScreen('home')
  }

  function beginChallenge(house) {
    if (activeChallenge?.visit?.outcome === 'active') return
    const target = selectChallengeVisitTarget(challengeProgress, house?.id)
    if (!target) return
    const guestRewards = syncGuestChallengePerkRewards(loadPerkStore(), challengeProgress)
    if (guestRewards.grants.length) savePerkStore(guestRewards.store)
    const houseData = getChallengeHouse(target.houseId)
    setChallengeDraft({ ...target, id: globalThis.crypto?.randomUUID?.() ?? `challenge-${Date.now()}`, guardianDifficulty: houseData.guardianDifficulty })
    setScreen('challenge-difficulty')
  }

  function selectChallengeDifficulty(difficulty) {
    if (!challengeDraft || !['easy', 'normal', 'hard'].includes(difficulty)) return
    setChallengeDraft((current) => ({ ...current, guardianDifficulty: difficulty }))
    setScreen('challenge-host-perks')
  }

  function continueChallenge() {
    const active = loadActiveChallenge()
    if (!active || active.visit?.outcome !== 'active') {
      setVisitSaveError('לא נמצא ביקור AI Challenge שמור ותקף להמשך.')
      return
    }
    const visit = recoverChallengeReturn(active.compound, active.visit)
    setActiveChallenge(visit === active.visit ? active : {...active, visit, recovered: true})
    setScreen('challenge-visit')
  }

  function abandonChallenge() {
    clearActiveChallenge(globalThis.localStorage, activeChallenge?.visit?.id)
    setActiveChallenge(null)
  }

  function selectChallengeEquipmentPerks(selection) {
    setChallengeDraft((current) => {
      if (!current) return current
      const house = getChallengeHouse(current.houseId)
      return { ...current, perkSelection: { ...selection, owner: { profileId: `challenge-owner:${current.houseId}`, selectedIds: house?.guardianPerks ?? [] } } }
    })
    setScreen('challenge-equipment')
  }

  function selectChallengeEquipment(selectedToolIds) {
    setChallengeDraft((current) => current ? { ...current, selectedToolIds: [...selectedToolIds] } : current)
    setScreen('challenge-summary')
  }

  function startChallengeWithEquipment() {
    if (!challengeDraft) return
    if (challengeDraft.visitType !== 'challenge' || challengeDraft.mapSource !== 'challenge-catalog' || !getChallengeHouse(challengeDraft.houseId)) return
    const generated = startAdventure(challengeDraft, { recentPuzzles:readRecords().slice(-10).map(r=>r.index), id: challengeDraft.id, difficulty: challengeDraft.guardianDifficulty, perkSelection: challengeDraft.perkSelection ?? {}, equipment: createVisitEquipment(loadEquipmentStore(), challengeDraft.selectedToolIds ?? []), previousDestination: challengeProgress.houses[challengeDraft.houseId]?.lastDestination })
    if (!generated) { setVisitSaveError('לא נמצא מסלול בטוח. נסו שוב.'); return }
    const session=generated.visit
    try{prepareRelics(session,loadProfile());createCombat(session);session.previousBest=challengeProgress.houses[challengeDraft.houseId]?.bestSteps}catch{setVisitSaveError('לא ניתן לקרוא את האוצרות');return}
    const active = { version: 1, houseId: challengeDraft.houseId, houseVersion: getChallengeHouse(challengeDraft.houseId).version, compound: generated.compound, visit: session }
    if (!saveActiveChallenge(active)) return
    const nextProgress = rememberChallengeDestination(challengeProgress, challengeDraft.houseId, session.target)
    saveChallengeProgress(nextProgress)
    setChallengeProgress(nextProgress)
    setActiveChallenge(active)
    setChallengeDraft(null)
    setScreen('challenge-visit')
  }

  function finishChallengeAttempt(session, houseId) {
    const result = recordChallengeAttempt(challengeProgress, houseId, session)
    if (!result.ok) return
    const progressSaved = saveChallengeProgress(result.progress)
    if (progressSaved) {
      if(!result.duplicate){
        const before=challengeProgress.houses[houseId]
        const after=result.progress.houses[houseId]
        if(after?.completed&&!before?.completed)audioManager.playSound('unlock',session.id)
        if(after?.bestSteps!=null && after.bestSteps<(before?.bestSteps??Infinity))audioManager.playSound('record',session.id)
        if(result.progress.rewardLedger.length>challengeProgress.rewardLedger.length)audioManager.playSound('award',session.id)
      }
      const guestRewards = syncGuestChallengePerkRewards(loadPerkStore(), result.progress)
      if (guestRewards.grants.length) savePerkStore(guestRewards.store)
    }
    setChallengeProgress(result.progress)
    setActiveChallenge((current) => current ? { ...current, visit: session, finished: true } : current)
  }

  function leaveChallenge(session) {
    if (activeChallenge && session.outcome === 'active') {
      const updated = { ...activeChallenge, visit: session }
      saveActiveChallenge(updated)
      setActiveChallenge(updated)
    }
    setScreen('challenge-selection')
  }

  function restartChallenge() {
    const houseId = activeChallenge?.houseId
    const house = CHALLENGE_HOUSES.find((entry) => entry.id === houseId)
    if (!house) { setScreen('challenge-selection'); return }
    clearActiveChallenge(globalThis.localStorage, activeChallenge?.visit?.id)
    setActiveChallenge(null)
    const target = selectChallengeVisitTarget(challengeProgress, houseId)
    if (!target) { setScreen('challenge-selection'); return }
    const houseData = getChallengeHouse(target.houseId)
    setChallengeDraft({ ...target, id: globalThis.crypto?.randomUUID?.() ?? `challenge-${Date.now()}`, guardianDifficulty: houseData.guardianDifficulty })
    setScreen('challenge-difficulty')
  }

  return (
    <>
    <div style={{ display: screen === 'builder' ? 'block' : 'none' }} aria-hidden={screen !== 'builder'}>
      <Builder onHome={() => setScreen('home')} />
    </div>
    {visit && <div style={{ display: screen === 'visit' ? 'block' : 'none' }} aria-hidden={screen !== 'visit'}>
      <Suspense fallback={<p role="status">טוענים את הבית…</p>}>
        <VisitGame key={visit.session.id} compound={visit.compound} initialVisit={visit.session} onHome={returnHome} onRestart={restartVisit} isActive={screen === 'visit'} />
      </Suspense>
    </div>}
    {screen === 'visit-selection' && <VisitSelection mode="visit" onBack={() => setScreen('home')} />}
    {screen === 'challenge-selection' && <VisitSelection mode="challenge" progress={challengeProgress} activeChallenge={activeChallenge} onChallenge={beginChallenge} onContinueChallenge={continueChallenge} onAbandonChallenge={abandonChallenge} onBack={() => setScreen('home')} />}
    {screen === 'challenge-difficulty' && challengeDraft && <ChallengeDifficulty house={getChallengeHouse(challengeDraft.houseId)} value={challengeDraft.guardianDifficulty} onSelect={(difficulty) => setChallengeDraft((current) => current ? { ...current, guardianDifficulty: difficulty } : current)} onContinue={() => selectChallengeDifficulty(challengeDraft.guardianDifficulty)} onCancel={() => { setChallengeDraft(null); setScreen('challenge-selection') }} />}
    {screen === 'challenge-host-perks' && challengeDraft && <HostPerkBriefing house={getChallengeHouse(challengeDraft.houseId)} onContinue={() => setScreen('challenge-perks')} onBack={() => setScreen('challenge-difficulty')} />}
    {screen === 'challenge-perks' && challengeDraft && <PerkSelection key={challengeDraft.id} visitId={challengeDraft.id} challengeMode stepLabel="שלב 4 מתוך 7" continueLabel="שמרו Guest Perks והמשיכו לציוד" onStart={selectChallengeEquipmentPerks} onCancel={() => setScreen('challenge-host-perks')} />}
    {screen === 'challenge-equipment' && challengeDraft && <EquipmentSelection stepLabel="שלב 5 מתוך 7" continueLabel="שמרו ציוד והמשיכו לסיכום" onStart={selectChallengeEquipment} onCancel={() => setScreen('challenge-perks')} />}
    {screen === 'challenge-summary' && challengeDraft && <ChallengeSummary draft={challengeDraft} house={getChallengeHouse(challengeDraft.houseId)} onBack={() => setScreen('challenge-equipment')} onStart={startChallengeWithEquipment} />}
    {activeChallenge && <div style={{ display: screen === 'challenge-visit' ? 'block' : 'none' }} aria-hidden={screen !== 'challenge-visit'}>
      <Suspense fallback={<p role="status">טוענים את הבית…</p>}>
        <VisitGame key={activeChallenge.visit.id + (activeChallenge.recovered ? ':recovered' : '')} compound={activeChallenge.compound} initialVisit={activeChallenge.visit} challengeHouse={getChallengeHouse(activeChallenge.houseId)} onHome={leaveChallenge} onRestart={restartChallenge} onChallengeResult={finishChallengeAttempt} isActive={screen === 'challenge-visit'} />
      </Suspense>
    </div>}
    {screen === 'perks' && visitDraft && <PerkSelection key={visitDraft.id} visitId={visitDraft.id} onStart={continueToEquipment} onCancel={cancelVisitDraft} />}
    {screen === 'equipment' && visitDraft && <EquipmentSelection onStart={startVisitWithEquipment} onCancel={() => setScreen('perks')} startError={visitSaveError} />}
    {screen === 'loading' && <OfficialLoadingScreen appReady={appReady} onReady={finishStartup} />}
    <OrientationPrompt active={screen === 'home'} />
    <GameShell className={`command-center-shell ${screen === 'home' ? '' : 'shell-inactive'}`}><main className="game-shell command-center" dir="rtl" style={{ display: screen === 'home' ? 'block' : 'none' }}>
      <div className="night-view"><Citadel/><div className="motes"/></div><header className="topbar">
        <a className="brand" href="#home" aria-label="I’m Home — מסך הבית">
          <span className="brand-mark"><HomeMark /></span>
          <span className="brand-name">I’M <b>HOME</b><small>הבית הוא רק ההתחלה</small></span>
        </a>
        <nav className="top-nav" aria-label="ניווט ראשי">
          <a className="nav-active" href="#home">ראשי</a>
          <a href="#world">העולם</a>
          <a href="#about">על המשחק</a>
          <button type="button" className="audio-settings-trigger" onClick={() => {audioManager.playSound('open');setAudioSettingsOpen(true)}}>הגדרות</button>
        </nav>
        <div className="top-status"><span className="status-dot" /> <span>משחק מקומי</span><i /></div>
      </header>

      <section className="hero-section" id="home">
        <div className="hero-copy">
          <div className="eyebrow"><span /> הבית שלך. החוקים שלך.</div>
          <h1 dir="ltr">I’M <em>HOME</em></h1>
          <p className="hero-description">בנה מתחם שאי אפשר לשכוח. גלה את החולשות של אחרים. וכשמישהו מגיע אליך — תגרום לו להתחרט.</p>
          <div className="hero-actions">
            <button className="primary-button" onClick={() => setScreen('builder')}>
              <span>My Home · הבית שלי</span><span className="button-arrow" aria-hidden="true">←</span>
            </button>
            <button className="secondary-button" onClick={() => setScreen('challenge-selection')}><span className="play-icon">◆</span> AI Challenge · בתי אתגר</button>
            <button className="secondary-button" onClick={() => { setVisitSaveError(''); setScreen('visit-selection') }}><span className="play-icon">▶</span> Start a Visit · ביקור</button>
            <button className="secondary-button visit-coming-soon" disabled><span className="play-icon">⌂</span> Visit Other Players · Coming Soon · בקרוב</button>
            {visit?.session.outcome === 'active' && <button className="secondary-button" onClick={continueVisit}><span className="play-icon">▶</span> Continue Visit · ביקור רגיל</button>}
            {activeChallenge?.visit?.outcome === 'active' && <button className="secondary-button" onClick={continueChallenge}><span className="play-icon">▶</span> Continue AI Challenge · המשך אתגר</button>}
            {visitSaveError && <p className="home-visit-error" role="status">{visitSaveError}</p>}
            <a className="secondary-button" href="#world"><span className="play-icon">▶</span> גלו את העולם</a>
          </div>
          <div className="hero-footnote"><span className="footnote-line" /> המשחק נמצא בפיתוח <span className="footnote-separator">·</span> ההתקדמות נשמרת במכשיר</div>
        </div>

        <aside className="chronicle" aria-label="לוח מצב המשחק">
          <div><b>המסע שלי</b><span>{stats.completedHouses} מתוך {stats.houses.length} בתים</span></div>
          <progress aria-label="בתים שהושלמו" value={stats.completedHouses} max={stats.houses.length}/>
          <div><span>{stats.totalAttempts} ניסיונות</span><span>{stats.gold+stats.silver+stats.bronze} מדליות</span><span>{stats.achievements.length} הישגים</span></div>
        </aside>
      </section>

      <section className="feature-strip" id="world" aria-label="מה מחכה לכם">
        <div className="feature-intro"><span>העולם שבחוץ</span><p>החוקים פשוטים.<br />ההישרדות פחות.</p></div>
        <article className="feature-card"><span className="feature-number">01</span><span className="feature-icon">⌂</span><div><h2>בנה את הבית</h2><p>כל קיר, מלכודת והחלטה — שלך.</p></div><span className="feature-arrow">↗</span></article>
        <article className="feature-card"><span className="feature-number">02</span><span className="feature-icon crossed">⌁</span><div><h2>הגן על מה ששלך</h2><p>הפולשים מגיעים. תהיה מוכן.</p></div><span className="feature-arrow">↗</span></article>
        <article className="feature-card"><span className="feature-number">03</span><span className="feature-icon">◎</span><div><h2>מצא את החולשה</h2><p>לכל מבצר יש נקודת תורפה.</p></div><span className="feature-arrow">↗</span></article>
      </section>

      <footer className="footer" id="about"><span>© 2026 I’M HOME</span><span>אין כמו בבית. עד שמישהו מנסה להיכנס.</span><span className="version">גרסת פיתוח <i /> 0.1</span></footer>

    </main></GameShell>
    {audioSettingsOpen && <AudioSettings onClose={() => {audioManager.playSound('close');setAudioSettingsOpen(false)}} />}
    </>
  )
}

export default App

