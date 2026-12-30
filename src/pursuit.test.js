import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createChallengeCompound} from './challenges/houses.js'
import {createVisit} from './visitEngine.js'
import {pursue} from './pursuit.js'
import {closedPassage} from './navigation.js'
test('guard advances, one way block expires after a step, player homes excluded',()=>{
 const c=createChallengeCompound('beginner-house')
 const v=createVisit(c,{visitType:'challenge',ownerMode:'ai'})
 v.relics={}
 v.guest.position={x:9,y:9}
 const g={phase:'present',difficulty:'hard',eventLog:[]}
 pursue(g,c,{...v,visitType:'player-house'})
 assert.equal(g.position,undefined)
 pursue(g,c,v)
 v.guardian=g
 assert.deepEqual(g.position,{x:9,y:10})
 assert.ok(closedPassage(v,v.guest.position,g.position))
 v.guest.stepsTaken++
 assert.ok(!closedPassage(v,v.guest.position,g.position))
})
