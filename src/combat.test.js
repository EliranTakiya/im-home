import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fight,createCombat} from './combat.js'
function battle(){
 const v={visitType:'challenge',ownerMode:'ai',outcome:'active',guest:{position:{x:2,y:1},health:100,damageTaken:0},guardian:{position:{x:1,y:1},phase:'present',difficulty:'normal'},relics:{items:[],spent:[]},events:[]}
 createCombat(v)
 return v
}
test('optional combat is atomic, guards, cooldowns and victory survive reload',()=>{
 let v=battle()
 v=fight(v,'guard',0)
 assert.equal(fight(v,'guard',1),v)
 v=fight(v,'spell',1)
 assert.equal(v.guest.health,99)
 v=JSON.parse(JSON.stringify(v))
 assert.equal(fight(v,'spell',2),v)
 assert.equal(fight(v,'blade',1),v)
 const won=fight(v,'blade',2)
 assert.equal(won.combat.finished,'won')
 assert.equal(won.guardian.phase,'retreated')
 assert.equal(won.outcome,'active')
})
test('no human combat, retreat and lethal damage',()=>{
 const v=battle()
 v.guest.health=2
 assert.equal(fight(v,'blade',0).outcome,'dead')
 assert.equal(fight(v,'leave',0).combat.finished,'retreat')
 v.visitType='player-house'
 assert.equal(fight(v,'blade',0),v)
})
