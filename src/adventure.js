import {fight} from './combat.js'
import {reactAt} from './environment.js'
import {activateRelic} from './treasures.js'
import {countAttempt,editPuzzle,validAnswer} from './puzzleActions.js'
import {investigation,investigate,settleTrail} from './investigation.js'
import {eventGift} from './expedition.js'
import {adventureConfig as config} from './adventureConfig.js'
import {createPlan,sameTile} from './adventurePlan.js'
import {emptyInventory,collect,consume} from './adventureInventory.js'
import {findShortestPath} from './navigation.js'

function log(v,type,text,site,details={}) {
  const a=v.adventure
  const event={id:a.journal.length+1,type,text,...(site?.id?{site:site.id}:{}),step:v.guest.stepsTaken,...details}
  a.journal.push(event)
  a.notice=event
}

export function startAdventure(compound,v) {
  if(v.adventure?.version>=2 || (!compound.map.adventureSites?.length && (v.visitType!=='challenge' || v.houseId!==config.house || v.mapSource!=='challenge-catalog'))) return v
  const sites=createPlan(compound,v)
  const objectives=structuredClone(config.objectives).map(o=>({...o,status:'locked',progress:0,
    total:o.type?sites.filter(s=>s.type===o.type).length:1})).filter(o=>o.total)
  if(v.adventure){
    const old=v.adventure
    const additions=sites.filter(s=>!old.sites.some(p=>p.id===s.id || sameTile(p,s)))
    const extra=objectives.filter(o=>additions.some(s=>s.type===o.type))
    return {...v,adventure:{...old,version:2,sites:[...old.sites,...additions],objectives:[...old.objectives,...extra]}}
  }
  const next={...v,adventure:{version:2,seed:v.id,trail:investigation(sites),sites,inventory:emptyInventory(),objectives,journal:[]}}
  return trackAdventure(next)
}

export function atSite(v) {
  const p=v.guest.position
  return v.adventure?.sites.find(s=>sameTile(s,p) || (s.to && sameTile(s.to,p)))
}

export function missingKey(v,s) {
  return s?.key && !v.adventure.inventory.items[s.key]?.quantity && s.status!=='done'
    ? config.items[s.key].name : null
}

export function availableSite(v) {
  if(v.outcome!=='active'||v.pendingAction) return
  const sites=v.adventure?.sites
  const s=atSite(v)
  if(s && !['done','exhausted'].includes(s.status)
    && (s.requires??[]).every(id=>sites.some(p=>p.id===id && p.status==='done'))
    && (!s.requiresItem || v.adventure.inventory.items[s.requiresItem]?.quantity)
    && (s.readyTurn??0)<=v.guest.turns) return s
}

// Called only on a fresh visit snapshot, never from either renderer.
export function trackAdventure(v) {
  if(!v.adventure) return v
  const site=availableSite(v)
  const waiting=atSite(v)
  if(!site && waiting?.status==='ready' && !v.pendingAction && waiting.requires?.length && !waiting.hinted){
    waiting.hidden=false
    waiting.hinted=true
    log(v,'locked','נדרשת השלמה של '+v.adventure.sites.filter(s=>waiting.requires.includes(s.id)).map(s=>s.name).join(', '),waiting)
  }
  if(site)investigate(v,site,log)
  if(site && !site.visited){
    site.visited=true
    site.hidden=false
    if(site.type==='event'){
      const steps=eventGift(v.id+site.id)
      v.stepBudget+=steps
      site.status='done'
      site.selected={steps}
      log(v,'wind','רוח גבית · נוספו '+steps+' צעדים',site)
    }
    const key=missingKey(v,site)
    if(site.type!=='event') log(v,'discover',site.name+(key?' · חסר '+key:' · אפשר לפעול'),site)
  }
  for(const objective of v.adventure.objectives){
    if(objective.status==='done') continue
    const matching=v.adventure.sites.filter(s=>s.type===objective.type)
    const locked=objective.requires?.some(id=>!v.adventure.objectives.some(o=>o.id===id && o.status==='done'))
    objective.progress=objective.type?matching.filter(s=>s.status==='done').length:
      Number(v.outcome==='completed'||(objective.id==='destination' && v.stage==='returning'))
    const failed=matching.some(s=>s.status==='exhausted') || v.outcome!=='active'
    objective.status=objective.progress===objective.total?'done':failed?'failed':locked?'locked':'active'
    if(objective.status==='done') log(v,'objective','המשימה הושלמה · '+objective.name)
  }
  return v
}

export function rewardText(r) {
  const signed=n=>(n>0?'+':'−')+Math.abs(n)
  return [r.health && signed(r.health)+' חיים',r.steps && signed(r.steps)+' צעדים',r.item && config.items[r.item].name].filter(Boolean).join(' · ')
}

export function canTake(compound,v,r) {
  if(r.item && v.adventure.inventory.items[r.item]?.quantity) return false
  if(r.health>0 && v.guest.health>=config.maxHealth) return false
  if(v.guest.health+(r.health??0)<=0) return false
  if(r.steps<0){
    const goal=v.stage==='returning'?v.entrance:v.target
    const path=findShortestPath(compound,v.guest.position,goal,v)
    const needed=path.length-1+(v.stage==='returning'?0:v.minimumSteps/2)
    if(!path.length || v.stepBudget-v.guest.stepsTaken+r.steps<needed) return false
  }
  return true
}

export function interact(compound,current,action,now=Date.now()) {
  if(!current.adventure || current.pendingAction || current.outcome!=='active') return current
  if(action.type==='combat')return fight(current,action.value,action.round)
  if(action.type==='relic'){
    const next=activateRelic(current,action.id,now)
    if(next===current)return current
    log(next,'relic-use',next.events.at(-1).message)
    return trackAdventure(next)
  }
  if(action.type==='trail'||action.type==='seal')return settleTrail(current,action,log,collect,config)
  if(action.type==='drink'){
    const item=current.adventure.inventory.items[action.id]
    if(item?.use!=='heal' || current.guest.health>=config.maxHealth) return current
    const v=structuredClone(current)
    if(!consume(v.adventure.inventory,item.id,'heal','drink:'+action.receipt)) return current
    const gain=Math.min(item.health,config.maxHealth-v.guest.health)
    v.guest.health+=gain
    log(v,'use',item.name+' נצרך · נוספו '+gain+' חיים')
    return v
  }
  const source=availableSite(current)
  if(!source || action.id!==source.id || action.attempt!==source.attempts) return current
  const v=structuredClone(current), s=availableSite(v)
  if(action.type==='react')return reactAt(compound,v,s,log)?trackAdventure(v):current
  if(s.type==='secret'){
    if(!['pass','stay'].includes(action.type)) return current
    if(action.type==='pass'){
      if(!s.exit || compound.items.some(t=>t.type==='trap' && sameTile(t,s.exit))) return current
      if(s.risk){
        if(v.guest.health<=config.trail.risk)return current
        v.guest.health-=config.trail.risk
        v.guest.damageTaken+=config.trail.risk
        log(v,'risk','מעבר מסוכן · אבדו '+config.trail.risk+' חיים',s)
      }
      v.guest.position={...s.exit}
    }
    s.status='done'
    log(v,'relic','נאסף שריד נדיר · '+s.name,s)
    return trackAdventure(v)
  }
  if(s.status==='playing' && s.deadline && now>=s.deadline){
    countAttempt(v,s,now)
    s.status=s.attempts>=s.limit?'exhausted':'ready'
    delete s.deadline
    log(v,'failure','הזמן אזל · נותרו '+(s.limit-s.attempts)+' ניסיונות',s)
    return trackAdventure(v)
  }
  if(s.loot || s.type==='door'){
    if(action.type!=='open' || missingKey(v,s)) return current
    const inventory=v.adventure.inventory
    if(s.key){
      if(!consume(inventory,s.key,s.type,'unlock:'+s.id)) return current
      const key=inventory.items[s.key]
      log(v,'use',key.name+(key.consume?' נצרך':' נשאר בתיק'),s)
    }
    if(s.loot){
      const {item,steps=0,quantity=1}=s.loot
      if(!collect(inventory,config.items,item,s.id,quantity)) return current
      const bonus=s.type==='chest'&&v.skill?.path===4&&v.skill.rank===2?1:0
      v.stepBudget+=steps+bonus
      s.selected={...s.loot,...(bonus?{steps:steps+bonus}:{})}
      log(v,'collect','נאסף '+inventory.items[item].name,s,{item})
    }
    s.status='done'
    log(v,s.type,s.name+(s.selected?' · '+rewardText(s.selected):' נפתחה'),s)
    return trackAdventure(v)
  }
  if(editPuzzle(s,action)){
    if(action.type==='hint')log(v,'hint','רמז '+s.puzzle.revealed+' · '+s.name,s)
    return v
  }
  if(action.type==='start' && s.puzzle && s.status==='ready' && !(now<s.retryAt)){
    if(s.puzzle.switches)s.puzzle.draft='0'.repeat(s.puzzle.switches.length)
    s.status='playing'
    if(s.seconds) s.deadline=now+s.seconds*1000
    log(v,'start','האתגר התחיל · '+s.name,s)
  } else if(action.type==='answer' && s.status==='playing' && validAnswer(s.puzzle,action.value)){
    countAttempt(v,s,now,action.value===s.puzzle.answer)
    delete s.deadline
    if(action.value===s.puzzle.answer){
      s.status='won'
      log(v,'success','תשובה נכונה! בחרו פרס אחד',s)
    } else {
      const left=s.limit-s.attempts
      s.status=left?'ready':config.failure
      log(v,'failure',left?'תשובה שגויה · ניסיונות שנותרו: '+left:'הניסיונות אזלו. אפשר להמשיך בדרך',s)
    }
  } else if(action.type==='reward' && (s.status==='won'||(!s.puzzle && s.status==='ready'))){
    const r=s.rewards.find(option=>option.id===action.value)
    if(!r || !canTake(compound,v,r)) return current
    const health=Math.min(config.maxHealth-v.guest.health,r.health??0)
    if(r.item){
      if(!collect(v.adventure.inventory,config.items,r.item,s.id)) return current
      log(v,'collect','נאסף '+config.items[r.item].name,s)
    }
    v.guest.health+=health
    v.stepBudget+=r.steps??0
    s.selected={...r,health}
    s.status='done'
    log(v,s.type==='choice'?'decision':'redeem',s.name+' · '+rewardText(s.selected),s,{reward:s.selected})
  } else return current
  return trackAdventure(v)
}

export function absorbTrap(v,damage) {
  const a=v.adventure
  if(!a || !consume(a.inventory,'ward','trapDamage','hit-'+a.journal.length)) return false
  protect(v,'ward','הקמע נצרך · ספג '+damage+' נזק')
  return true
}

export function protect(v,kind,text,details={}) {
  if(!v.adventure) return
  log(v,'protection',text,null,{kind,...details})
}

export function adventureStats(a) {
  const count=type=>a.journal.filter(e=>e.type===type).length
  const checkpoints=a.sites.filter(s=>s.type==='checkpoint')
  return {
    'תחנות שביקרתם בהן':checkpoints.filter(s=>s.visited).length,
    'תחנות שהושלמו':count('redeem'),
    'רמזים':count('hint'),
    'ניסיונות':count('start'),
    'הצלחות':count('success'),
    'תשובות שגויות':count('failure'),
    'פרסים':count('redeem')+count('decision')+count('chest'),
    'תיבות שנפתחו':count('chest'),
    'מפתחות שנאספו':a.journal.filter(e=>e.type==='collect' && ['door','chest'].includes(config.items[e.item]?.use)).length,
    'דלתות שנפתחו':count('door'),
    'שימושים בפריטי מסע':a.inventory.uses.length,
    'פריטים שנאספו':count('collect'),
    'משימות צד שהושלמו':Number(a.trail?.status==='done')+a.objectives.filter(o=>!o.mandatory && o.status==='done').length,
    'שרידים נדירים':count('relic'),
    'אירועים':count('wind'),
    'החלטות':count('decision'),
  }
}
