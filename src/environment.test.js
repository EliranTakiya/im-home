import test from 'node:test'
import assert from 'node:assert/strict'
import {reactions} from './environment.js'
import {createChallengeCompound} from './challenges/houses.js'
import {siteFor,validSites} from './expedition.js'
import {createVisit,advanceVisit} from './visitEngine.js'
import {normalizeTrapData} from './traps.js'
import {interact} from './adventure.js'
for(const [element,r] of Object.entries(reactions))test('environment '+element+' one link cannot generate rewards or damage twice',()=>{
 const c=createChallengeCompound('beginner-house')
 const s={...siteFor('choice',9,10),element,link:'device'}
 c.map.adventureSites=[s]
 assert.equal(validSites(c,[s]),false)
 c.items=[normalizeTrapData({type:'trap',trapType:r.targets[0],x:9,y:7,id:'device'})]
 assert.equal(validSites(c,[s]),true)
 const v=advanceVisit(c,createVisit(c),'forward')
 const a={type:'react',id:s.id,attempt:0}
 const next=interact(c,v,a)
 assert.ok(next.trapStates.device.ignored)
 assert.equal(interact(c,next,a),next)
 let walked=JSON.parse(JSON.stringify(next))
 for(let i=0;i<3;i++)walked=advanceVisit(c,walked,'forward')
 assert.equal(walked.guest.position.y,7)
 assert.equal(walked.guest.health,100)
 assert.equal(walked.trapStates.device.triggered,false)
})
