import {actorScale} from './manorScale.js'

import { glow, sprite } from './manor.js'

const clamp = x => Math.max(0,Math.min(1,x))
const ink = {
  'spectator-control':'#ac84ff',
  'trap-reinforcement':'#ffb846',
  'trap-map':'#53dde0',
}

// Observe committed events only. Mounting or resuming never replays a perk.
export function guardianTimeline(initial) {
  let present = initial.guardian?.phase === 'present'
  let seen = initial.perks?.events?.length ?? 0
  let transition = present ? null : -Infinity
  let cast = -Infinity, perk
  return (visit,t) => {
    const visible = visit.guardian?.phase === 'present'
    if (transition === null || visible !== present) {
      transition = t
      present = visible
      cast = -Infinity
    }
    const events = visit.perks?.events ?? []
    for(let i=seen; i<events.length; i++){
      const e = events[i]
      if(visible && e.type==='perk-activated' && e.role==='owner'){
        cast=t
        perk=e.perkId
      }
    }
    seen=events.length
    return {visible, fade:clamp((t-transition)/480), pulse:clamp((t-cast)/860), perk}
  }
}

function ring(c,r,color) {
  c.beginPath()
  c.ellipse(0,0,r,r*.46,0,0,Math.PI*2)
  c.strokeStyle=color
  c.lineWidth=2
  c.stroke()
}

export function createGuardianPainter(image) {
  // Layer engraved black steel, a split visor and ruby gorget over the
  // original cloak. Bake all rigid detail once at double resolution.
  let plate
  function armor() {
    if(plate) return plate
    plate=document.createElement('canvas')
    plate.width=320
    plate.height=364
    const b=plate.getContext('2d')
    // Transform translations are backing pixels, including the foot anchor.
    b.setTransform(2,0,0,2,plate.width/2,plate.height-8)
    sprite(b,image,'guardian',0,0,152)
    function metal(path,fill,stroke='#d2aa72'){
      const p=new Path2D(path)
      b.fillStyle=fill
      b.fill(p)
      b.strokeStyle=stroke
      b.lineWidth=1.2
      b.stroke(p)
    }
    const steel=b.createLinearGradient(-42,-145,-1,-100)
    ;['#d3e3ff','#323553','#10101d','#7b7191','#141323'].forEach((v,i)=>steel.addColorStop(i/4,v))
    metal('M-39 -135L-43 -160 -32 -149 -22 -171 -14 -149 -2 -159 -8 -134 -23 -128Z',steel)
    metal('M-37 -136L-23 -142 -9 -136 -13 -116 -25 -108 -35 -118Z','#100d1b')
    metal('M-36 -132L-26 -127 -13 -132 -17 -126 -27 -124Z','#fff3ba','#ff4235')
    metal('M-44 -117L-27 -109 -9 -119 5 -113 -1 -93 -21 -80 -38 -93Z',steel)
    metal('M-22 -111L-14 -101 -21 -90 -29 -101Z','#cd1a38')
    metal('M-21 -107L-18 -101 -23 -97Z','#ffe3b9','#ff7759')
    metal('M-36 -110L-48 -121 -63 -105 -56 -91 -43 -96Z',steel)
    metal('M-8 -113L10 -126 29 -107 19 -93 2 -99Z',steel)
    metal('M-44 -97L-58 -102 -50 -104Z','#df9440')
    metal('M0 -105L20 -111 11 -104Z','#df9440')
    return plate
  }
  return (c,x,y,t,state,end,won)=>{
    const {visible,fade,pulse,perk}=state
    if(!visible && fade===1) return
    c.save()
    c.translate(x,y)
    c.scale(actorScale,actorScale)
    // After retreat only embers remain, never a hidden character.
    if(fade<1){
      c.globalAlpha=1-fade
      ring(c,36+fade*42,'#ff7246')
      for(let i=0;i<12;i++) glow(c,Math.sin(i*4)*46,-fade*(55+i*9),6,'#ff592ead')
    }
    if(visible){
      c.globalAlpha=fade
      const breath=Math.sin(t*.0028)
      const power=Math.sin(Math.PI*pulse)
      const color=ink[perk]??'#ff5054'
      c.save()
      c.scale(1,.46)
      glow(c,0,0,61,'#02020bf5')
      c.restore()
      ring(c,42,'#ff4438')
      glow(c,0,-30,82,'#e91b2336')
      c.translate(0,-(1-fade)*24-(won?Math.abs(Math.sin(end*Math.PI*2))*32:0))
      c.rotate(won?0:end*1.35)
      c.drawImage(armor(),-80,-178-breath*2,160,182+breath*2)
      glow(c,-26,-127-breath*1.5,12,'#ff3b25ba')
      glow(c,-21,-101-breath,17+breath*2,'#ff422d88')
      if(pulse<1){
        c.globalAlpha*=power
        glow(c,-21,-100,86,color+'aa')
        c.translate(-21,-100)
        c.rotate(pulse*3)
        c.strokeStyle=color
        c.lineWidth=3
        for(let i=0;i<6;i++){
          c.rotate(Math.PI/3)
          c.strokeRect(14+26*pulse,-5,10,10)
        }
      }
    }
    c.restore()
  }
}
