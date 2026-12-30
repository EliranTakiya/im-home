import {normalizeTrapData} from '../traps.js'
import {siteFor} from '../expedition.js'

// Public coordinates are independent of the secret destination. Each door
// closes just one edge. A hidden shortcut can always be skipped.
const routes={
  'beginner-house':'checkpoint:9,10 key:9,7 choice:5,5 chest:2,7 door:8,4 room:10,2 vault:16,2 event:16,7',
  'advanced-house':'key:8,9 checkpoint:9,6 door:15,5 chest:3,6 choice:16,6 timed:10,1 vault:17,10 secret:1,1,2,7',
  'expert-house':'checkpoint:10,9 key:8,5 room:11,5 door:8,4 chest:1,6 timed:12,1 vault:18,6 secret:1,9,3,2 event:18,1 choice:7,1',
  pyramid:'checkpoint:9,7 key:3,9 chest:1,1 room:9,2 door:10,1 vault:17,3 secret:18,8,17,1',
  ice:'key:10,8 checkpoint:3,8 choice:16,9 chest:18,7 room:10,2 door:8,2 vault:1,3 event:17,1',
  fire:'checkpoint:8,9 chest:3,8 timed:9,3 key:16,8 door:17,2 vault:18,0 event:1,3 room:3,1',
  lab:'key:8,8 checkpoint:16,8 room:9,2 chest:18,1 door:10,7 timed:2,9 vault:1,1 secret:3,3,8,2',
  haunted:'checkpoint:10,7 choice:2,8 event:3,1 chest:1,3 key:16,9 door:17,8 room:8,2 vault:18,1 secret:10,1,3,9',
  jungle:'checkpoint:3,9 key:9,7 chest:16,8 secret:18,3,1,3 door:8,1 vault:2,1 timed:10,2 choice:17,10',
  prison:'checkpoint:8,7 key:1,9 door:2,2 chest:3,3 room:10,2 timed:16,9 vault:18,3 choice:17,1 event:11,10',
  tower:'choice:8,8 checkpoint:17,9 key:3,7 room:2,2 chest:18,2 door:9,1 timed:10,2 vault:1,1 secret:3,10,9,2 event:16,7',
  castle:'checkpoint:10,8 key:16,7 chest:2,10 door:8,2 timed:9,1 room:17,3 choice:3,3 vault:18,0 secret:1,0,18,8 event:10,7',
}

export function prepareJourney(c,house){
  // Legacy trap centers outside the walkable footprint. Only migrate fresh visits.
  const anchors={'b-gas':[11,8],'a-electric-south':[8,8],'e-floor-west':[2,5],
    'e-floor-south':[3,9],'e-electric-center':[10,6],'e-door-east':[17,5]}
  for(const t of c.items){
    if(t.type==='trap' && anchors[t.id]) [t.x,t.y]=anchors[t.id]
  }
  const sites=routes[house.id].split(' ').map(token=>{
    const [kind,coords]=token.split(':')
    const [x,y,u,v]=coords.split(',').map(Number)
    const s=siteFor(kind,x,y,house.order>=10?20:house.order<=3?60:35)
    if(kind==='secret') Object.assign(s,{exit:{x:u,y:v},name:'שריד '+house.title})
    if(kind==='vault' && house.order%2===1) s.hidden=true
    if(kind==='room' && house.order>=6) s.challenge='product'
    if(kind==='timed' && house.order%2===0) s.challenge='sum'
    return s
  })
  const room=sites.find(s=>s.type==='room')
  if(room && house.order>=6) sites.find(s=>s.key==='brass').requires=[room.id]
  // Optional branches only, always visible and clear of doors and sites.
  const dangers={
    pyramid:'spike:1,8 collapse:18,2',ice:'walls:2,3 field:17,8',
    fire:'shock:1,8 drain:18,3',lab:'magnet:1,8 poison:18,3',
    haunted:'dark:1,8 illusion:18,3',jungle:'paralysis:1,8 deception:17,3',
    prison:'confusion:1,8 time:18,2',tower:'vortex:1,8 teleport:18,3',
    castle:'curse:1,8',
  }
  for(const token of dangers[house.id]?.split(' ')??[]){
    const [trapType,xy]=token.split(':'),[x,y]=xy.split(',').map(Number)
    c.items.push(normalizeTrapData({id:house.id+'-'+trapType,type:'trap',trapType,x,y,w:1,h:1,
      visibility:'visible',effect:{strength:1+Math.floor((house.order-4)/3)}}))
  }
  if(house.id==='beginner-house'){
    for(const s of sites)if(s.challenge)Object.assign(s,{adult:true,level:0})
    Object.assign(sites.find(s=>s.type==='choice'),{element:'spark',link:'b-electric'})
    sites[0].fragment='◆'
    sites.find(s=>s.type==='chest'&&!s.key).fragment='☀'
    sites.find(s=>s.type==='room').fragment='☾'
    sites[0].evidence='בספר האורחים חסרים שני דפים. חפשו את תיבת האספקה ואת חדר החידות.'
    sites.find(s=>s.type==='chest'&&!s.key).evidence='בתחתית התיבה נחבא הדף עם חותם השמש.'
    sites.find(s=>s.type==='room').evidence='מאחורי הציור נמצא הדף עם חותם הירח.'
    sites.push({...siteFor('secret',4,2),risk:true,exit:{x:14,y:2},name:'גשר הזכוכית'})
  }
  c.map.adventureSites=sites
  return c
}
