import Seal from './Seal.jsx'
import {audioManager} from './audioManager.js'
import {archiveRelics} from './expedition.js'
import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {adventureStats,atSite,missingKey,availableSite,canTake,rewardText} from './adventure.js'
import {adventureConfig,siteGlyph} from './adventureConfig.js'
import './AdventureHud.css'

const tabs={goals:'משימות',bag:'תיק מסע',journal:'יומן'}
const states={done:'הושלמה',failed:'נכשלה',active:'פעילה',locked:'נעולה'}
const coordinate=p=>String.fromCharCode(65+p.x)+(p.y+1)

export function SiteMarker({sites,x,y}) {
  const s=sites.find(p=>!p.hidden && p.x===x && p.y===y)
  const edge=s?.to?{left:(50+50*(s.to.x-x))+'%',top:(50+50*(s.to.y-y))+'%',transform:'translate(-50%,-50%)'}:undefined
  return s && <span style={edge} className="adventure-marker" data-state={s.status} data-site={s.type} title={s.name}>{siteGlyph(s)}</span>
}

function Countdown({site,act}){
  const [left,setLeft]=useState(site.seconds)
  useEffect(()=>{
    const tick=()=>{
      const n=Math.max(0,Math.ceil((site.deadline-Date.now())/1000))
      if(n>0&&n<=5) audioManager.playSound('tick',site.id+':'+site.deadline+':'+n)
      setLeft(n)
      if(!n) act({id:site.id,type:'timeout',attempt:site.attempts})
    }
    const timer=setInterval(tick,200)
    return ()=>clearInterval(timer)
  },[site,act])
  return <b role="timer">◷ {left} שניות</b>
}

function Encounter({site,visit,compound,act}) {
  const send=(type,value)=>act({type,value,id:site.id,attempt:site.attempts})
  if(site.status==='done') return <p className="adv-success">✓ {site.name} · {site.selected?rewardText(site.selected):site.type==='secret'?'השריד נאסף':'הדלת פתוחה'}</p>
  if(site.status==='exhausted') return <p className="adv-error">הניסיונות אזלו. התחנה אינה חובה, אפשר להמשיך.</p>
  if(availableSite(visit)!==site) return null
  if(site.type==='secret') return <div className="adv-secret"><h3>✦ {site.name}</h3><p>מצאתם שריד נדיר. אספו אותו ובחרו כיצד להמשיך.</p>
    <button onClick={()=>send('stay')}>הישארו כאן</button>
    {site.exit && <button disabled={compound.items.some(t=>t.type==="trap"&&t.x===site.exit.x&&t.y===site.exit.y)} onClick={()=>send('pass')}>מעבר סודי אל {coordinate(site.exit)}</button>}</div>
  if(site.loot || site.type==='door'){
    const key=adventureConfig.items[site.key]
    return <>
      {key && <p className={missingKey(visit,site)?'adv-error':''}>{missingKey(visit,site)?'חסר ':'ברשותך '}{key.name} · {key.description}</p>}
      <div className="adv-options"><button disabled={!!missingKey(visit,site)} onClick={()=>send('open')}>
        {{door:'פתיחת הדלת',key:'איסוף המפתח',chest:'פתיחת התיבה'}[site.type]}
      </button></div>
    </>
  }
  if(site.puzzle && site.status!=='won') return <>
    <p className={site.status==='ready' && site.attempts?'adv-error':''}>
      {site.status==='ready' && site.attempts>0 && 'תשובה שגויה · '}נותרו {site.limit-site.attempts} ניסיונות
    </p>
    {site.status==='ready'?<button onClick={()=>send('start')}>{site.attempts?'ניסיון נוסף':'התחלת האתגר'}</button>:<>
      {site.deadline && <Countdown site={site} act={act}/>} <strong>{site.puzzle.question}</strong>
      <p dir="ltr" className="adv-sequence">{site.puzzle.line}</p>
      <div className="adv-options">{site.puzzle.options.map(o=><button key={o} onClick={()=>send('answer',o)}>{o}</button>)}</div>
    </>}
  </>
  return <>
    <p className="adv-success">{site.puzzle?'תשובה נכונה! בחרו פרס אחד':'בחרו דרך אחת · אפשר גם להמשיך ללא בחירה'}</p>
    <div className="adv-options">{site.rewards.map(r=><button key={r.id} disabled={!canTake(compound,visit,r)}
      onClick={()=>send('reward',r.id)}>{rewardText(r)}{r.item && ' · הגנה מפגיעה אחת'}</button>)}</div>
    <small>חיים עד למקסימום · אין כפל קמעות · בחירה אחת בלבד</small>
  </>
}

export function AdventureHud({visit,compound,act}) {
  const dialog=useRef(null)
  const [tab,setTab]=useState('goals')
  const a=visit.adventure
  const [records,setRecords]=useState([])
  useEffect(()=>{if(a.journal.some(e=>e.type==='relic')) archiveRelics(visit)},[a,visit])
  const site=availableSite(visit)
  const here=atSite(visit)
  const checkpoints=a.objectives.find(o=>o.type==='checkpoint')
  const items=Object.values(a.inventory.items).filter(i=>i.quantity)
  const open=name=>{
    if(name==='bag') setRecords(archiveRelics(visit))
    setTab(name)
    if(!dialog.current.open) dialog.current.showModal()
    dialog.current.scrollTop=0
  }
  return <>
    <button className="adv-launch" data-ready={!!site} aria-haspopup="dialog"
      aria-label={site?'פעולה בתחנה · '+site.name:'מסע · משימות, תיק ויומן'} onClick={()=>open(site?'site':'goals')}>
      <span>{missingKey(visit,site)?'נעול':site?'לפעולה':visit.stage==='returning'?'חזרה':'מסע'}</span>
      <b>⚑ {checkpoints?.progress??0}/{checkpoints?.total??0}</b>
    </button>
    {createPortal(<dialog className="adventure-dialog" ref={dialog} dir="rtl" aria-label="מסע האורח">
      <header><strong>מסע האורח · {visit.stepBudget-visit.guest.stepsTaken} צעדים נותרו</strong>
        <button aria-label="סגירת המסע" onClick={()=>dialog.current.close()}>×</button></header>
      <nav>{Object.entries(here?{site:here.name,...tabs}:tabs).map(([id,name])=>
        <button key={id} aria-pressed={id===tab} onClick={()=>open(id)}>{name}</button>)}</nav>
      <section key={tab}>
        {tab==='site' && here && <Encounter site={here} visit={visit} act={act} compound={compound}/>}
        {tab==='goals' && <>
          <strong>{visit.stage==='returning'?'חזרו לכניסה':'חפשו את היעד בבית'}</strong>
          {a.objectives.map(o=><p key={o.id}>{o.mandatory?'◆':'◇'} {o.name} · {o.progress}/{o.total} · {states[o.status]}</p>)}
          <small>◆ חובה · ◇ רשות · ⚑ אתגר · ⇄ בחירה · ▤ תיבה · ▣ תיבה נעולה · ⚿ מפתח · ▥ דלת</small>
          {a.sites.filter(s=>!s.hidden).map(s=><div key={s.id}>{siteGlyph(s)} {s.name} · {coordinate(s)}{s.to && ' ↔ '+coordinate(s.to)} {s.status==='exhausted'?'· הניסיונות אזלו':s.selected?'· '+rewardText(s.selected):s.visited?'· ביקרתם כאן':''}</div>)}
        </>}
        {tab==='bag' && <>{items.length?items.map(i=><p key={i.id}><Seal id={i.id}/> {i.name} × {i.quantity} · {i.description}
            {i.use==='heal' && <button disabled={visit.guest.health>=adventureConfig.maxHealth || !!visit.pendingAction}
              onClick={()=>act({type:'drink',id:i.id,receipt:a.inventory.uses.length})}>שתייה · עד {i.health} חיים</button>}
          </p>):<p>תיק המסע ריק כרגע.</p>}
          {Object.values(a.inventory.items).filter(i=>!i.quantity).map(i=><div key={i.id}>{i.name} · נוצל</div>)}
          {records.length>0&&<details><summary>אוסף אישי · {records.length}</summary>{records.map((r,i)=><p key={i}>✦ {r.name}</p>)}</details>}
          <small>פריטי המסע אינם תופסים מקום בתיק הציוד.</small></>}
        {tab==='journal' && (a.journal.length?[...a.journal].reverse().map(e=><p key={e.id}>צעד {e.step} · {e.text}</p>):<p>טרם נרשמו אירועים במסע.</p>)}
      </section>
    </dialog>,document.body)}
  </>
}

export function AdventureSummary({adventure}) {
  return <details className="adv-summary"><summary>סיכום המסע · תחנות, אתגרים ופרסים</summary>
    {Object.entries(adventureStats(adventure)).map(([name,n])=><div key={name}>{name} · {n}</div>)}
    {adventure.sites.filter(s=>s.selected).map(s=><div key={s.id}>{s.name} · {rewardText(s.selected)}</div>)}
  </details>
}
