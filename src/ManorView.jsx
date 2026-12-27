import { memo, useEffect, useRef, useState } from 'react'
import painting from './assets/graphics upgrade.png'
import explorer from './assets/guest-expedition.png'
import { startScene } from './manorMotion.js'
import { createCamera } from './manorCamera.js'
import './ManorView.css'

function ManorView({theme,compound,visit,resultRef}) {
  const canvas=useRef(null)
  const frame=useRef({})
  const [camera]=useState(createCamera)
  const [error,setError]=useState(false)
  useEffect(()=>{
    const current=frame.current
    Object.assign(current,{theme,compound,visit})
  },[theme,compound,visit])
  useEffect(()=>{
    const image=new Image()
    const guest=new Image()
    let stop
    const current=frame.current
    current.camera=camera
    let cancelled=false
    image.src=painting
    guest.src=explorer
    Promise.all([image.decode(),guest.decode()]).then(()=>{
      if(!cancelled) stop=startScene(canvas.current,image,()=>current,resultRef,guest)
    }).catch(()=>{if(!cancelled) setError(true)})
    return ()=>{cancelled=true;stop?.()}
  },[resultRef,camera])
  function point(e){
    const box=e.currentTarget.getBoundingClientRect()
    return [e.clientX-box.left,e.clientY-box.top]
  }
  return <div className="manor">
    <canvas ref={canvas} aria-label={`מפת האחוזה · ${visit.guest.position.x+1}, ${visit.guest.position.y+1}`}
      onPointerDown={e=>{
        e.currentTarget.setPointerCapture(e.pointerId)
        camera.down(e.pointerId,point(e))
      }}
      onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId)) camera.move(e.pointerId,point(e))}}
      onPointerUp={e=>camera.up(e.pointerId)} onPointerCancel={e=>camera.up(e.pointerId)}
      onLostPointerCapture={e=>camera.up(e.pointerId)} />
    {error && <strong>טעינת התמונה נכשלה. חזרו לתצוגת 2D.</strong>}
    <div dir="ltr">
      <button aria-label="הקטנה" onClick={()=>camera.magnify(.75)}>−</button>
      <button aria-label="כל הבית" onClick={()=>camera.magnify(0)}>⌂</button>
      <button aria-label="הגדלה" onClick={()=>camera.magnify(1.333)}>+</button>
      <button aria-label="איפוס המצלמה ומעקב אחר האורח" title="איפוס מצלמה" onClick={camera.focus}>◎</button>
    </div>
  </div>
}

export default memo(ManorView)
