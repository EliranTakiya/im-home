import test from 'node:test'
import assert from 'node:assert/strict'
import { guardianTimeline } from './manorGuardian.js'
import { flashMs, trapVisual } from './manorTraps.js'
import { createChallengeCompound } from './challenges/houses.js'
import { createVisit, advanceVisit, resolvePendingTrap } from './visitEngine.js'
import { localLight } from './manorLight.js'
import { frameBudget } from './manorMotion.js'

test('Guardian only appears during presence and reacts once to each new owner perk',()=>{
  const events=[]
  const visit={guardian:{phase:'waiting'},perks:{events}}
  const tick=guardianTimeline(visit)
  assert.equal(tick(visit,0).visible,false)
  visit.guardian.phase='present'
  assert.equal(tick(visit,10).fade,0)
  assert.equal(tick(visit,510).fade,1)
  events.push({role:'guest',type:'perk-activated'})
  assert.equal(tick(visit,520).pulse,1)
  for(const perkId of ['spectator-control','trap-reinforcement','trap-map']){
    events.push({role:'owner',type:'perk-activated',perkId})
    const time=events.length*1000
    assert.equal(tick(visit,time).pulse,0)
    assert.equal(tick(visit,time+430).perk,perkId)
    assert.equal(tick(visit,time+430).pulse,.5)
    assert.equal(tick(visit,time+900).pulse,1)
  }
  visit.guardian.phase='retreated'
  assert.equal(tick(visit,5000).visible,false)
  assert.equal(tick(visit,5500).fade,1)
  assert.equal(guardianTimeline(visit)(visit,5600).pulse,1)
})

test('only committed activations or detection can expose hidden trap effects',()=>{
  const house=createChallengeCompound('beginner-house')
  for(const trap of house.items.filter(item=>item.type==='trap')){
    const hidden={...trap,visibility:'hidden'}
    const visit=createVisit(house)
    assert.equal(trapVisual(hidden,visit,0),null)
    assert.equal(trapVisual(hidden,visit,Infinity),null)
    visit.trapStates[trap.id].triggered=true
    assert.equal(trapVisual(hidden,visit,0).burst,1)
    assert.equal(trapVisual(hidden,visit,flashMs/2).burst,.5)
    assert.equal(trapVisual(hidden,visit,flashMs),null)
  }
})
test('electric and floor effects follow actual trap states, including Guest damage',()=>{
  const house=createChallengeCompound('beginner-house')
  for(const [x,y,id] of [[7,5,'b-electric'],[3,6,'b-floor']]){
    const visit=createVisit(house)
    visit.guest.position={x,y}
    let next=advanceVisit(house,visit,'forward')
    if(next.pendingAction) next=resolvePendingTrap(house,next,true)
    const trap=house.items.find(item=>item.id===id)
    assert.equal(trapVisual(trap,visit,0).burst,0)
    assert.equal(trapVisual(trap,next,0).burst,1)
    if(id==='b-electric') assert.ok(next.guest.health<visit.guest.health)
  }
})

test('hidden gas obeys the equipment detection range and the active cloud lifetime',()=>{
  const house=createChallengeCompound('beginner-house')
  const trap=house.items.find(item=>item.id==='b-gas')
  const visit=createVisit(house)
  visit.guest.position={x:trap.x-1,y:trap.y}
  visit.equipment={tools:{mask:{id:'gas-mask',upgradeLevel:0}}}
  assert.equal(trapVisual(trap,visit,Infinity),null)
  visit.equipment.tools.mask.upgradeLevel=1
  assert.ok(trapVisual(trap,visit,Infinity).area)
  visit.guest.position=visit.entrance
  assert.equal(trapVisual(trap,visit,Infinity),null)
  visit.trapStates[trap.id]={triggered:true,gasTurnsRemaining:2}
  assert.ok(trapVisual(trap,visit,Infinity).area)
  visit.trapStates[trap.id].gasTurnsRemaining=0
  assert.equal(trapVisual(trap,visit,Infinity),null)
})

test('ambient lighting fades with distance and shadows point away from light',()=>{
  const lamps=[[20,10]]
  assert.equal(localLight(lamps,500,500).amount,0)
  assert.equal(localLight(lamps,20,75).amount,1)
  assert.ok(localLight(lamps,50,75).dx>0)
  assert.ok(localLight(lamps,0,75).dx<0)
})

test('adaptive particle and frame budgets recover after a sustained slowdown',()=>{
  const budget=frameBudget()
  let t=0
  assert.equal(budget(t),15)
  for(let i=0;i<30;i++) budget(t+=34)
  assert.equal(budget(t),31)
  for(let i=0;i<50;i++) budget(t+=16)
  assert.equal(budget(t),15)
})
