import {useEffect, useImperativeHandle, useRef, useState} from 'react'
import {floorDirections} from './manorDirections.js'
import {compassLight, healingSince, highlightedArrow, relativeArrows} from './compassFeedback.js'
import CompassDial from './CompassDial.jsx'
import './Compass.css'

const emptyUses=[]
export default function ManorPad({disabled,onMove,visit,feedback,iso=true}) {
  const press=useRef(null)
  const lastMove=useRef(-Infinity)
  const [pulse,setPulse]=useState(null)
  const [healing,setHealing]=useState(false)
  const uses=visit.adventure?.inventory.uses ?? emptyUses
  const [cursor,setCursor]=useState(uses.length)
  const [pendingHeal,setPendingHeal]=useState(false)

  useImperativeHandle(feedback,()=>({
    attempt(command,facing,blocked){
      const arrow=highlightedArrow(iso,command,facing)
      setPulse({arrow,blocked})
    }
  }),[iso])
  useEffect(()=>{
    if(!pulse) return
    const timer=setTimeout(()=>setPulse(null),pulse.blocked?420:260)
    return ()=>clearTimeout(timer)
  },[pulse])
  if(cursor!==uses.length){
    setCursor(uses.length)
    if(healingSince(uses,cursor)) setPendingHeal(true)
  }
  useEffect(()=>{
    if(!pendingHeal) return
    // The potion is used inside a modal. Let the wave play once the dial is visible.
    const dialog=document.querySelector('.adventure-dialog[open]')
    const show=()=>{setPendingHeal(false);setHealing(true)}
    if(dialog) dialog.addEventListener('close',show,{once:true})
    const timer=dialog?null:setTimeout(show,0)
    return ()=>{clearTimeout(timer);dialog?.removeEventListener('close',show)}
  },[pendingHeal])
  useEffect(()=>{
    if(!healing) return
    const timer=setTimeout(()=>setHealing(false),1000)
    return ()=>clearTimeout(timer)
  },[healing])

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

  const light=compassLight(visit,pulse?.blocked,healing)
  return <div className={(iso?'manor-pad':'visit-direction-pad')+' arc-compass'} dir="ltr"
    role="group" aria-label={iso?'תנועה לפי כיוון המסך':'תנועת האורח'} data-light={light}>
    <div className="arc-wheel">
      <CompassDial iso={iso}/>
      {(iso?floorDirections:relativeArrows).map(({direction,label,dx,dy})=>{
        const x=Math.sign(dx),y=Math.sign(dy)
        const unit=iso?25:26
        const style={left:(50+x*unit)+'%',top:(50+y*unit)+'%','--bearing':Math.atan2(y,x)+'rad'}
        return <button key={direction} type="button" aria-label={label} title={label} disabled={disabled}
          data-sound={iso?undefined:'gameplay'} className="arc-key" style={style}
          data-direction={direction} data-lit={pulse?.arrow===direction}
          onPointerDown={e=>{
            press.current=e.isPrimary ? {button:e.currentTarget,x:e.clientX,y:e.clientY} : null
          }}
          onPointerCancel={()=>{press.current=null}}
          onClick={e=>activate(e,direction)}>
          <span className="arc-bearing" aria-hidden="true">
            <svg viewBox="0 0 48 48">
              <path d="M3 17H20L13 4L45 24L13 44L20 31H3L8 24Z" stroke="#15151b" strokeWidth="3" strokeLinejoin="round"/>
              <path d="M3 17H20L13 4L45 24L13 44L20 31H3L8 24Z" fill="currentColor"/>
              <path d="M13 4L45 24L28 24Z M3 17H20L28 24H8Z" fill="#fff" opacity=".8"/>
              <path d="M3 31L8 24H28L45 24L20 31Z" fill="#152432" opacity=".52"/>
            </svg>
          </span>
        </button>
      })}
      <span className="arc-hub" aria-hidden="true"/>
    </div>
  </div>
}
