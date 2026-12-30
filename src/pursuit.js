import {findShortestPath,walkableNeighbors} from './navigation.js'
const pace={easy:1,normal:2,hard:3}
export function pursue(g,c,v){
  if(!v.relics||v.ownerMode!=='ai'||v.visitType!=='challenge'||g.phase!=='present')return
  const start=g.position??v.entrance
  const guest=v.guest.position
  const path=findShortestPath(c,start,guest,v)
  if(path.length<2)return
  const speed=pace[g.difficulty]??1
  g.position=path[Math.min(speed,path.length-2)]
  const distance=Math.abs(g.position.x-guest.x)+Math.abs(g.position.y-guest.y)
  if(distance!==1||v.guest.stepsTaken<(g.nextGuard??0)||(g.guards??0)>=speed)return
  const alternatives=walkableNeighbors(c,guest,v)
  if(alternatives.length<2)return
  const post={...guest,to:{...g.position},expires:v.guest.stepsTaken+1}
  const trial={...v,guardian:{...g,post}}
  const goal=v.stage==='outbound'?v.target:v.entrance
  const route=findShortestPath(c,guest,goal,trial)
  const needed=route.length-1+(v.stage==='outbound'?v.minimumSteps/2:0)
  if(!route.length||needed>v.stepBudget-v.guest.stepsTaken)return
  g.post=post
  g.guards=(g.guards??0)+1
  g.nextGuard=v.guest.stepsTaken+6-speed
  g.eventLog.push({type:'defense',step:v.guest.stepsTaken})
}
