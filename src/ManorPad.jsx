import { useRef } from 'react'
import { floorDirections } from './manorDirections.js'

export default function ManorPad({disabled,onMove}) {
  const press=useRef(null)
  const lastMove=useRef(-Infinity)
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
  return <div className="manor-pad" dir="ltr" role="group" aria-label="תנועה לפי כיוון המסך">
      {floorDirections.map(({direction,label,dx,dy})=>
        <button key={direction} type="button" aria-label={label} disabled={disabled}
          style={{gridColumn:dx<0?1:2,gridRow:dy<0?1:2}} data-direction={direction}
          onPointerDown={e=>{
            press.current=e.isPrimary ? {button:e.currentTarget,x:e.clientX,y:e.clientY} : null
          }}
          onPointerCancel={()=>{press.current=null}}
          onClick={e=>activate(e,direction)}>
          <svg viewBox="0 0 36 36" aria-hidden="true" style={{transform:`rotate(${Math.sign(dy)*(dx<0?135:45)}deg)`}}>
            <path d="M3 14H17L14 6L33 18L14 30L17 22H3Z" />
          </svg>
        </button>)}
    </div>
}
