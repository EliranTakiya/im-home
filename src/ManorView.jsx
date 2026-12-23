import { useEffect, useRef, useState } from 'react'
import painting from './assets/graphics upgrade.png'
import { startScene } from './manorMotion.js'
import { floorDirections } from './manorDirections.js'
import './ManorView.css'

export default function ManorView({compound,visit,onMove}) {
  const canvas=useRef(null)
  const arrows=useRef(null)
  const press=useRef(null)
  const lastMove=useRef(-Infinity)
  const frame=useRef({})
  const drag=useRef(null)
  const [error,setError]=useState(false)
  useEffect(()=>{
    const current=frame.current
    if(current.visit?.guest.position.x!==visit.guest.position.x ||
       current.visit?.guest.position.y!==visit.guest.position.y) current.pan=[0,0]
    Object.assign(current,{compound,visit})
  },[compound,visit])
  useEffect(()=>{
    const image=new Image()
    let stop
    const current=frame.current
    current.zoom=3
    image.onload=()=>{stop=startScene(canvas.current,image,()=>current,arrows.current)}
    image.onerror=()=>setError(true)
    image.src=painting
    return ()=>{image.onload=image.onerror=null;stop?.()}
  },[])
  function zoom(factor){
    const view=frame.current
    view.zoom=Math.max(1,Math.min(6,view.zoom*factor))
    view.pan=[0,0]
  }
  function pan(e){
    if(!drag.current || frame.current.zoom===1) return
    const view=frame.current
    const ratio=e.target.width/e.target.clientWidth
    view.pan=[e.clientX,e.clientY].map((p,i)=>{
      const limit=[e.target.width,e.target.height][i]*view.zoom/2
      return Math.max(-limit,Math.min(limit,view.pan[i]+(drag.current[i]-p)*ratio))
    })
    drag.current=[e.clientX,e.clientY]
  }
  const disabled=visit.outcome!=='active' || Boolean(visit.pendingAction)
  function activate(e,direction){
    const now=e.timeStamp
    const start=press.current
    press.current=null
    if(disabled || now-lastMove.current<280) return
    if(e.detail && (!start || start.button!==e.currentTarget ||
      Math.hypot(e.clientX-start.x,e.clientY-start.y)>10)) return
    lastMove.current=now
    onMove(direction)
  }
  return <div className="manor">
    <canvas ref={canvas} aria-label={`מפת האחוזה · ${visit.guest.position.x+1}, ${visit.guest.position.y+1}`}
      onPointerDown={e=>{e.target.setPointerCapture(e.pointerId);drag.current=[e.clientX,e.clientY]}}
      onPointerMove={pan} onLostPointerCapture={()=>{drag.current=null}} />
    {error && <strong>טעינת התמונה נכשלה. חזרו לתצוגת 2D.</strong>}
    <span ref={arrows} className="floor-arrows" role="group" aria-label="תנועה על המפה" hidden={disabled || error}>
      {floorDirections.map(({direction,label,dx,dy,angle})=>
        <button key={direction} type="button" aria-label={label} disabled={disabled}
          style={{left:`calc(var(--spacing) * ${dx/64})`,top:`calc(var(--spacing) * ${dy/64})`}}
          onPointerDown={e=>{
            press.current=e.isPrimary ? {button:e.currentTarget,x:e.clientX,y:e.clientY} : null
          }}
          onPointerCancel={()=>{press.current=null}}
          onClick={e=>activate(e,direction)}>
          <svg viewBox="0 0 36 36" aria-hidden="true" style={{transform:`rotate(${angle}rad)`}}>
            <path d="M3 14H17L14 6L33 18L14 30L17 22H3Z" />
          </svg>
        </button>)}
    </span>
    <div dir="ltr">
      <button aria-label="הקטנה" onClick={()=>zoom(.75)}>−</button>
      <button aria-label="כל הבית" onClick={()=>zoom(0)}>⌂</button>
      <button aria-label="הגדלה" onClick={()=>zoom(1.333)}>+</button>
    </div>
  </div>
}
