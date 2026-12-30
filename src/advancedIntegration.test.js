import {test} from 'node:test'
import assert from 'node:assert/strict'
import {migrateProfile,initialProfile,award,prepareRelics} from './treasures.js'
import {createChallengeCompound,CHALLENGE_HOUSES} from './challenges/houses.js'
import {prepareJourney} from './challenges/journeys.js'
import {createChallengeVisit} from './challengeVisit.js'
import {createCombat,fight} from './combat.js'
import {advanceVisit} from './visitEngine.js'
import {interact,availableSite} from './adventure.js'
import {saveActiveChallenge,loadActiveChallenge} from './challenges/progress.js'

test('old treasury migration is lossless and idempotent',()=>{
 const before={...initialProfile(),version:1,owned:{t7:{source:'chest'}},xp:112,display:['t7']}
 const p=migrateProfile(before)
 assert.equal(p.version,2)
 assert.deepEqual(p.owned,before.owned)
 assert.deepEqual(p.display,before.display)
 assert.equal(p.xp,112)
 assert.deepEqual(migrateProfile(p),p)
 assert.equal(before.version,1)
 assert.throws(()=>migrateProfile({version:9}))
})

test('beginner loadout, lock, combat, save, victory, rewards and next visit',()=>{
 const h=CHALLENGE_HOUSES[0],compound=prepareJourney(createChallengeCompound(h.id),h)
 const target={houseId:h.id,visitType:'challenge',mapSource:'challenge-catalog',compound}
 let v=createChallengeVisit(target,{id:'first',difficulty:'normal',random:()=>0})
 const p=initialProfile()
 prepareRelics(v,p)
 createCombat(v)
 v=advanceVisit(compound,v,'forward')
 const send=(type,value)=>{
   const s=availableSite(v)
   v=interact(compound,v,{id:s.id,type,value,attempt:s.attempts})
 }
 send('start')
 send('hint')
 if(availableSite(v).puzzle.memory)send('cover')
 send('answer',availableSite(v).puzzle.answer)
 send('reward','walk')
 v.guardian={...v.guardian,phase:'present',position:{...v.entrance}}
 v=fight(v,'guard',0)
 v=fight(v,'spell',1)
 const mem=new Map()
 const storage={getItem:k=>mem.get(k),setItem:(k,s)=>mem.set(k,s)}
 assert.ok(saveActiveChallenge({...target,visit:v},storage))
 const restored=loadActiveChallenge(storage)
 assert.deepEqual(restored.visit.combat,v.combat)
 assert.deepEqual(restored.visit.adventure,v.adventure)
 assert.equal(restored.visit.adventure.spent,1)
 assert.equal(restored.visit.adventure.sites[0].puzzle.revealed,1)
 v=fight(restored.visit,'blade',2)
 for(let i=0;i<120&&v.outcome==='active';i++)v=advanceVisit(compound,v)
 assert.equal(v.outcome,'completed')
 const earned=award(p,v)
 assert.ok(earned.owned.t14&&earned.xp>0)
 assert.deepEqual(award(earned,v),earned)
 const replay=createChallengeVisit(target,{id:'next',difficulty:'hard'})
 prepareRelics(replay,earned)
 createCombat(replay)
 assert.equal(replay.combat.round,0)
 assert.equal(replay.guest.health,100)
})
