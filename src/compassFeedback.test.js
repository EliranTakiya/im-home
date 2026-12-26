import test from 'node:test'
import assert from 'node:assert/strict'
import {compassLight,healingSince,highlightedArrow,movementBlocked,relativeArrows} from './compassFeedback.js'
import {createChallengeCompound} from './challenges/houses.js'
import {loadActiveChallenge,saveActiveChallenge} from './challenges/progress.js'
import {createVisit,advanceVisit} from './visitEngine.js'
import {moveOnFloor,floorDirections} from './manorDirections.js'
import {interact} from './adventure.js'
import {collect} from './adventureInventory.js'
import {adventureConfig} from './adventureConfig.js'

const houseId='beginner-house'
const compound=createChallengeCompound(houseId)
const fresh=()=>createVisit(compound,{visitType:'challenge',houseId})

test('danger overrides ward at 25 percent, including after saving and restoring',()=>{
  const visit=fresh()
  assert.equal(compassLight(visit),'normal')
  collect(visit.adventure.inventory,adventureConfig.items,'ward','lamp')
  visit.guest.health=26
  assert.equal(compassLight(visit),'ward')
  visit.guest.health=25
  const snapshot=structuredClone(visit)
  assert.equal(compassLight(visit),'danger')
  assert.deepEqual(visit,snapshot)
  let record
  const store={setItem:(_,v)=>record=v,getItem:()=>record}
  assert.ok(saveActiveChallenge({houseId,compound,visit},store))
  const resumed=loadActiveChallenge(store).visit
  assert.equal(compassLight(resumed),'danger')
  assert.deepEqual(resumed.adventure,visit.adventure)
})

test('only successful new potion uses signal a healing wave, returning to current ward or low health',()=>{
  const v=fresh()
  const bag=v.adventure.inventory
  collect(bag,adventureConfig.items,'ward','lamp')
  collect(bag,adventureConfig.items,'tonic','vault')
  const action={type:'drink',id:'tonic',receipt:0}
  assert.equal(interact(compound,v,action),v)
  assert.equal(healingSince(bag.uses,0),false)
  v.guest.health=20
  const next=interact(compound,v,action)
  const uses=next.adventure.inventory.uses
  assert.equal(healingSince(uses,0),true)
  assert.equal(compassLight(next),'ward')
  assert.equal(interact(compound,next,action),next)
  assert.equal(healingSince(uses,uses.length),false)
  assert.equal(healingSince([{trigger:'trapDamage'}],0),false)
})

test('wall, closed passage, stun and spectator block retain their original step effects',()=>{
  const v=fresh()
  const wall=moveOnFloor(compound,v,'west')
  assert.equal(movementBlocked(v,wall),true)
  assert.equal(wall.guest.stepsTaken,0)
  const next=advanceVisit(compound,v,'forward')
  assert.equal(movementBlocked(v,next),false)
  const door=fresh()
  door.guest.position={x:8,y:8}
  assert.ok(movementBlocked(door,moveOnFloor(compound,door,'east')))
  v.guest.stunTurnsRemaining=1
  assert.ok(movementBlocked(v,advanceVisit(compound,v,'forward')))
  v.spectator.blockedMovePending=true
  const blocked=advanceVisit(compound,v,'forward')
  assert.ok(movementBlocked(v,blocked))
  assert.equal(blocked.guest.stepsTaken,1)
  assert.equal(movementBlocked(v,{...v,pendingAction:{}}),false)
})

test('the same 16 relative commands illuminate their matching floor vectors without changing facing or steps',()=>{
  for(const {direction:facing} of floorDirections){
    const v=fresh()
    v.guest.position={x:3,y:2}
    v.guest.facing=facing
    for(const {direction} of relativeArrows){
      const arrow=highlightedArrow(true,direction,facing)
      assert.equal(highlightedArrow(false,direction,facing),direction)
      assert.equal(highlightedArrow(true,arrow,facing),arrow)
      const flat=advanceVisit(compound,v,direction),iso=moveOnFloor(compound,v,arrow)
      assert.deepEqual(flat.guest.position,iso.guest.position)
      assert.equal(flat.guest.stepsTaken,1)
      assert.equal(iso.guest.stepsTaken,1)
      assert.equal(v.guest.facing,facing)
      assert.equal(v.guest.stepsTaken,0)
    }
  }
})

test('a block masks healing, then critical health, then ward, with no persisted visual flags',()=>{
  const v=fresh()
  v.guest.health=1
  collect(v.adventure.inventory,adventureConfig.items,'ward','lamp')
  const snapshot=structuredClone(v)
  assert.equal(compassLight(v,true,true),'blocked')
  assert.equal(compassLight(v,false,true),'healing')
  assert.equal(compassLight(v,false,false),'danger')
  assert.deepEqual(v,snapshot)
  v.guest.health=26
  assert.equal(compassLight(v),'ward')
  v.adventure.inventory.items.ward.quantity=0
  assert.equal(compassLight(v),'normal')
})
