import test from 'node:test'
import assert from 'node:assert/strict'
import {craft,grantOre,loadCrafts} from './crafting.js'
test('materials, recipes and upgrades are finite and apply once',()=>{
 const p={owned:{t14:{},t7:{},t0:{},t1:{}}}
 grantOre(p)
 grantOre(p)
 assert.equal(p.material,4)
 const next=craft(p,'guard')
 assert.equal(next.material,0)
 assert.equal(craft(next,'temper'),next)
 assert.equal(craft({...p,crafted:{guard:true}},'guard').material,4)
 const v={relics:{},equipment:{tools:{tool:{usesRemaining:1}}}}
 loadCrafts(v,next)
 loadCrafts(v,next)
 assert.equal(v.equipment.tools.tool.usesRemaining,2)
})
