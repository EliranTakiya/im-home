import test from 'node:test'
import assert from 'node:assert/strict'
import {train,level,deploySkills,milestones} from './skills.js'
test('milestone credit once, one active specialization, no stacking',()=>{
 const p={},v={id:'visit',outcome:'completed',guest:{damageTaken:0},relics:{},stepBudget:18}
 milestones(p,v)
 milestones(p,v)
 assert.equal(p.xp,85)
 assert.equal(level(p),2)
 const explorer=train(p,0)
 assert.equal(train(explorer,1),explorer)
 deploySkills(v,explorer)
 deploySkills(v,explorer)
 assert.equal(v.stepBudget,20)
})
