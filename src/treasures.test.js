import test from 'node:test'
import assert from 'node:assert/strict'
import {treasures,initialProfile,loadProfile,saveProfile,award,choose,prepareRelics,activateRelic,commitDiscovery} from './treasures.js'

const visit=id=>({id,visitType:'challenge',houseId:'beginner-house',outcome:'completed',adventure:{trail:{status:'done'},sites:[{id:'oak',status:'done',type:'chest'}]}})
test('thirty treasures, no double claims, combined medallion, restricted loadout',()=>{
 let p=initialProfile()
 for(let i=0;i<35;i++){
   p=award(p,visit(i))
   assert.deepEqual(award(p,visit(i)),p)
 }
 assert.equal(treasures.length,30)
 assert.equal(Object.keys(p.owned).length,30)
 p=choose(p,'t1','equipped')
 assert.equal(choose(p,'t7','equipped'),p)
 p=choose(p,'t0','equipped')
 assert.equal(choose(p,'t2','equipped'),p)
 assert.equal(choose(p,'t10','equipped'),p)
})
test('profile round trip, invalid save preserved and consumable spent once',()=>{
 let data
 const db={getItem:()=>data,setItem:(_,x)=>{data=x}}
 const p=initialProfile()
 p.owned.t16={}
 saveProfile(choose(p,'t16','equipped'),db)
 const v={...visit('a'),outcome:'active',guest:{position:{x:0,y:0},health:50},events:[]}
 prepareRelics(v,loadProfile(db))
 const next=activateRelic(v,'t16',0)
 assert.equal(next.guest.health,58)
 commitDiscovery(next,db)
 assert.deepEqual(loadProfile(db).equipped,[])
 assert.equal(activateRelic(next,'t16',1),next)
 data='{"version":99}'
 assert.throws(()=>saveProfile(p,db))
 assert.equal(data,'{"version":99}')
})
