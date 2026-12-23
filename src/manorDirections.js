import { directionFacing } from './navigation.js'
import { advanceVisit } from './visitEngine.js'
import { project } from './manor.js'

// Project a unit step with the same transform as the painted floor.
const origin = project({ x: 0, y: 0 })
export const floorDirections = Object.entries({
  north: 'צפון', east: 'מזרח', south: 'דרום', west: 'מערב',
}).map(([direction, label]) => {
  const [x, y] = project(directionFacing(direction))
  const dx = x - origin[0]
  const dy = y - origin[1]
  return { direction, label, dx, dy, angle: Math.atan2(dy, dx) }
})

export function moveOnFloor(compound, current, direction) {
  const command = ['forward', 'right', 'backward', 'left'].find(
    key => directionFacing(current.guest.facing, key)?.facing === direction
  )
  if (!command) return current
  const next = advanceVisit(compound, current, command)
  // The fallback pad deliberately backs up without turning. Only turn for
  // an accepted reverse floor step, including a step awaiting a trap decision.
  if (command !== 'backward' || next === current) return next
  const { x, y } = current.guest.position
  if (!next.pendingAction && next.guest.position.x === x && next.guest.position.y === y) return next
  return { ...next, guest: { ...next.guest, facing: direction } }
}

export function floorAnchor(pos, camera, scale, width, height, ratio) {
  return {
    x: (width / 2 + (pos[0] - camera[0]) * scale) / ratio,
    y: (height / 2 + (pos[1] - camera[1]) * scale) / ratio,
    spacing: Math.max(50, 64 * scale / ratio),
  }
}
