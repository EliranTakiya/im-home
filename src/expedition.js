import {checkChain} from './guidance.js'
import {compatible} from './environment.js'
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
  if(!checkChain(sites))return false
  const entrance=c.map.entrances[0]
  if(sites.some(s=>s.link&&(s.type!=='choice'||!compatible(s.element,c.items.find(t=>t.id===s.link&&!((t.trapType==='gas')&&Math.max(Math.abs(s.x-t.x),Math.abs(s.y-t.y))<=(t.effect?.radius??1)))))))return false
  if(sites.filter(s=>s.evidence).length===1 || sites.some(s=>s.risk&&(!s.exit||s.type!=='secret')))return false
  const exits=sites.filter(s=>s.exit).map(s=>s.exit)
  if(exits.some((e,i)=>[entrance,...sites,...sites.map(s=>s.to).filter(Boolean),...exits.slice(0,i)].some(p=>p.x===e.x&&p.y===e.y)))return false
  return sites.length<=24 && sites.every(s=>Object.hasOwn(templates,s.type) &&
    (!s.adult || ([0,2,5].includes(s.penalty??0)&&[2,3,4,5].includes(s.prize??5)&&([0,1,2].includes(s.level??0)&&Number.isInteger(s.category??0)&&(s.category??0)>=0&&(s.category??0)<25&&[1,2,3,4].includes(s.limit??3)&&[0,1,2,3].includes(s.maxHints??3)))) &&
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
export function safeExpedition(c,report=()=>{}){
  const {map,items}=c
  const sites=map.adventureSites??[]
  const traps=items.filter(i=>i.type==='trap')
  if(!sites.length && !traps.some(t=>specials[t.trapType]))return true
  if(!map.destination)return false
  const gas=traps.filter(t=>t.trapType==='gas').map(t=>{
    const r=t.effect?.radius??1
    return {x:t.x-r,y:t.y-r,w:2*r+1,h:2*r+1}
  })
  const safe={...c,map:{...map,walls:[...(map.walls??[]),...traps,...gas]}}
  const path=point=>findShortestPath(safe,map.entrances[0],point,{adventure:{sites}})
  const route=path(map.destination)
  if(!route.length || 2*(route.length-1)>calculateStepBudget(c,map.destination)){
    report(null,'route')
    return false
  }
  return sites.every(site=>{
    if(path(site).length && (!site.exit||path(site.exit).length))return true
    report(site,'unsafe')
    return false
  })
}

const messages={
  door:'קצה הדלת חייב להיות במשבצת סמוכה',overlap:'קצה הדלת חופף לתחנה או למלכודת',
  bypass:'נדרש מעקף לדלת הסגורה',duplicate:'מיקום או מזהה כפול',placement:'מיקום חסום או בכניסה',
  key:'נדרש מפתח מתאים וזמין לפני הפתיחה',dependency:'תנאי חסר או תלות מעגלית',
  unsafe:'אין נתיב בטוח לתחנה או ליציאה ממנה',route:'נדרש מעקף בטוח ליעד בתקציב הצעדים'
}
export function expeditionIssue(c){
  const sites=c.map.adventureSites??[]
  let issue
  const report=(site,code)=>{
    const index=sites.indexOf(site)
    issue??={site,text:(index<0?'':'תחנה '+(index+1)+' · '+site.name+' — ')+(messages[code]??'בדקו את הגדרות התחנה והתגמול')}
  }
  validatePlan(c,{entrance:c.map.entrances[0]},sites,report)
  if(issue)return issue
  if(!validSites(c,sites)){
    const site=sites.find(s=>s.exit&&(!isWalkableTile(c,s.exit)||[...sites,...c.items.filter(t=>t.type==='trap'),...c.map.entrances,...sites.flatMap(t=>[t.to,t!==s&&t.exit]).filter(Boolean)].some(p=>p.x===s.exit.x&&p.y===s.exit.y)))
    if(site)return {site,text:'תחנה '+(sites.indexOf(site)+1)+' · יציאת המעבר חסומה או תפוסה'}
    const clue=sites.filter(s=>s.evidence)
    if(clue.length===1)return {site:clue[0],text:'נדרשת עדות נוספת בתחנה אחרת'}
    return {site:sites.find(s=>s.link||s.requires?.length),text:'בדקו את הקישור למלכודת, תנאי התחנות ושרשרת האתגרים'}
  }
  if(!c.map.destination)return {text:'בחרו יעד ביקור נגיש בעורך הראשי'}
  if(!safeExpedition(c,report))return issue
  return null
}
