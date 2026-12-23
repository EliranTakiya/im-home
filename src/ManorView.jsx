import { useEffect, useRef, useState } from 'react'
import painting from './assets/graphics upgrade.png'
import { startScene } from './manorMotion.js'
import guestFront from './assets/guest-front.png'
import './ManorView.css'

export default function ManorView({compound,visit}) {
  const canvas=useRef(null)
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
    const front=new Image()
    let cancelled=false
    image.src=painting
    front.src=guestFront
    Promise.all([image.decode(),front.decode()]).then(()=>{
      if(!cancelled) stop=startScene(canvas.current,image,()=>current,front)
    }).catch(()=>{if(!cancelled) setError(true)})
    return ()=>{cancelled=true;stop?.()}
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
  return <div className="manor">
    <canvas ref={canvas} aria-label={`מפת האחוזה · ${visit.guest.position.x+1}, ${visit.guest.position.y+1}`}
      onPointerDown={e=>{e.target.setPointerCapture(e.pointerId);drag.current=[e.clientX,e.clientY]}}
      onPointerMove={pan} onLostPointerCapture={()=>{drag.current=null}} />
    {error && <strong>טעינת התמונה נכשלה. חזרו לתצוגת 2D.</strong>}
    <div dir="ltr">
      <button aria-label="הקטנה" onClick={()=>zoom(.75)}>−</button>
      <button aria-label="כל הבית" onClick={()=>zoom(0)}>⌂</button>
      <button aria-label="הגדלה" onClick={()=>zoom(1.333)}>+</button>
    </div>
  </div>
}
