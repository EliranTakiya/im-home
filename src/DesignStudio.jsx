import {useState,useEffect,useRef} from 'react'
import {appearance,styles,props,grains} from './appearance.js'
import {buildManor} from './manor.js'
import atlas from './assets/graphics upgrade.png'

export default function DesignStudio({compound,apply}){
  const [draft,set]=useState(()=>appearance(compound.appearance))
  const [room,select]=useState('')
  const canvas=useRef(null)
  useEffect(()=>{
    let live=true
    const img=new Image()
    img.onload=()=>{
      if(!live)return
      const {layer}=buildManor(compound,img,draft)
      const c=canvas.current.getContext('2d')
      c.clearRect(0,0,536,300)
      c.drawImage(layer,0,0,536,300)
    }
    img.src=atlas
    return ()=>{live=false}
  },[compound,draft])
  const update=(k,value)=>set(appearance(k==='style'?{style:value}:{...draft,[k]:value}))
  const menu=(title,k,list)=><label>{title} <select value={draft[k]} onChange={e=>update(k,e.target.value)}>{Object.entries(list).map(([id,name])=><option key={id} value={id}>{Array.isArray(name)?name[0]:name}</option>)}</select></label>
  return <section className="atelier">
    <canvas ref={canvas} width="536" height="300" style={{width:'100%',maxHeight:'36dvh',objectFit:'contain',background:'#100f1e'}}/>
    <fieldset><legend>סגנון וחומרים</legend>
    {menu('סגנון בסיס (מאפס טיוטה)','style',styles)}
    {menu('רצפה','grain',grains)}{menu('קירות','masonry',grains)}
    {menu('פתח','door',{arch:'קשת',square:'מלבני'})}
    {menu('ריהוט וקישוט','prop',props)}</fieldset>
    <fieldset><legend>צבעי הבית והחדרים</legend>
    {Object.entries({wall:'קיר',floor:'רצפה',accent:'תאורה'}).map(([id,name])=><label key={id}>{name}<input type="color" value={draft[id]} onChange={e=>update(id,e.target.value)}/></label>)}
    <select aria-label="גוון לחדר" value={room} onChange={e=>select(e.target.value)}><option value="">גוון לחדר</option>{compound.map.rooms.map(r=><option key={r.id} value={r.id}>{r.label??r.id}</option>)}</select>
    {room&&<input aria-label="צבע חדר" type="color" value={draft.rooms[room]??draft.floor} onChange={e=>update('rooms',{...draft.rooms,[room]:e.target.value})}/>}
    </fieldset><fieldset><legend>אווירה וצליל</legend>{menu('מוזיקה','music',styles)}
    {['ambient','lights'].map(k=><label key={k}><input type="checkbox" checked={draft[k]} onChange={e=>update(k,e.target.checked)}/>{k==='lights'?'לפידים':'צלילי סביבה'}</label>)}
    </fieldset><button onClick={()=>apply(draft)}>החלת עיצוב לפני שמירה בעורך</button>
  </section>
}
