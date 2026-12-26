import {adventureConfig as config} from './adventureConfig.js'
import {createPlan,sameTile} from './adventurePlan.js'
import {emptyInventory,collect,consume} from './adventureInventory.js'
import {findShortestPath} from './navigation.js'

function log(v,type,text,site,details={}) {
  const a=v.adventure
  const event={id:a.journal.length+1,type,text,site:site?.id,step:v.guest.stepsTaken,...details}
  a.journal.push(event)
  a.notice=event
}

export function startAdventure(compound,v) {
  if(v.adventure || v.visitType!=='challenge' || v.houseId!==config.house || v.mapSource!=='challenge-catalog') return v
  const sites=createPlan(compound,v)
  const objectives=structuredClone(config.objectives).map(o=>({...o,status:'locked',progress:0,
    total:o.type?sites.filter(s=>s.type===o.type).length:1})).filter(o=>o.total)
  const next={...v,adventure:{version:1,seed:v.id,sites,inventory:emptyInventory(),objectives,journal:[]}}
  return trackAdventure(next)
}

export function availableSite(v) {
  if(v.outcome!=='active'||v.pendingAction) return
  const sites=v.adventure?.sites
  return sites?.find(s=>sameTile(s,v.guest.position) && !['done','exhausted'].includes(s.status)
    && (s.requires??[]).every(id=>sites.some(p=>p.id===id && p.status==='done'))
    && (!s.requiresItem || v.adventure.inventory.items[s.requiresItem]?.quantity)
    && (s.readyTurn??0)<=v.guest.turns)
}

// Called only on a fresh visit snapshot, never from either renderer.
export function trackAdventure(v) {
  if(!v.adventure) return v
  const site=availableSite(v)
  if(site && !site.visited){
    site.visited=true
    log(v,'discover','הגעת אל '+site.name+' · אפשר לפעול',site)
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

export function interact(compound,current,action) {
  const source=availableSite(current)
  if(!source || action.id!==source.id || action.attempt!==source.attempts) return current
  const v=structuredClone(current), s=availableSite(v)
  if(action.type==='start' && s.puzzle && s.status==='ready'){
    s.status='playing'
    log(v,'start','האתגר התחיל · '+s.name,s)
  } else if(action.type==='answer' && s.status==='playing' && s.puzzle.options.includes(action.value)){
    s.attempts++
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
  log(v,'use','קמע ההגנה ספג '+damage+' נקודות נזק')
  return true
}

export function adventureStats(a) {
  const count=type=>a.journal.filter(e=>e.type===type).length
  const checkpoints=a.sites.filter(s=>s.type==='checkpoint')
  return {
    'תחנות שביקרתם בהן':checkpoints.filter(s=>s.visited).length,
    'תחנות שהושלמו':count('redeem'),
    'ניסיונות':count('start'),
    'הצלחות':count('success'),
    'תשובות שגויות':count('failure'),
    'פרסים':count('redeem')+count('decision'),
    'פריטים שנאספו':count('collect'),
    'משימות צד שהושלמו':a.objectives.filter(o=>!o.mandatory && o.status==='done').length,
    'החלטות':count('decision'),
  }
}
