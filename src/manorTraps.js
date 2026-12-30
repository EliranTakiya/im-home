import {detects} from './treasures.js'
import {runes} from './runes.js'
import {specials} from './specialTraps.js'
import { equipmentDetectsTrap } from './equipment.js'
import { glow, project, sprite } from './manor.js'

const colors={gas:'#9aff62',electric:'#56caff',door:'#ffa735',floor:'#ff4545'}
export const flashMs=780

export function trapVisual(trap,visit,age){
  const state=visit.trapStates[trap.id]
  const detected=detects(visit,trap)||equipmentDetectsTrap(visit.equipment,trap,visit.guest.position)
  const activeGas=trap.trapType==='gas' && state?.triggered && state.gasTurnsRemaining>0
  const burst=state?.triggered ? Math.max(0,1-age/flashMs) : 0
  if(trap.visibility==='hidden' && !detected && !activeGas && !burst) return null
  return {state,area:detected || activeGas,burst,color:colors[trap.trapType]??specials[trap.trapType]?.color}
}

const shapes=new Map()
function path(d){
  if(!shapes.has(d)) shapes.set(d,new Path2D(d))
  return shapes.get(d)
}

export function paintTrap(c,img,trap,visual,t,quality){
  const {state,area,burst,color}=visual
  const [x,y]=project(trap)
  const type=trap.trapType
  const lift=Math.sin(burst*Math.PI)
  c.save()
  c.translate(x,y)
  if(type==='gas' && area){
    const r=trap.effect?.radius??1
    for(let i=-r;i<=r;i++) for(let j=-r;j<=r;j++)
      glow(c,(i-j)*64,(i+j)*32,54,'#8aff4b55')
  }
  if(state?.triggered && !burst && !state.gasTurnsRemaining && !state.lockedTurnsRemaining && !state.requiresKey) c.globalAlpha=.44
  glow(c,0,0,65+lift*66,color+'77')
  c.strokeStyle=color
  c.lineWidth=2
  c.fillStyle='#110d20ca'
  const plate=path('M-55 0L0 -27 55 0 0 27Z')
  c.fill(plate)
  c.stroke(plate)
  if(specials[type]){
    c.save()
    c.fillStyle=color
    c.font='bold 40px serif'
    c.textAlign='center'
    c.shadowColor=color
    c.shadowBlur=6
    const index=specials[type].index
    if(index>=0){
      c.translate(0,-lift*(index%5)*4)
      c.rotate(lift*(index%2?1:-1)*(.12+index*.04))
    }
    if(runes[type]){
      c.save()
      c.translate(0,-25*lift)
      c.scale(1.38,1.38)
      c.stroke(path(runes[type]))
      c.restore()
      if(burst && quality===1){
        c.save()
        c.globalAlpha=burst
        const count=3+index%6
        for(let i=0;i<count;i++){
          c.rotate(Math.PI*2/count)
          const reach=18+(1-burst)*(30+index)
          c.fillRect(reach,-2,4+index%5,3)
        }
        c.restore()
      }
    }else c.fillText(specials[type].glyph,0,10-25*lift)
    for(let i=-2;(!runes[type]||burst>0)&&i<=2;i++){
      c.beginPath()
      c.moveTo(i*14,8)
      c.lineTo(type==='laser'?-i*14:i*17,-8-lift*(type==='fire'?55+15*Math.sin(t+i):42))
      c.stroke()
    }
    c.restore()
  }else if(type==='door'){
    sprite(c,img,'door',0,12,70+lift*32)
    // Twin sliding bolts meet at the latch as the door locks.
    if(burst || state?.lockedTurnsRemaining || state?.requiresKey){
      const gap=burst ? 15*Math.max(0,burst-.65)/.35 : 0
      for(const sign of [-1,1]){
        c.fillStyle='#361809'
        c.fillRect(sign*(gap+11)-11,-34,22,8)
        c.fillStyle='#ffcb72'
        c.fillRect(sign*(gap+11)-11,-33,22,3)
      }
      glow(c,0,-31,10+lift*30,'#ffc164cc')
    }
  }else if(type==='floor'){
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){
      c.save()
      c.translate((i-j)*15,(i+j)*8)
      c.scale(1,1+lift*1.4)
      c.fillStyle='#f0d6c3'
      c.fill(path('M-5 3L0 -26 5 3Z'))
      c.fillStyle='#685567'
      c.fill(path('M0 3L0 -26 5 3Z'))
      c.restore()
    }
    if(burst){
      c.lineWidth=2
      c.stroke(path('M-50 1L-30 -3 -18 3 0 -7 12 1 26 -4 47 0'))
    }
  }else if(type==='electric'){
    c.shadowColor=color
    c.shadowBlur=8
    c.lineWidth=4+lift*4
    c.stroke(path('M6 -20L-11 2H3L-5 18 16 -4H2Z'))
    if(burst){
      c.lineWidth=2
      c.strokeStyle='#e7fbff'
      for(const sign of [-1,1]){
        c.beginPath()
        c.moveTo(sign*44,0)
        for(let i=1;i<=6;i++)
          c.lineTo(sign*(44-i*7+Math.sin(i*71+Math.floor(t/54))*9),-lift*i*14)
        c.stroke()
      }
    }
  }else{
    for(let i=0;i<Math.ceil(8*quality);i++)
      glow(c,Math.sin(i*7+t*.003)*(25+lift*38),-(t/23+i*17)%(47+lift*64),24+lift*12,'#aeff76aa')
  }
  if(burst){
    c.globalAlpha=burst
    c.beginPath()
    c.ellipse(0,0,95-65*burst,46-32*burst,0,0,Math.PI*2)
    c.stroke()
    for(let i=0;i<20*quality;i++){
      const u=Math.cos(i*7)*(1-burst)*85
      const v=-lift*(24+i*4)
      glow(c,u,v,9,color)
      c.fillStyle='white'
      c.fillRect(u,v,2,4)
    }
  }
  c.restore()
}
