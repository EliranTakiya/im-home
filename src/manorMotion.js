import { equipmentDetectsTrap } from './equipment.js'
import { buildManor, glow, project, sprite, frontSprite } from './manor.js'

const clamp = x=>Math.max(0,Math.min(1,x))
const colors={gas:'#9aff62',electric:'#56caff',door:'#ffa735',floor:'#ff4545'}

function hazard(c,img,trap,state,age,t,detected) {
  const [x,y]=project(trap)
  const type=trap.trapType
  const color=colors[type]
  const burst=1-clamp(age/780)
  const lift=Math.sin(burst*Math.PI)
  c.save()
  c.translate(x,y)
  if(type==='gas' && (state?.gasTurnsRemaining || detected)){
    const r=trap.effect?.radius??1
    for(let i=-r;i<=r;i++) for(let j=-r;j<=r;j++)
      glow(c,(i-j)*64,(i+j)*32,54,'#8aff4b55')
  }
  if(state?.triggered && !burst && !state.gasTurnsRemaining && !state.lockedTurnsRemaining && !state.requiresKey) c.globalAlpha=.44
  glow(c,0,0,65+lift*66,color+'88')
  c.strokeStyle=color
  c.lineWidth=3
  c.fillStyle='#110d20ca'
  const plate=new Path2D('M-55 0L0 -27 55 0 0 27Z')
  c.fill(plate)
  c.stroke(plate)
  if(type==='door') sprite(c,img,'door',0,12,70+lift*48)
  else if(type==='floor'){
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){
      c.save()
      c.translate((i-j)*15,(i+j)*8)
      c.scale(1,1+lift*1.4)
      c.fillStyle='#f0d6c3'
      c.fill(new Path2D('M-5 3L0 -26 5 3Z'))
      c.fillStyle='#685567'
      c.fill(new Path2D('M0 3L0 -26 5 3Z'))
      c.restore()
    }
  } else if(type==='electric'){
    c.shadowColor=color
    c.shadowBlur=9
    c.lineWidth=4+lift*4
    c.stroke(new Path2D('M6 -20L-11 2H3L-5 18 16 -4H2Z'))
  } else {
    for(let i=0;i<9;i++) glow(c,Math.sin(i*7+t*.003)*25,-(t/23+i*17)%47,24,'#aeff76aa')
  }
  if(burst) for(let i=0;i<26;i++){
    const u=Math.cos(i*7)*(1-burst)*85
    const v=-lift*(24+i*4)
    glow(c,u,v,10,color)
    c.fillStyle='white'
    c.fillRect(u,v,2,4)
  }
  c.restore()
}

export function guestPose(facing) {
  return {
    front: facing==='south' || facing==='east',
    flip: facing==='south' || facing==='west',
    angle: ({north:-1,east:1,south:3,west:5}[facing]??-1)*Math.PI/4,
  }
}

function actor(c,img,guardian,point,facing,t,stride,hit,interact,end,won,front,turn) {
  const [x,y]=point
  const color=guardian?'#ff302b':'#ffbf43'
  const jump=won?Math.abs(Math.sin(end*Math.PI*2))*32:0
  c.save()
  c.translate(x,y)
  c.fillStyle='#0c071bb0'
  c.strokeStyle=color
  c.shadowColor=color
  c.shadowBlur=12
  c.lineWidth=3
  c.beginPath()
  c.ellipse(0,0,39,18,0,0,7)
  c.fill()
  c.stroke()
  c.shadowBlur=0
  if(!guardian){
    c.save()
    c.scale(1,.5)
    c.rotate(turn.angle)
    c.fillStyle='#fff1ae'
    c.fill(new Path2D('M62 0L44 -12 48 0 44 12Z'))
    c.restore()
  }
  c.translate(0,3-Math.abs(stride)*7-jump+interact*9)
  c.rotate(stride*.065+interact*.18-hit*.22+(won?0:end*1.35))
  const h=(guardian?128:116)+Math.sin(t*.003)*2
  if(guardian) sprite(c,img,'guardian',0,0,h,false,stride)
  else {
    const pose=guestPose(turn.progress<.5?turn.from:facing)
    c.scale(1-.32*Math.sin(turn.progress*Math.PI),1)
    sprite(c,pose.front?front:img,pose.front?'front':'guest',0,0,h,pose.flip,stride)
  }
  if(hit) glow(c,0,-60,78,'#ff302baa')
  if(won && end) glow(c,0,-h,60,color+'99')
  c.restore()
}

export function startScene(canvas,img,read,frontImage) {
  const c=canvas.getContext('2d')
  let {compound,visit}=read()
  const front=frontSprite(frontImage)
  const turn={from:visit.guest.facing,angle:guestPose(visit.guest.facing).angle,started:-Infinity}
  let scene=buildManor(compound,img)
  let pos=project(visit.guest.position), camera=pos, zoom=1
  let last=0,request,damage=-Infinity,interaction=-Infinity,finish=Infinity
  let presence=visit.guardian?.phase==='present'?1:0
  const activations=new Map()
  let ratio=1
  const observer=new ResizeObserver(()=>{
    ratio=Math.min(window.devicePixelRatio,2)
    canvas.width=Math.round(canvas.clientWidth*ratio)
    canvas.height=Math.round(canvas.clientHeight*ratio)
  })
  observer.observe(canvas)
  function draw(t){
    request=requestAnimationFrame(draw)
    if(t-last<15 || !canvas.width || !canvas.height) return
    const dt=Math.min(64,t-last)
    last=t
    const next=read()
    if(next.compound!==compound){
      compound=next.compound
      scene=buildManor(compound,img)
    }
    if(next.visit!==visit){
      if(next.visit.guest.facing!==visit.guest.facing){
        turn.from=visit.guest.facing
        turn.started=t
      }
      if(next.visit.guest.health<visit.guest.health) damage=t
      if(next.visit.outcome!==visit.outcome) finish=t
      for(const [id,s] of Object.entries(next.visit.trapStates)){
        if(s.triggered && !visit.trapStates[id]?.triggered){
          activations.set(id,t)
          interaction=t
        }
      }
      visit=next.visit
    }
    const follow=(a,b,ms)=>b+(a-b)*Math.exp(-dt/ms)
    const target=project(visit.guest.position)
    const distance=Math.hypot(target[0]-pos[0],target[1]-pos[1])
    pos=distance>130?target:pos.map((v,i)=>follow(v,target[i],70))
    const {width:w,height:h}=canvas
    const fit=Math.min(w/2144,h/1200)
    zoom=follow(zoom,next.zoom,115)
    const scale=fit*zoom
    const focus=clamp((zoom-1)*2)
    const rise=Math.min(60,Math.max(0,(h/2-28*ratio)/scale-32))
    camera=camera.map((v,i)=>follow(v,[1072,600][i]*(1-focus)+(pos[i]+(i?-rise:0))*focus+next.pan[i]/scale,100))
    const progress=clamp((t-turn.started)/165)
    turn.progress=progress*progress*(3-2*progress)
    const from=guestPose(turn.from).angle
    const delta=guestPose(visit.guest.facing).angle-from
    turn.angle=from+Math.atan2(Math.sin(delta),Math.cos(delta))*turn.progress
    c.setTransform(1,0,0,1,0,0)
    c.clearRect(0,0,w,h)
    c.setTransform(scale,0,0,scale,w/2-camera[0]*scale,h/2-camera[1]*scale)
    c.drawImage(scene.layer,0,0)
    if(zoom<1.5){
      c.save()
      c.globalAlpha=clamp((1.5-zoom)*2)
      c.font='bold 15px sans-serif'
      c.textAlign='center'
      c.scale(1/scale,1/scale)
      for(const room of compound.map.rooms){
        const [x,y]=project(room)
        const width=c.measureText(room.label).width+16
        c.fillStyle='#110c19cf'
        c.fillRect(x*scale-width/2,y*scale-31,width,22)
        c.fillStyle='#ffdaad'
        c.fillText(room.label,x*scale,y*scale-15)
      }
      c.restore()
    }
    c.globalCompositeOperation='lighter'
    for(const [x,y] of scene.lights){
      if(Math.abs(x-camera[0])>w/(2*scale)+100 || Math.abs(y-camera[1])>h/(2*scale)+100) continue
      glow(c,x,y,86+8*Math.sin(t*.008+x),'#ff81153c')
      glow(c,x,y,18,'#ffcc63ed')
      for(let i=0;i<4;i++) glow(c,x+Math.sin(i+x+t*.002)*14,y-(t/30+x+i*13)%50,3,'#ffbf69bb')
    }
    c.globalCompositeOperation='source-over'
    for(const trap of compound.items){
      if(trap.type!=='trap') continue
      const [x,y]=project(trap)
      if(Math.abs(x-camera[0])>w/(2*scale)+260 || Math.abs(y-camera[1])>h/(2*scale)+260) continue
      const state=visit.trapStates[trap.id]
      const detected=equipmentDetectsTrap(visit.equipment,trap,visit.guest.position)
      const age=t-(activations.get(trap.id)??-Infinity)
      if(trap.visibility!=='hidden'||detected||age<780||state?.gasTurnsRemaining)
        hazard(c,img,trap,state,age,t,detected)
    }
    const end=clamp((t-finish)/900)
    const won=visit.outcome==='completed'
    presence=follow(presence,visit.guardian?.phase==='present'?1:0,170)
    const gesture=Math.sin(clamp((t-interaction)/480)*Math.PI)
    if(presence>.01){
      const [x,y]=project(visit.entrance)
      c.globalAlpha=presence
      actor(c,img,true,[x+46,y-58*(1-presence)],'west',t,Math.sin(t*.03)*(1-presence),0,gesture,end,!won)
      c.globalAlpha=1
    }
    actor(c,img,false,pos,visit.guest.facing,t,Math.sin(t*.034)*clamp(distance/15),1-clamp((t-damage)/440),gesture,end,won,front,turn)
  }
  request=requestAnimationFrame(draw)
  return ()=>{cancelAnimationFrame(request);observer.disconnect()}
}
