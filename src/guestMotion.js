const clamp = x => Math.max(0, Math.min(1, x))
const smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x))
const pulse = phase => phase >= 1 ? 0 : Math.sin(phase * Math.PI)
const yaw = { north: -1, east: 1, south: 3, west: 5 }

export function guestPose(facing) {
  const angle = (yaw[facing] ?? -1) * Math.PI / 4
  return { angle, front: Math.sin(angle) > 0, flip: Math.cos(angle) < 0 }
}

// Purely visual clock. One accepted adjacent displacement starts one stride.
// Re-target the current pose immediately, including during an unfinished turn.
export function createGuestMotion(initial) {
  let previous = initial
  let turnStart = -Infinity, stepStart = -Infinity, hurt = -Infinity
  let finish = initial.outcome === 'active' ? Infinity : -Infinity
  let from = guestPose(initial.guest.facing).angle
  let arc = 0
  let foot = 1
  const heading = t => from + arc * smooth((t - turnStart) / 156)

  return (visit, t) => {
    if (visit !== previous) {
      const guest = visit.guest
      const old = previous.guest
      if (old.facing !== guest.facing) {
        from = heading(t)
        const delta = guestPose(guest.facing).angle - from
        arc = Math.atan2(Math.sin(delta), Math.cos(delta))
        turnStart = t
      }
      const dx = guest.position.x - old.position.x
      const dy = guest.position.y - old.position.y
      if (dx || dy) {
        stepStart = Math.abs(dx) + Math.abs(dy) === 1 ? t : -Infinity
        foot *= -1
      }
      for (let i = previous.events.length; i < visit.events.length; i++) {
        if (visit.events[i].type === 'damage') hurt = t
      }
      if (guest.health < old.health) hurt = t
      if (previous.outcome === 'active' && visit.outcome !== 'active') finish = t
      previous = visit
    }
    const terminal = clamp((t - finish) / 900)
    const phase = clamp((t - stepStart) / 270)
    const hit = smooth((t - hurt) / 75) * (1 - smooth((t - hurt - 75) / 340))
    const stride = pulse(phase) * (1 - smooth(terminal * 3)) * (1 - hit * .65)
    const win = visit.outcome === 'completed'
    return {
      angle: heading(t), hit, foot, stride,
      swing: foot * stride * Math.cos(phase * Math.PI) * 2,
      breath: Math.sin(t * .0032) * (1 - stride) * (1 - terminal),
      lift: win ? pulse(smooth((terminal - .12) / .7)) * 24 : 0,
      salute: win ? smooth(terminal * 2.5) : 0,
      kneel: win ? 0 : smooth((terminal - .1) / .84),
    }
  }
}
