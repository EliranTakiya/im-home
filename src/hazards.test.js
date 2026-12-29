import test from 'node:test'
import assert from 'node:assert/strict'
import {hazards,hazardImpact} from './hazards.js'
import {createChallengeCompound} from './challenges/houses.js'
import {createVisit,advanceVisit,resolvePendingTrap,saveActiveVisit,loadActiveVisit} from './visitEngine.js'
import {createVisitEquipment,EQUIPMENT_CATALOG} from './equipment.js'
import {normalizeTrapData} from './traps.js'
import {specials} from './specialTraps.js'

const scene=(...types)=>{
  const c=createChallengeCompound('beginner-house')
  c.items=c.items.filter(i=>i.type!=='trap')
  types.forEach((trapType,i)=>c.items.push(normalizeTrapData({id:'h'+i,type:'trap',trapType,x:9,y:10-i,effect:{strength:2}})))
  return c
}
for(const [type] of hazards) test(type+' activation, bounded effects, tool, reload, no replay',()=>{
  const c=scene(type),id=type+'-guard'
  assert.equal(Object.keys(specials).length,20)
  assert.ok(EQUIPMENT_CATALOG[id].unlock>0)
  const v=createVisit(c)
  for(const n of [1,2,3]){
    const effect=hazardImpact(type,n,v,2)
    assert.ok((effect.damage??0)<=25 && (effect.delay??0)<=4)
  }
  const bare=advanceVisit(c,v,'forward')
  assert.equal(bare.trapStates.h0.triggered,true)
  assert.ok(bare.events.some(e=>e.type==='hazard'))
  const pending=advanceVisit(c,createVisit(c,{equipment:createVisitEquipment({},[id])}),'forward')
  let data
  const storage={getItem:()=>data,setItem:(_,x)=>{data=x}}
  assert.ok(saveActiveVisit(c,pending,storage))
  const restored=loadActiveVisit(storage)
  const next=resolvePendingTrap(restored.compound,restored.session,true,id)
  assert.equal(next.equipment.tools[id].usesRemaining,0)
  assert.equal(next.guest.health,100)
  assert.equal(next.guest.stunTurnsRemaining,0)
  assert.equal(next.guest.position.y,10)
  assert.equal(next.guest.stepsTaken,1)
  assert.equal(resolvePendingTrap(c,next,true,id),next)
})
test('curse and poison consume one amplification and exactly two following ticks',()=>{
  const c=scene('curse','poison')
  let v=createVisit(c)
  for(let i=0;i<5;i++) v=advanceVisit(c,JSON.parse(JSON.stringify(v)),'forward')
  assert.equal(v.guest.damageTaken,12)
  assert.ok(!v.guest.curse && !v.guest.poison)
})

import {runes} from './runes.js'
test('every added hazard has its own engraving',()=>{
  assert.equal(new Set(hazards.map(([id])=>runes[id]).filter(Boolean)).size,17)
})
