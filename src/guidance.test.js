import {test} from 'node:test'
import assert from 'node:assert/strict'
import {guidance,checkChain} from './guidance.js'
import {createChallengeCompound} from './challenges/houses.js'
import {createVisit} from './visitEngine.js'
import {siteFor} from './expedition.js'
test('navigation omits secret stations and target, and rejects duplicate mechanism links',()=>{
 const c=createChallengeCompound('beginner-house')
 c.map.adventureSites=[siteFor('secret',9,10),siteFor('choice',9,9)]
 const v=createVisit(c)
 assert.equal(guidance(c,v),'')
 c.map.guidance='partial'
 assert.match(guidance(c,v),/צומת/)
 assert.doesNotMatch(guidance(c,v),/J10/)
 c.map.guidance='clear'
 assert.match(guidance(c,v),/J10/)
 assert.equal(checkChain([{link:'trap'},{link:'trap'}]),false)
})
