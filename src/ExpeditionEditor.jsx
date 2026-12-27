import DesignStudio from './DesignStudio.jsx'
import {useRef,useState} from 'react'
import {isWalkableTile} from './navigation.js'
import {templates,siteFor,validSites} from './expedition.js'
import './ExpeditionEditor.css'

export default function ExpeditionEditor({compound,update,apply}){
  const dialog=useRef(null)
  const [kind,setKind]=useState('checkpoint')
  const [seconds,setSeconds]=useState(35)
  const [exit,setExit]=useState(null)
  const map=compound.map,sites=map.adventureSites??[]
  function place(x,y){
    const found=sites.find(s=>s.x===x&&s.y===y)
    if(found) return update({adventureSites:sites.filter(s=>s!==found)})
    if(kind==='secret'&&!exit){setExit({x,y});return}
    const s=siteFor(kind,x,y,seconds)
    if(kind==='secret') s.exit=exit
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
      <p>לחצו להצבה או להסרה. דלת נפתחת מזרחה ודורשת מפתח כסף. כספת דורשת תיבת אספקה. בחדר נסתר בחרו קודם יציאה ואחר כך כניסה.</p>
      {exit&&<strong>בחרו כניסה לחדר הנסתר</strong>}
      <div className="exp-grid" style={{gridTemplateColumns:'repeat('+map.width+', minmax(44px,1fr))'}}>
        {Array.from({length:map.height*map.width},(_,i)=>{
          const x=i%map.width,y=Math.floor(i/map.width)
          const found=sites.find(s=>s.x===x&&s.y===y)
          return <button key={i} title={found?.name} disabled={!found&&(!isWalkableTile(compound,{x,y})||compound.items.some(t=>t.x===x&&t.y===y))} onClick={()=>place(x,y)}>{found?sites.indexOf(found)+1:'·'}</button>
        })}
      </div>
      <p>{sites.map((s,i)=>(i+1)+'. '+s.name).join(' · ')}</p>
      <strong>{validSites(compound,sites)?'התוכנית תקינה. שמרו בעורך הראשי.':'בדקו מפתחות, מעקפים, מיקומים ומרחק מהכניסה.'}</strong>
    </dialog>
  </>
}
