import {glow} from './manor.js'

export function observeSites(before,after,changes,t){
  for(const site of after?.sites??[]){
    const prior=before?.sites.find(v=>v.id===site.id)
    if(prior && (prior.status!==site.status || prior.hidden!==site.hidden))changes.set(site.id,t)
  }
}
export function drawSite(c,site,elapsed,t,quality){
  const progress=Math.min(1,elapsed/650)
  const done=site.status==='done'
  c.save()
  if(site.type==='chest'){
    c.translate(-30,12)
    c.fillStyle='#211225'
    c.strokeStyle='#e4b767'
    c.lineWidth=2
    c.fillRect(-17,-12,34,18)
    c.strokeRect(-17,-12,34,18)
    c.fillStyle='#f0be66'
    for(const x of [-12,9])c.fillRect(x,-11,3,16)
    c.translate(-17,-12)
    c.rotate(done?-.63*progress:0)
    c.fillStyle='#7d4723'
    c.fillRect(0,-8,34,8)
    c.strokeRect(0,-8,34,8)
    c.fillStyle='#ffdd77'
    c.fillRect(14,-4,6,8)
  }else if(site.type==='door'){
    c.rotate(-.46)
    c.fillStyle='#20141f'
    c.strokeStyle='#daac68'
    for(const side of [-1,1]){
      c.fillRect(side*28-3,-27,6,32)
      c.strokeRect(side*28-3,-27,6,32)
      const width=25*(done?1-.86*progress:1)
      c.fillStyle='#483345'
      c.fillRect(side*25,-22,-width*side,24)
      c.strokeRect(side*25,-22,-width*side,24)
    }
  }
  c.restore()
  if(site.status==='playing'){
    c.save()
    c.rotate(t/780)
    c.strokeStyle='#ffb551'
    c.lineWidth=3
    c.beginPath()
    c.arc(0,0,21,0,4.7)
    c.stroke()
    c.restore()
  }
  if(progress>=1)return
  c.save()
  c.globalAlpha=1-progress
  const tint=({secret:'#c696ff',event:'#76ffd3',key:'#ace8ff',room:'#ffa354',timed:'#ffa354'})[site.type]??'#ffdc89'
  c.strokeStyle=tint
  c.lineWidth=3
  c.beginPath()
  if(site.type==='key'){
    c.arc(0,-26-progress*40,7,0,Math.PI*2)
    c.moveTo(0,-19-progress*40)
    c.lineTo(0,-4-progress*40)
    c.lineTo(6,-4-progress*40)
  }else if(site.type==='event'){
    for(let i=-1;i<=1;i++){
      c.moveTo(-35,i*12-progress*24)
      c.quadraticCurveTo(0,i*10+20-progress*24,40,i*8-progress*42)
    }
  }else c.ellipse(0,0,22+35*progress,14+24*progress,0,0,Math.PI*2)
  c.stroke()
  glow(c,0,-progress*20,58,tint+'aa')
  c.fillStyle=tint
  for(let n=0;n<12*quality;n++)c.fillRect(Math.cos(n*7)*progress*40,-progress*(32+n*5),3,5)
  c.restore()
}

export function actorAura(c,x,y,t,energy,tint){
  if(!energy)return
  c.save()
  c.globalAlpha=energy
  glow(c,x,y-33,64,tint+'59')
  c.fillStyle=tint
  for(let i=0;i<7;i++){
    const phase=t/430+i*2.4
    c.fillRect(x+Math.sin(phase)*26,y-(t/17+i*11)%77,2,3)
  }
  c.restore()
}
