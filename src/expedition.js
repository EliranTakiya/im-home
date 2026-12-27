import {isWalkableTile} from './navigation.js'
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
  return sites.length<=24 && sites.every(s=>Object.hasOwn(templates,s.type) &&
    (!s.seconds || [20,35,60].includes(s.seconds)) &&
    (!s.exit || (isWalkableTile(c,s.exit) && !c.items.some(t=>t.x===s.exit.x&&t.y===s.exit.y))) &&
    (!s.loot || adventureConfig.items[s.loot.item])) &&
    !validatePlan(c,{entrance},sites).length
}
export function eventGift(id){
  return Array.from(id).reduce((n,c)=>(31*n+c.codePointAt(0))>>>0,7)%3+2
}
