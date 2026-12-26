import test from 'node:test'
import assert from 'node:assert/strict'
import {createChallengeCompound} from './challenges/houses.js'
import {saveActiveChallenge,loadActiveChallenge} from './challenges/progress.js'
import {advanceVisit,createVisit,resolvePendingTrap} from './visitEngine.js'
import {moveOnFloor} from './manorDirections.js'
import {interact,availableSite,startAdventure,adventureStats,absorbTrap} from './adventure.js'
import {validatePlan} from './adventurePlan.js'
import {collect,consume,emptyInventory} from './adventureInventory.js'
import {adventureConfig} from './adventureConfig.js'

const houseId='beginner-house'
const compound=createChallengeCompound(houseId)
const fresh=(id='sample',destination)=>createVisit(compound,{visitType:'challenge',houseId,id,destination})
const step=v=>advanceVisit(compound,v,'forward')
function send(v,type,value){
  const s=availableSite(v)
  return interact(compound,v,{id:s?.id,attempt:s?.attempts,type,value})
}
const playing=()=>send(step(fresh()),'start')
const won=()=>{const v=playing();return send(v,'answer',availableSite(v).puzzle.answer)}
function reload(visit){
  let record
  const storage={setItem:(_,value)=>{record=value},getItem:()=>record}
  assert.ok(saveActiveChallenge({visit,compound,houseId},storage))
  return loadActiveChallenge(storage).visit
}

test('only beginner challenges opt in, legacy sessions acquire a plan once',()=>{
  assert.equal(createVisit(compound).adventure,undefined)
  assert.equal(createVisit(compound,{visitType:'challenge',houseId:'other'}).adventure,undefined)
  const old=fresh()
  delete old.adventure
  const v=startAdventure(compound,reload(old))
  assert.deepEqual(v.adventure,fresh().adventure)
  assert.equal(startAdventure(compound,v),v)
})

test('public placement is independent of the hidden target and seeded puzzles are solvable',()=>{
  const seen=new Set()
  for(let i=0;i<50;i++){
    const v=fresh(String(i))
    assert.deepEqual(v.adventure,fresh(String(i),{x:9,y:10}).adventure)
    const [a,,b]=v.adventure.sites
    const sequence=a.puzzle.line.split(/\s+/)
    assert.equal(sequence[2],a.puzzle.answer)
    const [x,,,,total]=b.puzzle.line.split(' ')
    assert.equal(Number(total)-Number(x),Number(b.puzzle.answer))
    for(const s of [a,b]) assert.equal(s.puzzle.options.filter(o=>o===s.puzzle.answer).length,1)
    seen.add(a.puzzle.line)
  }
  assert.ok(seen.size>3)
})

test('interaction requires arrival and cannot bypass trap decisions or terminal state',()=>{
  const v=fresh()
  assert.equal(interact(compound,v,{type:'start',id:'lamp',attempt:0}),v)
  const arrived=step(v)
  assert.equal(arrived.adventure.notice.type,'discover')
  assert.equal(availableSite({...arrived,pendingAction:{}}),undefined)
  assert.equal(availableSite({...arrived,outcome:'dead'}),undefined)
  assert.equal(send(arrived,'reward','walk'),arrived)
})

test('stale answers, attempts and exhaustion survive resume without blocking movement',()=>{
  let v=playing()
  for(let i=0;i<3;i++){
    const {answer,options}=availableSite(v).puzzle
    v=reload(send(v,'answer',options.find(o=>o!==answer)))
    assert.equal(v.adventure.notice.type,'failure')
    if(i<2) v=send(v,'start')
    assert.equal(interact(compound,v,{id:'lamp',attempt:i,type:'answer',value:answer}),v)
  }
  assert.equal(availableSite(v),undefined)
  assert.equal(v.adventure.objectives.find(o=>o.id==='checkpoint').status,'failed')
  assert.equal(step(v).guest.stepsTaken,2)
  assert.equal(adventureStats(v.adventure)['תשובות שגויות'],3)
})

test('one reward, actual deltas, no changes to owner energy, score inputs or tools',()=>{
  const v=won()
  assert.equal(send(v,'reward','heal'),v)
  v.guest.health=93
  const healed=send(v,'reward','heal')
  assert.equal(healed.guest.health,100)
  assert.equal(healed.adventure.sites[0].selected.health,7)
  const more=reload(send(v,'reward','walk'))
  assert.equal(more.stepBudget,v.stepBudget+5)
  for(const key of ['guest','equipment','spectator']) assert.deepEqual(more[key],v[key])
  assert.equal(send(more,'reward','ward'),more)
  assert.equal(more.adventure.objectives.find(o=>o.id==='checkpoint').progress,1)
  assert.deepEqual(more.adventure.journal.map(e=>e.type),['discover','start','success','redeem'])
})

test('choice costs cannot kill, exhaust the route or be collected twice',()=>{
  const v=step(step(fresh()))
  v.guest.health=10
  assert.equal(send(v,'reward','pace'),v)
  const tight={...v,stepBudget:v.minimumSteps}
  assert.equal(send(tight,'reward','rest'),tight)
  const next=send(v,'reward','careful')
  assert.equal(next.stepBudget,v.stepBudget+2)
  assert.equal(send(next,'reward','careful'),next)
  assert.equal(next.adventure.notice.type,'objective')
  const stats=adventureStats(next.adventure)
  assert.equal(stats['החלטות'],1)
  assert.equal(stats['משימות צד שהושלמו'],1)
})

test('inventory enforces collection receipts, usage triggers and non-stacking across saves',()=>{
  const i=emptyInventory(), catalog=adventureConfig.items
  assert.ok(collect(i,catalog,'ward','first'))
  assert.ok(!collect(i,catalog,'ward','second'))
  assert.ok(!consume(i,'ward','walk','a'))
  assert.ok(consume(i,'ward','trapDamage','a'))
  assert.ok(!collect(i,catalog,'ward','first'))
  const v=reload(send(won(),'reward','ward'))
  assert.ok(absorbTrap(v,7))
  assert.ok(!absorbTrap(reload(v),7))
  assert.equal(v.adventure.inventory.uses.length,1)
})

test('alternating floor and relative controls preserves a single active challenge and ledger',()=>{
  const v=fresh()
  const iso=send(moveOnFloor(compound,v,'north'),'start')
  assert.deepEqual(iso.adventure,playing().adventure)
  const loaded=reload(iso)
  const reward=send(send(loaded,'answer',availableSite(loaded).puzzle.answer),'reward','walk')
  assert.deepEqual(step(reward).adventure,moveOnFloor(compound,reward,'north').adventure)
  assert.deepEqual(reload(reward).adventure,reward.adventure)
})

test('editor preflight rejects invalid tiles, cyclic dependencies and unbounded payouts',()=>{
  const v=fresh(), sites=v.adventure.sites
  assert.deepEqual(validatePlan(compound,v,sites),[])
  sites[0].requires=['fork']
  sites[1].requires=['lamp']
  sites[1].repeatable=true
  sites[2].x=0
  sites[0].rewards[0].health=999
  const errors=validatePlan(compound,v,sites)
  for(const reason of ['placement','dependency','reward','unbounded']) assert.ok(errors.includes(reason))
})

test('a real electric trap consumes the ward only after the existing emergency shield',()=>{
  const map=structuredClone(compound)
  const trap={type:'trap',id:'test-electric',trapType:'electric',name:'בדיקה',x:9,y:9,effect:{strength:1,durationTurns:1}}
  map.items.push(trap)
  for(const shield of [false,true]){
    const v=send(won(),'reward','ward')
    v.trapStates[trap.id]={triggered:false}
    if(shield) v.perks.active.guest.push('emergency-shield')
    let next=advanceVisit(map,v,'forward')
    if(next.pendingAction) next=resolvePendingTrap(map,next,true)
    assert.ok(next.trapStates[trap.id].triggered)
    assert.equal(next.guest.health,100)
    assert.equal(next.adventure.inventory.items.ward.quantity,Number(shield))
    assert.equal(next.guest.stepsTaken,2)
    assert.deepEqual(next.equipment,v.equipment)
  }
})
