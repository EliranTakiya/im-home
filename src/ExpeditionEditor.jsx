import {compatible,reactions} from './environment.js'
import Treasury from './Treasury.jsx'
import {makePuzzle,topics} from './adultPuzzles.js'
import DesignStudio from './DesignStudio.jsx'
import {useRef,useState} from 'react'
import {isWalkableTile} from './navigation.js'
import {templates,siteFor,expeditionIssue} from './expedition.js'
import './ExpeditionEditor.css'

export default function ExpeditionEditor({compound,update,apply}){
  const dialog=useRef(null)
  const [link,connect]=useState('')
  const [penalty,setPenalty]=useState(0)
  const [prize,setPrize]=useState(5)
  const [category,setCategory]=useState(0)
  const [level,setLevel]=useState(0)
  const [limit,setLimit]=useState(3)
  const [maxHints,setHints]=useState(3)
  const [objective,title]=useState('')
  const [kind,setKind]=useState('checkpoint')
  const [seconds,setSeconds]=useState(35)
  const [gate,setGate]=useState('')
  const [concealed,setConcealed]=useState(false)
  const [direction,setDirection]=useState('1,0')
  const [clue,setClue]=useState('')
  const [risk,setRisk]=useState(false)
  const [exit,setExit]=useState(null)
  const map=compound.map,sites=map.adventureSites??[]
  const issue=expeditionIssue(compound)
  const preview=templates[kind].challenge?makePuzzle(level*50+category*2):null
  function place(x,y){
    const found=sites.find(s=>s.x===x&&s.y===y)
    if(found) return update({adventureSites:sites.filter(s=>s!==found)})
    if(sites.length>=24)return
    if(kind==='secret'&&!exit){setExit({x,y});return}
    const s=siteFor(kind,x,y,seconds)
    if(objective.trim())s.name=objective.trim()
    if(s.challenge)Object.assign(s,{adult:true,level,category,limit,maxHints,penalty,prize})
    if(link&&kind==='choice'){
      const [element,id]=JSON.parse(link)
      Object.assign(s,{element,link:id})
    }
    if(clue.trim())s.evidence=clue.trim()
    if(kind==='secret'){s.exit=exit;s.risk=risk}
    if(kind==='door'){
      const [dx,dy]=direction.split(',').map(Number)
      s.to={x:x+dx,y:y+dy}
    }
    if(s.type==='chest'){

      if(concealed) s.hidden=true
    }
    if(gate&&sites.some(t=>t.id===gate))s.requires=[gate]
    update({adventureSites:[...sites,s]})
    setExit(null)
  }
  return <>
    <button type="button" className="edit-option" onClick={()=>dialog.current.showModal()}>✧ עיצוב ומסע</button>
    <dialog className="exp-editor" ref={dialog}>
      <button onClick={()=>dialog.current.close()}>חזרה לעורך</button>
      <Treasury/>
      <h3>תחנות מסע · {sites.length}/24</h3>
      <details><summary>סטודיו לעיצוב הבית</summary><DesignStudio compound={compound} apply={apply}/></details>
      <label>סיוע בניווט לתחנות<select value={map.guidance??'none'} onChange={e=>update({guidance:e.target.value})}>
        <option value="none">ללא</option><option value="partial">כיוון בלבד</option><option value="clear">כיוון ומרחק</option>
      </select></label>
      <label>שם המשימה<input maxLength={50} value={objective} onChange={e=>title(e.target.value)}/></label>
      <h3>תחנות, חפצים ומעברים</h3><select aria-label="סוג תחנה" value={kind} onChange={e=>{setKind(e.target.value);setGate('');setExit(null)}}>
        {Object.entries(templates).map(([id,t])=><option key={id} value={id}>{t.name}</option>)}
      </select>
      {kind==='choice'&&<label>פעולת סביבה<select value={link} onChange={e=>connect(e.target.value)}>
        <option value="">ללא חיבור</option>
        {Object.entries(reactions).flatMap(([key,r])=>compound.items.filter(t=>compatible(key,t)).map(t=><option key={key+t.id} value={JSON.stringify([key,t.id])}>{r.name} · {t.name} ({t.x+1},{t.y+1})</option>))}
      </select></label>}
      {templates[kind].challenge&&<fieldset><legend>מנגנון החידה</legend>
        <label>תחום<select value={category} onChange={e=>setCategory(+e.target.value)}>{topics.map((t,i)=><option key={t} value={i}>{t}</option>)}</select></label>
        <label>קושי<select value={level} onChange={e=>setLevel(+e.target.value)}>{['קל','רגיל','קשה'].map((t,i)=><option value={i} key={t}>{t}</option>)}</select></label>
        <label>ניסיונות<select value={limit} onChange={e=>setLimit(+e.target.value)}>{[1,2,3,4].map(x=><option key={x}>{x}</option>)}</select></label>
        <label>רמזים<select value={maxHints} onChange={e=>setHints(+e.target.value)}>{[0,1,2,3].map(x=><option key={x}>{x}</option>)}</select></label>
        <label>מחיר טעות בחיים<select value={penalty} onChange={e=>setPenalty(+e.target.value)}>{[0,2,5].map(x=><option key={x}>{x}</option>)}</select></label>
        <label>פרס צעדים אפשרי<select value={prize} onChange={e=>setPrize(+e.target.value)}>{[2,3,4,5].map(x=><option key={x}>{x}</option>)}</select></label>
        <details><summary>דוגמת חידה ופתרון</summary><p>{preview.question}</p><p dir={preview.rtl?'rtl':'ltr'}>{preview.line} {preview.switches?.join(' / ')} {preview.evidence?.join(' · ')}</p><b>פתרון הדוגמה · <bdi dir="ltr">{preview.answer}</bdi></b></details>
      </fieldset>}
      {kind==='timed'&&<select aria-label="משך אתגר" value={seconds} onChange={e=>setSeconds(+e.target.value)}>{[20,35,60].map(n=><option key={n} value={n}>{n} שניות</option>)}</select>}
      {kind==='door'&&<label>כיוון המעבר<select value={direction} onChange={e=>setDirection(e.target.value)}>
        <option value="1,0">מזרח</option><option value="-1,0">מערב</option><option value="0,-1">צפון</option><option value="0,1">דרום</option>
      </select></label>}
      {(templates[kind].challenge||['door','secret','chest','vault'].includes(kind))&&<>
        <label>תנאי פתיחה<select value={gate} onChange={e=>setGate(e.target.value)}>
          <option value="">ללא אתגר מקדים</option>
          {sites.map((s,i)=>s.challenge&&<option key={s.id} value={s.id}>{i+1} · {s.name}</option>)}
        </select></label>
        {['chest','vault'].includes(kind)&&<label><input type="checkbox" checked={concealed} onChange={e=>setConcealed(e.target.checked)}/>תיבה נסתרת</label>}
      </>}
      <label>עדות לחקירה (לפחות שתי תחנות)<input maxLength={120} value={clue} onChange={e=>setClue(e.target.value)}/></label>
      {kind==='secret'&&<label><input type="checkbox" checked={risk} onChange={e=>setRisk(e.target.checked)}/>מעבר מסוכן בתשלום חיים</label>}
      <p>לחצו להצבה או להסרה. דלת דורשת מפתח כסף. כספת דורשת תיבת אספקה. בחדר נסתר בחרו קודם יציאה ואחר כך כניסה.</p>
      {exit&&<strong>בחרו כניסה לחדר הנסתר</strong>}
      <div className="exp-grid" style={{gridTemplateColumns:'repeat('+map.width+', minmax(44px,1fr))'}}>
        {Array.from({length:map.height*map.width},(_,i)=>{
          const x=i%map.width,y=Math.floor(i/map.width)
          const found=sites.find(s=>s.x===x&&s.y===y)
          return <button key={i} aria-invalid={!!found&&issue?.site===found} title={found&&issue?.site===found?issue.text:found?.name} disabled={!found&&(!isWalkableTile(compound,{x,y})||compound.items.some(t=>t.type==="trap"&&t.x===x&&t.y===y))} onClick={()=>place(x,y)}>{found?sites.indexOf(found)+1:sites.some(s=>s.exit?.x===x&&s.exit.y===y)?'✦':sites.some(s=>s.to?.x===x&&s.to.y===y)?'▥':'·'}</button>
        })}
      </div>
      <p>{sites.map((s,i)=>(i+1)+'. '+s.name).join(' · ')}</p>
      <strong role="status">{issue?.text??"התוכנית תקינה. שמרו בעורך הראשי."}</strong>
    </dialog>
  </>
}
