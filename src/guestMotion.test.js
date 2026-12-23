import test from 'node:test'
import assert from 'node:assert/strict'
import { createGuestMotion, guestPose } from './guestMotion.js'
import { createChallengeCompound } from './challenges/houses.js'
import { createVisit } from './visitEngine.js'
import { floorDirections, moveOnFloor } from './manorDirections.js'

const house = createChallengeCompound('beginner-house')
function fixture(facing='north') {
  const visit = createVisit(house,{visitType:'challenge',ownerMode:'ai'})
  visit.guest.position = {x:3,y:2}
  visit.guest.facing = facing
  return visit
}

test('all 16 Guest turns end on the projected heading with one accepted step', () => {
  for(const {direction:from} of floorDirections) for(const {direction:to,dx,dy} of floorDirections) {
    const initial = fixture(from)
    const animate = createGuestMotion(initial)
    const moved = moveOnFloor(house,initial,to)
    const start = animate(moved,0)
    const middle = animate(moved,78)
    const end = animate(moved,320)
    assert.equal(start.angle,guestPose(from).angle)
    assert.equal(Math.sign(Math.cos(end.angle)),Math.sign(dx))
    assert.equal(Math.sign(Math.sin(end.angle)),Math.sign(dy))
    if (Math.cos(end.angle-start.angle)<-.99) {
      assert.ok(Math.abs(Math.cos(middle.angle-start.angle))<1e-6)
      assert.ok(Math.abs(Math.abs(end.angle-start.angle)-Math.PI)<1e-6)
    }
    assert.ok(middle.stride>0)
    assert.equal(end.stride,0)
    assert.equal(moved.guest.stepsTaken,1)
  }
})

test('idle, repeated frames, walking and a rapid reversal do not enqueue actions', () => {
  const initial = fixture()
  const animate = createGuestMotion(initial)
  assert.notEqual(animate(initial,0).breath,animate(initial,420).breath)
  const first = moveOnFloor(house,initial,'east')
  animate(first,500)
  const midway = animate(first,570)
  const second = moveOnFloor(house,first,'west')
  const reverse = animate(second,570)
  assert.equal(reverse.angle,midway.angle)
  assert.equal(reverse.foot,-midway.foot)
  assert.deepEqual(animate(second,570),reverse)
  assert.equal(animate(second,950).stride,0)
  assert.equal(second.guest.stepsTaken,2)
  assert.deepEqual(second.guest.position,initial.guest.position)
})

test('damage plays once per new event and blends into defeat, without replay on load', () => {
  const visit = fixture()
  const animate = createGuestMotion(visit)
  const hit = {...visit,events:[{type:'damage'}]}
  animate(hit,0)
  assert.equal(animate(hit,75).hit,1)
  assert.equal(animate({...hit},600).hit,0)
  assert.equal(createGuestMotion(hit)(hit,0).hit,0)
  const dead = {...hit,outcome:'dead',events:[...hit.events,{type:'damage'}]}
  animate(dead,700)
  assert.equal(animate(dead,775).hit,1)
  const final = animate(dead,1700)
  assert.equal(final.hit,0)
  assert.equal(final.kneel,1)
  assert.equal(final.salute,0)
})

test('completion raises the arm and settles after a single jump', () => {
  const visit = fixture()
  const animate = createGuestMotion(visit)
  const won = {...visit,outcome:'completed'}
  animate(won,0)
  assert.ok(animate(won,430).lift>20)
  const final = animate(won,1000)
  assert.equal(final.salute,1)
  assert.equal(final.kneel,0)
  assert.ok(final.lift<1e-6)
})
