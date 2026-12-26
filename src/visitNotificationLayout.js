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

// 2D has no camera toolbar. Its lower right corner is outside the walkable rooms.
export function portraitDock(map,toolbar,overlay) {
  const area=intersectNotificationRects(map,overlay)
  if(!area) return null
  const left=toolbar?toolbar.right+5:area.right-(area.right-area.left)*.40
  return {left:left-overlay.left,bottom:area.bottom-overlay.top-4,width:area.right-left-4}
}

// Long notices advance one readable phrase at a time on narrow portrait maps.
export function noticePages(text,limit=30){
  const pages=[]
  let rest=text
  while(rest.length>limit){
    const target=Math.ceil(rest.length/Math.ceil(rest.length/limit))
    const space=rest.lastIndexOf(' ',target)
    const next=rest.indexOf(' ',target)
    const cut=space>=target/2?space:next>0 && next<=limit?next:limit
    pages.push(rest.slice(0,cut))
    rest=rest.slice(cut).trimStart()
  }
  return [...pages,rest]
}
