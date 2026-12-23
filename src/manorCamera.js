const limit=(x,min,max)=>Math.max(min,Math.min(max,x))
const ease=(a,b,dt)=>Math.abs(a-b)<.02 ? b : b+(a-b)*Math.exp(-dt/104)
const defaultZoom=3

// World-space center, CSS-pixel gestures. No visit, input dispatch or game timer.
export function createCamera() {
  let center, bounds, size, fit, zoom=defaultZoom, goal=defaultZoom, max=6
  let tracking=true, recenter=false
  const pointers=new Map()
  const constrain=(v,i)=>{
    const [lo,hi]=bounds[i]
    const half=size[i]/(2*fit*zoom)
    return half*2>=hi-lo ? (lo+hi)/2 : limit(v,lo+half,hi-half)
  }
  function tick(position,width,height,rect,dt){
    bounds=rect
    size=[width,height]
    fit=Math.min(...rect.map(([lo,hi],i)=>size[i]/(hi-lo)))
    max=Math.min(6,height/(fit*220))
    // Recompute the initial framing from this viewport, even during rotation.
    goal=limit(recenter?defaultZoom:goal,1,max)
    zoom=limit(ease(zoom,goal,dt),1,max)
    const scale=fit*zoom
    const aim=[position[0],position[1]-65]
    if(!center) center=aim.map(constrain)
    center=center.map((v,i)=>{
      if(!tracking) return constrain(v,i)
      const margin=i===0?70:96
      const dead=recenter?0:Math.max(0,Math.min(size[i]*.115/scale,size[i]/(2*scale)-margin))
      const desired=constrain(limit(v,aim[i]-dead,aim[i]+dead),i)
      return constrain(ease(v,desired,dt),i)
    })
    if(recenter && zoom===goal && aim.every((v,i)=>center[i]===constrain(v,i))) recenter=false
    return {center,scale,zoom,tracking}
  }
  function focus(){
    pointers.clear()
    tracking=recenter=true
    goal=defaultZoom
  }
  function magnify(factor){
    tracking=recenter=false
    goal=limit(goal*factor,1,max)
  }
  function gesture(){
    const [a,b]=pointers.values()
    if(!b) return {mid:a,span:1}
    return {mid:a.map((v,i)=>(v+b[i])/2),span:Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))}
  }
  function down(id,p){
    if(pointers.size<2) pointers.set(id,p)
  }
  function move(id,p){
    if(!center || !pointers.has(id)) return
    const start=gesture()
    pointers.set(id,p)
    const next=gesture()
    tracking=recenter=false
    const before=fit*zoom
    goal=zoom=limit(zoom*next.span/start.span,1,max)
    // Hold the world point under the pinch midpoint while the fingers move.
    center=center.map((v,i)=>constrain(v+(start.mid[i]-size[i]/2)/before-
      (next.mid[i]-size[i]/2)/(fit*zoom),i))
  }
  return {tick,focus,magnify,down,move,up:id=>pointers.delete(id)}
}
