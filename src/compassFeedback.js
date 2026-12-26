import {adventureConfig} from './adventureConfig.js'
import {directionFacing} from './navigation.js'
import {floorDirections} from './manorDirections.js'

// Presentation only. The Guardian's difficulty-specific thresholds are unrelated.
export function compassLight(visit, blocked=false, healing=false) {
  if (blocked) return 'blocked'
  if (healing) return 'healing'
  if (visit.guest.health <= adventureConfig.maxHealth * .25) return 'danger'
  return visit.adventure?.inventory.items.ward?.quantity > 0 ? 'ward' : 'normal'
}

export function healingSince(uses, cursor) {
  return uses.slice(cursor).some(use => use.trigger === 'heal')
}

export function movementBlocked(before, after) {
  if (before.outcome !== 'active' || before.pendingAction || after.pendingAction) return false
  if (before === after) return true
  return after.events.slice(before.events.length).some(e =>
    ['blocked','spectator-block','stun','door'].includes(e.type)) &&
    before.guest.position.x === after.guest.position.x && before.guest.position.y === after.guest.position.y
}

// Only the highlight needs translation for relative keyboard commands on the floor.
export function highlightedArrow(iso, command, facing) {
  if (!iso || floorDirections.some(d=>d.direction===command)) return command
  return directionFacing(facing,command)?.facing
}

export const relativeArrows = [
  {direction:'forward', label:'קדימה', dx:0, dy:-1},
  {direction:'left', label:'שמאלה', dx:-1, dy:0},
  {direction:'backward', label:'אחורה', dx:0, dy:1},
  {direction:'right', label:'ימינה', dx:1, dy:0},
]
