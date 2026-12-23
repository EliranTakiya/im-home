import test from 'node:test'
import assert from 'node:assert/strict'
import { createChallengeCompound } from './challenges/houses.js'
import { createVisit, advanceVisit } from './visitEngine.js'
import { floorDirections, moveOnFloor } from './manorDirections.js'
import { guestPose } from './manorMotion.js'
import { project } from './manor.js'

const house = createChallengeCompound('beginner-house')
const fixture = () => createVisit(house, { visitType: 'challenge', ownerMode: 'ai' })

test('floor buttons follow all four screen diagonals from every facing in one turn', () => {
  assert.deepEqual(floorDirections.map(({dx,dy})=>[dx,dy]), [[64,-32],[64,32],[-64,32],[-64,-32]])
  for (const facing of ['north','south','east','west']) {
    for (const {direction,dx,dy} of floorDirections) {
      const visit = fixture()
      visit.guest.position = {x:3,y:2}
      visit.guest.facing = facing
      const before = structuredClone(visit)
      const next = moveOnFloor(house,visit,direction)
      const start = project(visit.guest.position)
      assert.deepEqual(project(next.guest.position), [start[0]+dx,start[1]+dy])
      assert.equal(next.guest.facing,direction)
      assert.equal(next.guest.stepsTaken,1)
      assert.equal(next.guest.turns,1)
      assert.deepEqual(visit,before)
    }
  }
})

test('floor movement preserves walls, pending decisions, spectator blocks and trap consequences', () => {
  const visit = fixture()
  assert.equal(moveOnFloor(house,visit,'south'),visit)
  visit.guest.position = {x:7,y:5}
  visit.guest.facing = 'south'
  visit.pendingAction = {kind:'trap'}
  assert.equal(moveOnFloor(house,visit,'north'),visit)
  visit.pendingAction = null
  visit.spectator.blockedMovePending = true
  assert.deepEqual(moveOnFloor(house,visit,'north'),advanceVisit(house,visit,'backward'))
  visit.spectator.blockedMovePending = false
  const expected = advanceVisit(house,visit,'backward')
  expected.guest.facing = 'north'
  assert.deepEqual(moveOnFloor(house,visit,'north'),expected)
  assert.ok(expected.trapStates['b-electric'].triggered)
})

test('four distinct sprite orientations match projected movement, including reversals', () => {
  for (const {direction,dx,dy} of floorDirections) {
    const pose=guestPose(direction)
    assert.equal(pose.front,dy>0)
    assert.equal(pose.flip,dx<0)
    assert.equal(Math.sign(Math.cos(pose.angle)),Math.sign(dx))
    assert.equal(Math.sign(Math.sin(pose.angle)),Math.sign(dy))
  }
})
