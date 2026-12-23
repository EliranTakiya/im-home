import { glow } from './manor.js'

// Select only existing sconces. No trap data enters the ambient light pass.
export function localLight(lights,x,y) {
  let strength=0, offset=0
  for(const [lx,ly] of lights){
    const dx=x-lx, dy=y-ly-65
    const weight=Math.max(0,1-(dx*dx+dy*dy)/55000)
    offset+=weight*dx
    strength+=weight
  }
  return {amount:Math.min(1,strength),dx:offset/(1+strength)}
}

export function createContactLight(){
  const tile=document.createElement('canvas')
  tile.width=320
  tile.height=200
  const b=tile.getContext('2d')
  glow(b,100,100,100,'#f9a24662')
  glow(b,260,100,54,'#070415de')
  return (c,lights,x,y,lift=0)=>{
    const {dx,amount}=localLight(lights,x,y)
    c.save()
    c.translate(x,y)
    c.scale(1,.44)
    c.globalAlpha=.22+.38*amount
    c.drawImage(tile,0,0,200,200,-100-dx*.44,-123,200,200)
    c.globalAlpha=(.46+amount*.3)*(1-lift/70)
    c.drawImage(tile,206,46,108,108,dx*.45-54,-45,108,108)
    c.restore()
  }
}

export function createAtmosphere(){
  const halo=document.createElement('canvas')
  halo.width=halo.height=200
  const b=halo.getContext('2d')
  glow(b,100,100,98,'#ff851638')
  glow(b,100,100,21,'#ffcc63ed')
  const mote=document.createElement('canvas')
  mote.width=mote.height=12
  glow(mote.getContext('2d'),6,6,6,'#ffd180cf')
  return (c,lights,t,visible,quality)=>{
    c.save()
    c.globalCompositeOperation='lighter'
    for(const [x,y] of lights){
      if(!visible(x,y,125)) continue
      const radius=92+5*Math.sin(t*.007+x)+3*Math.sin(t*.013+y)
      c.drawImage(halo,x-radius,y-radius,2*radius,2*radius)
      for(let i=0;i<6*quality;i++){
        const drift=i>2
        const phase=(t/(drift?4800:1800)+x*.011+i*.373)%1
        const u=x+Math.sin(i+x+t*.0016)*(drift?54:14)
        const v=y+(drift?65:0)-phase*(drift?96:50)
        c.globalAlpha=Math.sin(Math.PI*phase)*(drift?.48:1)
        c.drawImage(mote,u-3,v-3,6,6)
      }
      c.globalAlpha=1
    }
    c.restore()
  }
}
