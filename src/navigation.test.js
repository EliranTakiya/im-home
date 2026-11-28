import test from 'node:test'
import assert from 'node:assert/strict'
import { COMPOUND_STORAGE_KEY, STARTER_ITEMS, createCompoundData, loadCompound, saveCompound } from './compound.js'
import { analyzeCompoundPaths, calculateStepBudget, facingRotationDegrees, findShortestPath, isWalkableTile, listReachableDestinationCandidates, minimumVisitSteps, relocatePersonalEntrance, selectRandomReachableDestination, stepTarget } from './navigation.js'

test('starter compound has several legal routes, useful junctions, and a data-derived round-trip step budget', () => {
  const compound = createCompoundData(STARTER_ITEMS)
  const analysis = analyzeCompoundPaths(compound)
  assert.equal(analysis.reachable, true)
  assert.ok(analysis.routeCount > 1)
  assert.ok(analysis.junctions.length > 0)
  assert.ok(analysis.minimumSteps > 0)
  assert.equal(analysis.stepBudget, Math.ceil(analysis.minimumSteps * 1.5))
  assert.equal(calculateStepBudget(compound), analysis.stepBudget)
})

test('personal entrances can move to connected perimeter tiles and update round-trip routes', () => {
  const original = createCompoundData(STARTER_ITEMS)
  const relocated = relocatePersonalEntrance(original, { x: 19, y: 6 })
  assert.equal(relocated.error, undefined)
  assert.deepEqual(relocated.compound.map.entrances[0], { id: 'main-entrance', x: 19, y: 6, side: 'east' })
  assert.deepEqual(relocated.compound.map.exits[0], { id: 'main-exit', x: 19, y: 6, side: 'east' })
  assert.deepEqual(minimumVisitSteps(relocated.compound).entrance, { x: 19, y: 6, side: 'east', id: 'main-entrance' })
  assert.notEqual(minimumVisitSteps(relocated.compound).steps, minimumVisitSteps(original).steps)
  const records = new Map()
  const storage = { getItem: (key) => records.get(key) ?? null, setItem: (key, value) => records.set(key, value) }
  saveCompound(relocated.compound, storage)
  assert.deepEqual(loadCompound(storage).map.entrances[0], { id: 'main-entrance', x: 19, y: 6, side: 'east' })
  assert.ok(records.has(COMPOUND_STORAGE_KEY))
})

test('entrance placement rejects interior, occupied, and disconnected perimeter tiles', () => {
  const compound = createCompoundData(STARTER_ITEMS)
  assert.equal(relocatePersonalEntrance(compound, { x: 10, y: 6 }).error, 'invalid')
  const trapped = { ...compound, items: [...compound.items, { id: 'edge-trap', type: 'trap', x: 19, y: 6, w: 1, h: 1, trapType: 'electric' }] }
  assert.equal(relocatePersonalEntrance(trapped, { x: 19, y: 6 }).error, 'occupied')
  assert.equal(relocatePersonalEntrance(compound, { x: 9, y: 0 }).error, 'route')
})

test('rooms disconnected by a wall are reported and cannot be treated as a valid compound', () => {
  const compound = createCompoundData(STARTER_ITEMS)
  compound.map.walls = Array.from({ length: compound.map.width }, (_, x) => ({ x, y: 3 }))
  const analysis = analyzeCompoundPaths(compound)
  assert.equal(isWalkableTile(compound, { x: 5, y: 3 }), false)
  assert.equal(findShortestPath(compound, compound.map.entrances[0], { x: 2, y: 2 }).length, 0)
  assert.equal(analysis.reachable, false)
  assert.ok(analysis.unreachableRooms > 0)
})

test('owner analysis identifies a trap-free route that bypasses a dense trap layout', () => {
  const traps = [
    { id: 'e1', type: 'trap', trapType: 'electric', x: 0, y: 4, w: 1, h: 1 },
    { id: 'g1', type: 'trap', trapType: 'gas', x: 1, y: 3, w: 1, h: 1 },
    { id: 'f1', type: 'trap', trapType: 'floor', x: 11, y: 4, w: 1, h: 1 },
  ]
  const analysis = analyzeCompoundPaths(createCompoundData([...STARTER_ITEMS, ...traps]))
  assert.equal(analysis.trapCount, 3)
  assert.equal(analysis.easyBypass, true)
  assert.equal(analysis.safestRisk, 0)
})

test('all four relative commands produce the expected compass movement from every facing', () => {
  const cases = {
    north: { forward: [0, -1, 'north'], backward: [0, 1, 'north'], left: [-1, 0, 'west'], right: [1, 0, 'east'] },
    east: { forward: [1, 0, 'east'], backward: [-1, 0, 'east'], left: [0, -1, 'north'], right: [0, 1, 'south'] },
    south: { forward: [0, 1, 'south'], backward: [0, -1, 'south'], left: [1, 0, 'east'], right: [-1, 0, 'west'] },
    west: { forward: [-1, 0, 'west'], backward: [1, 0, 'west'], left: [0, 1, 'south'], right: [0, -1, 'north'] },
  }
  for (const [facing, commands] of Object.entries(cases)) {
    for (const [command, [dx, dy, nextFacing]] of Object.entries(commands)) {
      assert.deepEqual(stepTarget({ x: 5, y: 5 }, facing, command), { position: { x: 5 + dx, y: 5 + dy }, facing: nextFacing }, `${facing} + ${command}`)
    }
  }
})

test('facing arrow rotation uses the same north-east-south-west screen coordinate order', () => {
  for (const [facing, degrees] of Object.entries({ north: 0, east: 90, south: 180, west: 270 })) {
    assert.equal(facingRotationDegrees(facing), degrees, `${facing} arrow angle`)
  }
  assert.equal(facingRotationDegrees('invalid'), null)
})

test('minimum route includes the return trip from the selected goal to the entrance', () => {
  const compound = createCompoundData(STARTER_ITEMS)
  const route = minimumVisitSteps(compound)
  assert.equal(route.steps, route.outbound.length - 1 + route.returning.length - 1)
  assert.deepEqual(
    { x: route.returning.at(-1).x, y: route.returning.at(-1).y },
    { x: route.entrance.x, y: route.entrance.y },
  )
})

test('destination candidates are reachable, exclude the entrance and traps, and support repeat avoidance', () => {
  const compound = createCompoundData(STARTER_ITEMS)
  const entrance = compound.map.entrances[0]
  const candidates = listReachableDestinationCandidates(compound, entrance)
  assert.ok(candidates.length > 1)
  assert.ok(candidates.every(({ point }) => isWalkableTile(compound, point)))
  assert.ok(candidates.every(({ point }) => point.x !== entrance.x || point.y !== entrance.y))
  assert.ok(candidates.every(({ point }) => !compound.items.some((item) => item.type === 'trap' && item.x === point.x && item.y === point.y)))
  const previous = candidates[0].point
  assert.deepEqual(selectRandomReachableDestination(compound, { previousDestination: previous, random: () => 0 }), candidates[1].point)
  const target = candidates.at(-1).point
  assert.equal(minimumVisitSteps(compound, target).steps, candidates.at(-1).steps)
})
