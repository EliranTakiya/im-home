import {collected} from './treasures.js'
import {useState} from 'react'
import {loadChallengeProgress} from './challenges/progress.js'
import {AdventureSummary} from './AdventureHud.jsx'
import { calculateVisitScore } from './visitEngine.js'
import { evaluateChallengeMedal } from './challenges/progress.js'
import { elapsedGameplayMs, formatGameplayTime } from './gameTimer.js'
import { ActionFooter, WideModal } from './GameShell.jsx'
import './ChallengeResults.css'
import './PreparationUI.css'

const MEDALS = {
  gold: { title: 'מדליית זהב', glyph: '✦', copy: 'מסלול יעיל במיוחד.' },
  silver: { title: 'מדליית כסף', glyph: '◇', copy: 'ביצוע מדויק.' },
  bronze: { title: 'מדליית ארד', glyph: '◆', copy: 'האתגר הושלם.' },
}

export default function ChallengeResults({ house, visit, onReplay, onHouses, guestResultRef }) {
  const medal = evaluateChallengeMedal(house.id, visit)
  const score = calculateVisitScore(visit)
  const gameplayTime = formatGameplayTime(elapsedGameplayMs(visit))
  const success = Boolean(medal)
  const [previous]=useState(()=>loadChallengeProgress().houses[house.id]?.bestSteps)
  const record=success && Number.isInteger(previous) && visit.guest.stepsTaken<previous
  const label = `${house.name} · תוצאת ניסיון`
  const eyebrow = guestResultRef ? <>
    {label}
    <canvas ref={guestResultRef} aria-hidden="true" className="guest-result-pose" width="264" height="408" />
  </> : label
  return <WideModal title={success ? MEDALS[medal].title : 'האתגר לא הושלם'} eyebrow={eyebrow} className="challenge-result-dialog challenge-result-modal" footer={<ActionFooter className="challenge-result-actions"><button onClick={onHouses}>בחירת בתים</button><button className="result-replay" onClick={onReplay}>נסו שוב <span>↻</span></button></ActionFooter>}>
      {record&&<strong className="record-banner">שיא אישי חדש · שיפור של {previous-visit.guest.stepsTaken} צעדים</strong>}
      <span className={`challenge-result-medal ${success ? `result-${medal}` : 'result-failure'}`} aria-hidden="true">{success ? MEDALS[medal].glyph : '×'}</span>
      <p>{success ? MEDALS[medal].copy : visit.outcome === 'dead' ? 'נקודות החיים אזלו במהלך הביקור.' : 'הביקור הסתיים לפני השלמת היעד והחזרה לכניסה.'}</p>
      <div className="challenge-result-stats"><span><small>זמן משחק</small><b>{gameplayTime}</b></span><span><small>צעדים</small><b>{visit.guest.stepsTaken}</b></span><span><small>מסלול מינימלי</small><b>{visit.minimumSteps}</b></span><span><small>חיים שנותרו</small><b>{visit.guest.health}</b></span><span><small>ניקוד</small><b>{score.total}</b></span></div>
      {score.details&&<details className="adv-summary"><summary>פירוט הניקוד וההישגים</summary>
        {Object.entries({'יעילות':score.efficiency,'חיים':score.survival,'מלכודות':score.handledTraps,'ציוד':score.equipment,'השלמה':score.completion,...score.details.lines}).map(([key,n])=><p key={key}>{key} · {n}</p>)}
        <p>{score.details.titles.join(' · ')}</p>
      </details>}
      <details><summary>אוצרות חדשים בביקור</summary>{collected(visit).map(t=><p key={t.id}>{t.icon} {t.name} · {t.description}</p>)}</details>
      {visit.adventure && <AdventureSummary adventure={visit.adventure} />}
      <div className="challenge-result-reward"><small>{success ? 'הישג שנשמר' : 'פרס השלמה'}</small><b>{success ? `${house.title} · ${MEDALS[medal].title}` : 'לא הוענק פרס השלמה'}</b></div>
  </WideModal>
}
