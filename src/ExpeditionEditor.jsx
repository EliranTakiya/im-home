import DesignStudio from './DesignStudio.jsx'
import {useRef,useState} from 'react'
import {isWalkableTile} from './navigation.js'
import {templates,siteFor,validSites} from './expedition.js'
import './ExpeditionEditor.css'

export default function ExpeditionEditor({compound,update,apply}){
  const dialog=useRef(null)
  const [kind,setKind]=useState('checkpoint')
  const [seconds,setSeconds]=useState(35)
  const [gate,setGate]=useState('')
  const [concealed,setConcealed]=useState(false)
  const [direction,setDirection]=useState('1,0')
  const [exit,setExit]=useState(null)
  const map=compound.map,sites=map.adventureSites??[]
  function place(x,y){
    const found=sites.find(s=>s.x===x&&s.y===y)
    if(found) return update({adventureSites:sites.filter(s=>s!==found)})
    if(sites.length>=24)return
    if(kind==='secret'&&!exit){setExit({x,y});return}
    const s=siteFor(kind,x,y,seconds)
    if(kind==='secret') s.exit=exit
    if(kind==='door'){
      const [dx,dy]=direction.split(',').map(Number)
      s.to={x:x+dx,y:y+dy}
    }
    if(s.type==='chest'){
      if(gate) s.requires=[gate]
      if(concealed) s.hidden=true
    }
    update({adventureSites:[...sites,s]})
    setExit(null)
  }
  return <>
    <button type="button" className="edit-option" onClick={()=>dialog.current.showModal()}>✧ עיצוב ומסע</button>
    <dialog className="exp-editor" ref={dialog}>
      <button onClick={()=>dialog.current.close()}>חזרה לעורך</button>
      <h3>תחנות מסע · {sites.length}/24</h3>
      <details><summary>סטודיו לעיצוב הבית</summary><DesignStudio compound={compound} apply={apply}/></details>
      <h3>תחנות, חפצים ומעברים</h3><select aria-label="סוג תחנה" value={kind} onChange={e=>{setKind(e.target.value);setExit(null)}}>
        {Object.entries(templates).map(([id,t])=><option key={id} value={id}>{t.name}</option>)}
      </select>
      {kind==='timed'&&<select aria-label="משך אתגר" value={seconds} onChange={e=>setSeconds(+e.target.value)}>{[20,35,60].map(n=><option key={n} value={n}>{n} שניות</option>)}</select>}
      {kind==='door'&&<label>כיוון המעבר<select value={direction} onChange={e=>setDirection(e.target.value)}>
        <option value="1,0">מזרח</option><option value="-1,0">מערב</option><option value="0,-1">צפון</option><option value="0,1">דרום</option>
      </select></label>}
      {['chest','vault'].includes(kind)&&<>
        <label>תנאי פתיחה<select value={gate} onChange={e=>setGate(e.target.value)}>
          <option value="">ללא אתגר מקדים</option>
          {sites.map((s,i)=>s.challenge&&<option key={s.id} value={s.id}>{i+1} · {s.name}</option>)}
        </select></label>
        <label><input type="checkbox" checked={concealed} onChange={e=>setConcealed(e.target.checked)}/>תיבה נסתרת</label>
      </>}
      <p>לחצו להצבה או להסרה. דלת דורשת מפתח כסף. כספת דורשת תיבת אספקה. בחדר נסתר בחרו קודם יציאה ואחר כך כניסה.</p>
      {exit&&<strong>בחרו כניסה לחדר הנסתר</strong>}
      <div className="exp-grid" style={{gridTemplateColumns:'repeat('+map.width+', minmax(44px,1fr))'}}>
        {Array.from({length:map.height*map.width},(_,i)=>{
          const x=i%map.width,y=Math.floor(i/map.width)
          const found=sites.find(s=>s.x===x&&s.y===y)
          return <button key={i} title={found?.name} disabled={!found&&(!isWalkableTile(compound,{x,y})||compound.items.some(t=>t.type==="trap"&&t.x===x&&t.y===y))} onClick={()=>place(x,y)}>{found?sites.indexOf(found)+1:sites.some(s=>s.exit?.x===x&&s.exit.y===y)?'✦':sites.some(s=>s.to?.x===x&&s.to.y===y)?'▥':'·'}</button>
        })}
      </div>
      <p>{sites.map((s,i)=>(i+1)+'. '+s.name).join(' · ')}</p>
      <strong>{validSites(compound,sites)?'התוכנית תקינה. שמרו בעורך הראשי.':'בדקו מפתחות, מעקפים, מיקומים ומרחק מהכניסה.'}</strong>
    </dialog>
  </>
}
