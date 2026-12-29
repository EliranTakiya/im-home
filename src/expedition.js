import {specials} from './specialTraps.js'
import {isWalkableTile,findShortestPath,calculateStepBudget} from './navigation.js'
import {adventureConfig} from './adventureConfig.js'
import {validatePlan} from './adventurePlan.js'

export const archiveKey='im-home-relics-v1'
export function archiveRelics(v,storage){
  try{
    const store=storage??globalThis.localStorage
    const records=JSON.parse(store?.getItem(archiveKey)??'{}')
    for(const s of v.adventure?.sites??[]){
      if(s.type!=='secret'||s.status!=='done') continue
      const key=v.houseId+'-'+s.id
      if(!records[key]){
        records[key]={name:s.name,house:v.houseId}
        store?.setItem(archiveKey,JSON.stringify(records))
      }
    }
    return Object.values(records)
  }catch{return []}
}

export const templates={
  checkpoint:{name:'תחנת ביקורת',challenge:'pattern'},choice:{name:'צומת בחירה'},
  relic:{name:'שריד נדיר',type:'secret',hidden:true},
  chest:{name:'תיבת אספקה',loot:{item:'brass',steps:2}},
  vault:{name:'כספת נעולה',type:'chest',key:'brass',loot:{item:'tonic',steps:2}},
  key:{name:'מפתח כסף',loot:{item:'silver'}},door:{name:'דלת נעולה',key:'silver'},
  room:{name:'חדר החידות',challenge:'sum'},timed:{name:'חדר שעון החול',challenge:'pattern',seconds:35},
  secret:{name:'חדר האוצר הנסתר',hidden:true},event:{name:'רוח נודדת',hidden:true}
}
export function siteFor(kind,x,y,seconds=35){
  const t=templates[kind]
  return {id:kind+'-'+x+'-'+y,x,y,type:kind,...structuredClone(t),
    ...(kind==='timed'?{seconds}:{}),...(kind==='door'?{to:{x:x+1,y}}:{})}
}
export function validSites(c,sites){
  const entrance=c.map.entrances[0]
  const exits=sites.filter(s=>s.exit).map(s=>s.exit)
  if(exits.some((e,i)=>[entrance,...sites,...sites.map(s=>s.to).filter(Boolean),...exits.slice(0,i)].some(p=>p.x===e.x&&p.y===e.y)))return false
  return sites.length<=24 && sites.every(s=>Object.hasOwn(templates,s.type) &&
    (!s.challenge || ['sum','pattern','product'].includes(s.challenge)) &&
    (!s.seconds || [20,35,60].includes(s.seconds)) &&
    (!s.exit || (isWalkableTile(c,s.exit) && !c.items.some(t=>t.type==="trap"&&t.x===s.exit.x&&t.y===s.exit.y))) &&
    (!s.loot || adventureConfig.items[s.loot.item])) &&
    !validatePlan(c,{entrance},sites).length
}
export function eventGift(id){
  return Array.from(id).reduce((n,c)=>(31*n+c.codePointAt(0))>>>0,7)%3+2
}

// Validate new layouts without changing legacy movement or calibrated budgets.
export function safeExpedition(c){
  const {map,items}=c
  const sites=map.adventureSites??[]
  const traps=items.filter(i=>i.type==='trap')
  if(!sites.length && !traps.some(t=>specials[t.trapType]))return true
  if(!map.destination)return false
  const safe={...c,map:{...map,walls:[...(map.walls??[]),...traps]}}
  const path=point=>findShortestPath(safe,map.entrances[0],point,{adventure:{sites}})
  const route=path(map.destination)
  return route.length>0 && 2*(route.length-1)<=calculateStepBudget(c,map.destination)
    && sites.every(site=>path(site).length && (!site.exit||path(site.exit).length))
}
