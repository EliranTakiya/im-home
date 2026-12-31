import {findShortestPath, isWalkableTile, minimumVisitSteps} from '../navigation.js'
import {validSites, safeExpedition, siteFor} from '../expedition.js'

// Keep the authored door edges, story IDs and dependencies. Move only the anchors.
export function layoutFor(base, house, goal, random = Math.random) {
  const c = structuredClone(base)
  const {map,items} = c
  const sites = map.adventureSites
  const traps = items.filter(t=>t.type==='trap')
  const entrance = map.entrances[0]
  const exit = map.exits[0] ?? entrance
  const locked = {adventure:{sites}}
  const path = (a,b)=>findShortestPath(c,a,b,locked)
  const out = path(entrance,goal), back = path(goal,exit)
  if (!out.length || !back.length) return null
  const key = p=>p.x+','+p.y
  const fixed=sites.flatMap(s=>[s.to,s.exit,s.type==='door' && s]).filter(Boolean)
  if(fixed.some(p=>key(p)===key(goal)))return null
  const reserved = new Set([entrance,exit,goal,...fixed].map(key))
  const route = [...out,...back]
  const pool = []
  for(let y=0;y<map.height;y++) for(let x=0;x<map.width;x++){
    const p={x,y}
    if(!reserved.has(key(p)) && isWalkableTile(c,p)) pool.push(p)
  }
  function take(test){
    const options=pool.filter(test)
    if(!options.length) return null
    const p=options[Math.floor(random()*options.length)]
    pool.splice(pool.indexOf(p),1)
    return p
  }
  const distance=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))
  const danger=[]
  for(const t of traps){
    const radius=t.trapType==='gas'?t.effect?.radius??1:0
    const p=take(point=>![...route,...fixed].some(q=>distance(q,point)<=radius))
    if(!p)return null
    Object.assign(t,p)
    danger.push(q=>distance(p,q)<=radius)
  }
  for(const type of ['room','timed','choice','event','secret']){
    if(sites.some(s=>s.type===type))continue
    const extra=siteFor(type,0,0,house.order<=3?60:house.order>=10?20:35)
    extra.id=house.id+'-'+type
    if(type==='secret'){
      extra.exit=take(p=>!danger.some(test=>test(p)))
      if(!extra.exit)return null
      extra.name='שריד '+house.title
    }
    sites.push(extra)
  }
  for(const s of sites){
    if(s.type==='door')continue
    const p=take(q=>!danger.some(test=>test(q)) && distance(q,s)>0)
    if(!p)return null
    Object.assign(s,p)
    if(s.challenge) s.adult=true
  }
  map.destination={...goal}
  if(!validSites(c,sites)||!safeExpedition(c))return null
  const minimum=minimumVisitSteps(c,goal)
  if(!Number.isFinite(minimum.steps))return null
  return c
}
