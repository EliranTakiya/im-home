import {observeSites,drawSite,actorAura} from './worldEffects.js'
import {protectionSince,paintProtection} from './adventureEffects.js'
import {siteGlyph} from './adventureConfig.js'
import { createCamera } from './manorCamera.js'
import { createContactLight, createAtmosphere } from './manorLight.js'
import { createGuardianPainter, guardianTimeline } from './manorGuardian.js'
import { createGuestMotion } from './guestMotion.js'
import { createGuestPainter } from './guestArt.js'
import { flashMs, paintTrap, trapVisual } from './manorTraps.js'
import { buildManor, glow, project } from './manor.js'

const clamp = x=>Math.max(0,Math.min(1,x))

// Estimate cadence before applying the cap, so a slow device can recover.
export function frameBudget(){
  let interval=16.7, previous, reduced=false
  return t=>{
    const delta=t-previous
    previous=t
    if(delta>0 && delta<180) interval+=.08*(delta-interval)
    if(interval>24) reduced=true
    if(interval<19) reduced=false
    return reduced ? 31 : 15
  }
}

export function startScene(canvas,img,read,resultRef,guestImage) {
  const c=canvas.getContext('2d')
  let {compound,visit}=read()
  const animateGuest=createGuestMotion(visit)
  const paintGuest=createGuestPainter(guestImage)
  const atmosphere=createAtmosphere()
  const contactLight=createContactLight()
  let scene=buildManor(compound,img,read().theme)
  let mapKey=JSON.stringify(compound.map)
  const background=document.createElement('canvas')
  const base=background.getContext('2d')
  let previousView
  let traps=compound.items.filter(item=>item.type==='trap')
  const budget=frameBudget()
  let pos=project(visit.guest.position)
  const lens=read().camera ?? createCamera()
  let last=0,request,finish=Infinity
  const guardian=guardianTimeline(visit)
  const paintGuardian=createGuardianPainter(img)
  const changes=new Map()
  const activations=new Map()
  let flash, flashAt=0
  let ratio=1
  const observer=new ResizeObserver(()=>{
    ratio=Math.min(window.devicePixelRatio || 1,2,Math.sqrt(2400000/Math.max(1,canvas.clientWidth*canvas.clientHeight)))
    canvas.width=Math.round(canvas.clientWidth*ratio)
    canvas.height=Math.round(canvas.clientHeight*ratio)
    previousView=null
  })
  observer.observe(canvas)
  const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  function draw(t){
    request=requestAnimationFrame(draw)
    const minimum=budget(t)
    if(t-last<minimum || !canvas.width || !canvas.height) return
    const quiet=motion?.matches || document.documentElement?.dataset?.motion==='reduced'
    const quality=quiet || minimum>15 || document.documentElement?.dataset?.detail==='low' ? .5 : 1
    const dt=Math.min(64,t-last)
    last=t
    const next=read()
    if(next.compound!==compound){
      compound=next.compound
      traps=compound.items.filter(item=>item.type==='trap')
      // Runtime trap placement also clones the map. Reuse its architecture.
      const key=JSON.stringify(compound.map)
      if(key!==mapKey){
        scene=buildManor(compound,img,read().theme)
        previousView=null
        mapKey=key
      }
    }
    if(next.visit!==visit){
      if(next.visit.outcome!==visit.outcome) finish=t
      for(const [id,s] of Object.entries(next.visit.trapStates)){
        if(s.triggered && !visit.trapStates[id]?.triggered){
          activations.set(id,t)
        }
      }
      observeSites(visit.adventure,next.visit.adventure,changes,t)
      for(const [id,time] of changes) if(t-time>800)changes.delete(id)
      const hit=protectionSince(next.visit,visit.adventure?.journal.length??0)
      if(hit){flash=hit;flashAt=t}
      visit=next.visit
    }
    const follow=(a,b,ms)=>b+(a-b)*Math.exp(-dt/ms)
    const target=project(visit.guest.position)
    const distance=Math.hypot(target[0]-pos[0],target[1]-pos[1])
    pos=distance>130?target:pos.map((v,i)=>follow(v,target[i],70))
    const {width:w,height:h}=canvas
    const view=lens.tick(pos,w/ratio,h/ratio,scene.bounds,dt)
    const {center:camera,zoom}=view
    const scale=view.scale*ratio
    c.setTransform(1,0,0,1,0,0)
    c.clearRect(0,0,w,h)
    const left=w/2-camera[0]*scale, top=h/2-camera[1]*scale
    if(previousView && previousView.left===left && previousView.top===top && previousView.scale===scale){
      if(!previousView.ready){
        if(background.width!==w) background.width=w
        if(background.height!==h) background.height=h
        base.setTransform(1,0,0,1,0,0)
        base.clearRect(0,0,w,h)
        base.setTransform(scale,0,0,scale,left,top)
        base.drawImage(scene.layer,0,0)
        previousView.ready=true
      }
      c.drawImage(background,0,0)
      c.setTransform(scale,0,0,scale,left,top)
    }else{
      previousView={left,top,scale}
      c.setTransform(scale,0,0,scale,left,top)
      c.drawImage(scene.layer,0,0)
    }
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
    const visible=(x,y,r)=>Math.abs(x-camera[0])<=w/(2*scale)+r && Math.abs(y-camera[1])<=h/(2*scale)+r
    atmosphere(c,scene.lights,t,visible,quality)
    for(const [id,time] of activations) if(t-time>=flashMs) activations.delete(id)
    for(const trap of traps){
      const [x,y]=project(trap)
      if(!visible(x,y,trap.trapType==='gas'?128*(trap.effect?.radius??1)+85:160)) continue
      const visual=trapVisual(trap,visit,t-(activations.get(trap.id)??-Infinity))
      if(visual) paintTrap(c,img,trap,visual,t,quality)
    }
    for(const site of visit.adventure?.sites ?? []){
      if(site.hidden) continue
      const [x,y]=project(site)
      if(!visible(x,y,70)) continue
      c.save()
      if(quality===1 && !site.to && site.status!=='done'){
        c.shadowColor=read().theme?.accent??'#ffcc66'
        c.shadowBlur=8
        c.translate(0,Math.sin(t/390+x)*3)
      }
      if(site.to){
        const [u,v]=project(site.to)
        c.translate((x+u)/2,(y+v)/2)
        c.strokeStyle=site.status==='done'?'#55ebbd':'#fa8659'
        c.lineWidth=5
        c.beginPath()
        c.moveTo(-27,site.x===site.to.x?-14:14)
        c.lineTo(27,site.x===site.to.x?14:-14)
        c.stroke()
      } else c.translate(x+31,y-14)
      if(site.to && site.x===site.to.x)c.scale(-1,1)
      drawSite(c,site,quiet?Infinity:t-(changes.get(site.id)??-Infinity),t,quality)
      c.fillStyle='#181423'
      c.strokeStyle=site.status==='done'?'#75e3bd':'#ffdc8a'
      c.lineWidth=2
      c.beginPath()
      c.arc(0,0,16,0,Math.PI*2)
      c.fill()
      c.stroke()
      c.fillStyle=c.strokeStyle
      c.font='bold 21px sans-serif'
      c.textAlign='center'
      c.textBaseline='middle'
      c.fillText(siteGlyph(site),0,1)
      c.restore()
    }
    for(const display of visit.exhibits??[]){
      const [x,y]=project(display)
      c.save()
      c.fillStyle='#543628'
      c.fillRect(x-18,y-17,36,19)
      c.fillStyle='#ffdd93'
      c.font='30px serif'
      c.textAlign='center'
      c.fillText(display.icon,x,y-18)
      c.restore()
    }
    const end=clamp((t-finish)/900)
    const won=visit.outcome==='completed'
    const [gx,gy]=project(visit.guardian?.position??visit.entrance)
    const spirit=guardian(visit,t)
    if(visible(gx+56,gy,210)){
      if(spirit.visible) contactLight(c,scene.lights,gx+56,gy)
      if(spirit.visible && quality===1)actorAura(c,gx+56,gy,t,spirit.fade*(.4+.4*Math.sin(t/630)),'#cc8cff')
      paintGuardian(c,gx+56,gy,t,spirit,end,!won)
    }
    const pose=animateGuest(visit,t)
    if(!visible(...pos,205) && !resultRef?.current) return
    contactLight(c,scene.lights,...pos,pose.lift)
    if(pose.hit || pose.salute){
      c.save()
      c.globalAlpha=Math.max(pose.hit,pose.salute*.42)
      glow(c,pos[0],pos[1]-48,107,pose.hit?'#ff34169a':'#ffd87a99')
      c.restore()
    }
    if(quality===1)actorAura(c,...pos,t,Math.max(pose.salute,pose.hit,pose.stride*.18,pose.kneel*.32),pose.hit||pose.kneel?'#ff6a49':'#ffda94')
    paintGuest(c,pos,pose,resultRef?.current)
    paintProtection(c,pos,flash,t-flashAt)
  }
  function visibility(){
    if(request!=null) cancelAnimationFrame(request)
    request=document.hidden?null:requestAnimationFrame(draw)
  }
  document.addEventListener?.('visibilitychange',visibility)
  visibility()
  return ()=>{
    document.removeEventListener?.('visibilitychange',visibility)
    if(request!=null) cancelAnimationFrame(request)
    observer.disconnect()
    background.width=background.height=0
  }
}
