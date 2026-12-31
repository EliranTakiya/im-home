import {adultSite} from './puzzleActions.js'
import {findShortestPath} from './navigation.js'
import {adventureConfig as config} from './adventureConfig.js'

function randomStream(seed) {
  let n=1
  for (const ch of seed) n=(Math.imul(n,31)+ch.codePointAt(0))>>>0
  return size=>{ n=(Math.imul(n,1664525)+1013904223)>>>0; return Math.floor(n/4294967296*size) }
}

const generators={
  pattern(draw){
    const pool=[...config.symbols]
    const cycle=Array.from({length:config.puzzles.pattern.length},()=>pool.splice(draw(pool.length),1)[0])
    const sequence=Array(config.repeats).fill(cycle).flat()
    const answer=sequence.pop()
    return {question:'מהו הסמל הבא בתבנית?',line:sequence.join('  ')+'  ?',options:[...config.symbols],answer}
  },
  product(draw){
    const a=2+draw(7), b=3+draw(8), offset=draw(4)
    return {question:'השלימו את חותם הכפל',line:a+' × ? = '+a*b,options:[0,1,2,3].map(i=>String(b+i-offset)),answer:String(b)}
  },
  sum(draw){
    const {min,range}=config.puzzles.sum
    const a=min+draw(range), b=min+draw(range), offset=draw(3)
    return {question:'מהו המספר החסר?',line:a+' + ? = '+(a+b),options:[0,1,2].map(i=>String(b+i-offset)),answer:String(b)}
  },
}
export const sameTile=(a,b)=>a.x===b.x && a.y===b.y

export function validatePlan(compound,visit,sites,report=()=>{}) {
  const errors=[], ids=new Set(), tiles=new Set()
  const sorted=new Set()
  const locked={adventure:{sites}}
  const endpoints=new Set()
  for(const door of sites.filter(s=>s.type==='door')){
    const p=door.to
    if(!p || Math.abs(door.x-p.x)+Math.abs(door.y-p.y)!==1) { report(door,'door'); return ['door'] }
    if(compound.items.some(t=>t.type==='trap'&&sameTile(t,p)) || sites.some(s=>sameTile(s,p)) || endpoints.has(p.x+':'+p.y)) { errors.push('overlap'); report(door,'overlap') }
    endpoints.add(p.x+':'+p.y)
    // Each blocked edge must have a bypass even with every door closed.
    if(!findShortestPath(compound,door,p,locked).length) { errors.push('bypass'); report(door,'bypass') }
  }
  for(const s of sites){
    const tile=s.x+':'+s.y
    if(!s.id || ids.has(s.id) || tiles.has(tile)) { errors.push('duplicate'); report(s,'duplicate') }
    ids.add(s.id); tiles.add(tile)
    const path=findShortestPath(compound,visit.entrance,s,locked)
    if(path.length<2 || compound.items.some(i=>i.type==='trap' && sameTile(i,s))) { errors.push('placement'); report(s,'placement') }
    if(s.key && (!sites.some(source=>source.loot?.item===s.key && !source.key) ||
      config.items[s.key]?.use!==s.type ||
      (config.items[s.key]?.consume && sites.filter(o=>o.key===s.key).length>1))) { errors.push('key'); report(s,'key') }
    if(s.loot && (!config.items[s.loot.item] || Math.abs(s.loot.steps??0)>config.caps.steps)) { errors.push('loot'); report(s,'loot') }
    if(s.mandatory && path.length+findShortestPath(compound,s,visit.target).length-2+visit.minimumSteps/2>visit.stepBudget) { errors.push('budget'); report(s,'budget') }
    if(s.puzzle && (!s.puzzle.options.includes(s.puzzle.answer) || s.limit<1)) { errors.push('puzzle'); report(s,'puzzle') }
    if(s.repeatable && s.rewards?.length && !s.maxUses) { errors.push('unbounded'); report(s,'unbounded') }
    if(s.rewards?.some(r=>Math.abs(r.steps??0)>config.caps.steps || Math.abs(r.health??0)>config.caps.health || (r.item && !config.items[r.item]))) { errors.push('reward'); report(s,'reward') }
  }
  for(let i=0;i<sites.length;i++) for(const s of sites){
    if(s.key && !sites.some(t=>t.loot?.item===s.key && sorted.has(t.id))) continue
    if(s.requiresItem && !sites.some(t=>t.loot?.item===s.requiresItem && sorted.has(t.id))) continue
    if((s.requires??[]).every(id=>sorted.has(id))) sorted.add(s.id)
  }
  if(sorted.size!==ids.size) { errors.push('dependency'); report(sites.find(s=>!sorted.has(s.id)),'dependency') }
  return errors
}

export function createPlan(compound,visit) {
  const draw=randomStream(visit.id)
  const taken=new Set(compound.puzzleContext?.recentPuzzles??[])
  const sites=(compound.map.adventureSites??config.sites).map(def=>{
    return {...structuredClone(def),status:'ready',attempts:0,limit:def.limit??config.attempts,
      ...(def.adult&&def.challenge?adultSite({...def,level:compound.puzzleContext?.level??def.level},draw,taken):{puzzle:def.challenge?generators[def.challenge](draw):null}),
      rewards:structuredClone(config.rewards[def.type]??(def.challenge?config.rewards.checkpoint:[])).map(r=>r.id==='walk'&&def.adult?{...r,steps:def.prize??r.steps}:r)}
  })
  return validatePlan(compound,visit,sites).length ? [] : sites
}
