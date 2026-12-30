import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createChallengeCompound,CHALLENGE_HOUSES} from './challenges/houses.js'
import {prepareJourney} from './challenges/journeys.js'
import {createVisit} from './visitEngine.js'
import {trackAdventure,interact} from './adventure.js'
import {validSites} from './expedition.js'

test('beginner evidence persists across rooms, one reward, no duplicate',()=>{
 const c=prepareJourney(createChallengeCompound('beginner-house'),CHALLENGE_HOUSES[0])
 const v=createVisit(c)
 const action={type:'trail',value:'ward'}
 assert.equal(interact(c,v,action),v)
 for(const s of v.adventure.sites.filter(s=>s.evidence)){
   v.guest.position={x:s.x,y:s.y}
   trackAdventure(v)
   trackAdventure(v)
 }
 assert.equal(v.adventure.trail.found.length,3)
 let saved=JSON.parse(JSON.stringify(v))
 assert.equal(saved.adventure.trail.status,'locked')
 assert.equal(interact(c,saved,action),saved)
 for(const value of ['◆','☀','☾','check']){
   const input={type:'seal',value,attempt:0,draft:saved.adventure.trail.seal.draft}
   saved=interact(c,saved,input)
   assert.equal(interact(c,saved,input),saved)
 }
 const claimed=interact(c,saved,action)
 assert.equal(claimed.adventure.inventory.items.ward.quantity,1)
 assert.equal(interact(c,claimed,{type:'trail',value:'steps'}),claimed)
 assert.equal(interact(c,saved,{type:'trail',value:'steps'}).stepBudget,v.stepBudget+4)
 assert.equal(validSites(c,[c.map.adventureSites[0]]),false)
})
test('risky passage is optional and cannot kill or pay twice',()=>{
 const c=prepareJourney(createChallengeCompound('beginner-house'),CHALLENGE_HOUSES[0])
 const v=createVisit(c),s=v.adventure.sites.find(t=>t.risk)
 v.guest.position={x:s.x,y:s.y}
 trackAdventure(v)
 const a={type:'pass',id:s.id,attempt:0}
 v.guest.health=10
 assert.equal(interact(c,v,a),v)
 v.guest.health=100
 const next=interact(c,v,a)
 assert.equal(next.guest.health,90)
 assert.deepEqual(next.guest.position,s.exit)
 assert.equal(interact(c,next,a),next)
 assert.equal(interact(c,v,{...a,type:'stay'}).guest.health,100)
})
