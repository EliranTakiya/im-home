export const auraMs=780
const palette={equipment:'#53c9ff',ward:'#ffcf45',shield:'#cca2ff'}

// Journal ids are local to a visit. A new view starts at the current cursor.
export function protectionSince(visit,cursor) {
  const hits=visit.adventure?.journal.slice(cursor).filter(e=>e.type==='protection')
  if(!hits?.length) return null
  return {id:hits.at(-1).id,colors:[...new Set(hits.map(e=>palette[e.kind]))]}
}

export function paintProtection(c,[x,y],flash,age) {
  if(!flash || age>=auraMs) return
  const phase=age/auraMs
  c.save()
  c.translate(x,y-52)
  flash.colors.forEach((color,i)=>{
    c.globalAlpha=Math.min(1,(1-phase)*2)
    c.strokeStyle=color
    c.shadowColor=color
    c.shadowBlur=9
    c.lineWidth=3
    c.beginPath()
    c.ellipse(0,0,39+phase*9+i*6,60+phase*9+i*6,0,0,Math.PI*2)
    c.stroke()
    c.globalAlpha=.1*(1-phase)+Math.max(0,.44-phase*3)
    c.fillStyle=color
    c.fill()
  })
  c.restore()
}
