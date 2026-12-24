// Geometry for the visit notification layer only. Coordinates are viewport pixels.
export function intersectNotificationRects(a, b) {
  const rect = { left: Math.max(a.left, b.left), top: Math.max(a.top, b.top), right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom) }
  return rect.right > rect.left && rect.bottom > rect.top ? rect : null
}

export function insetNotificationRect(rect, gap) {
  return { left: rect.left + gap, top: rect.top + gap, right: rect.right - gap, bottom: rect.bottom - gap }
}

// Keep all usable strips, rather than assuming the map or thumb pad is on a
// particular side. Discard contained duplicates to keep the search small.
export function freeNotificationRects(bounds, obstacles) {
  if (!bounds) return []
  return obstacles.reduce((regions, obstacle) => {
    const split = regions.flatMap((region) => {
      const cut = intersectNotificationRects(region, obstacle)
      if (!cut) return [region]
      return [
        { ...region, right: cut.left },
        { ...region, left: cut.right },
        { ...region, bottom: cut.top },
        { ...region, top: cut.bottom },
      ].filter((rect) => rect.right > rect.left && rect.bottom > rect.top)
    })
    return split.filter((rect, index) => !split.some((other, otherIndex) =>
      otherIndex !== index && other.left <= rect.left && other.right >= rect.right &&
      other.top <= rect.top && other.bottom >= rect.bottom &&
      (otherIndex < index || other.left < rect.left || other.right > rect.right || other.top < rect.top || other.bottom > rect.bottom)))
  }, [bounds])
}
