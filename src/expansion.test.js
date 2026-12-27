import test from 'node:test'
import assert from 'node:assert/strict'
import {createChallengeCompound} from './challenges/houses.js'
import {createVisit,advanceVisit} from './visitEngine.js'
import {availableSite,interact} from './adventure.js'
import {archiveRelics,siteFor,validSites} from './expedition.js'

test('personal timed challenge has its own deadline and rejects late answers across serialization',()=>{
  const c=createChallengeCompound('beginner-house')
  c.map.adventureSites=[siteFor('timed',9,10)]
  assert.ok(validSites(c,c.map.adventureSites))
  let v=advanceVisit(c,createVisit(c,{visitType:'player-house'}),'forward')
  const timer=structuredClone(v.gameplayTimer)
  const id=availableSite(v).id
  v=interact(c,v,{id,attempt:0,type:'start'},10)
  const answer=availableSite(v).puzzle.answer
  v=interact(c,JSON.parse(JSON.stringify(v)),{id,attempt:0,type:'answer',value:answer},35010)
  assert.equal(availableSite(v).attempts,1)
  assert.equal(availableSite(v).status,'ready')
  assert.deepEqual(v.gameplayTimer,timer)
  assert.equal(v.guardian,undefined)
})
test('hidden room, shortcut, seeded event and personal relic cannot pay twice',()=>{
  const c=createChallengeCompound('beginner-house')
  c.map.adventureSites=[{...siteFor('secret',9,10),exit:{x:9,y:9}},siteFor('event',9,9)]
  const v=createVisit(c,{visitType:'player-house',houseId:'mine'})
  assert.ok(v.adventure.sites.every(s=>s.hidden))
  const next=advanceVisit(c,v,'forward')
  const a={type:'pass',id:availableSite(next).id,attempt:0}
  const end=interact(c,next,a)
  assert.ok(end.stepBudget>v.stepBudget)
  assert.equal(interact(c,end,a),end)
  let data
  const store={getItem:()=>data,setItem:(_,v)=>data=v}
  assert.equal(archiveRelics(end,store).length,1)
  assert.equal(archiveRelics(end,store).length,1)
})
