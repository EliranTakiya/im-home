import { useLayoutEffect, useRef, useState } from 'react'
import { MessageLayer } from './GameShell.jsx'
import { noticePages, portraitDock, freeNotificationRects, insetNotificationRect, intersectNotificationRects } from './visitNotificationLayout.js'
import './VisitNotifications.css'

const gap = 4
const protectedSelectors = [
  '.visit-map-wrap', '.manor', '.visit-secondary-status', '.visit-equipment-toggle',
  '.visit-hud-actions', '.manor-pad', '.guardian-status-panel', '.visit-floating-controls',
  '.visit-action-rail .visit-legend', '.visit-live-journal',
]
const rectOf = (element) => element?.getBoundingClientRect()
const width = (rect) => rect.right - rect.left
const height = (rect) => rect.bottom - rect.top

function placeCard(card, regions, overlayRect, compact = false, ratio = 1, edge = 'center') {
  card.dataset.compact = String(compact)
  // Prefer a wide, readable card; a short landscape rail may need wrapping.
  const options = regions.filter((region) => width(region) >= 84 && height(region) >= 18)
    .sort((a, b) => Math.min(width(b), 300) - Math.min(width(a), 300) || b.bottom - a.bottom)
  for (const region of options) {
    const cardWidth = Math.min(width(region), 300, Math.max(84, width(region) * ratio))
    card.dataset.narrow = String(cardWidth < 220)
    card.style.width = `${cardWidth}px`
    const cardHeight = card.getBoundingClientRect().height
    if (cardHeight > height(region) + 0.1) continue
    const left = edge === 'left' ? region.left : edge === 'right' ? region.right - cardWidth : region.left + (width(region) - cardWidth) / 2
    const top = region.bottom - cardHeight
    card.style.left = `${left - overlayRect.left}px`
    card.style.top = `${top - overlayRect.top}px`
    card.dataset.placed = 'true'
    return { left, top, right: left + cardWidth, bottom: top + cardHeight }
  }
  return null
}

function NoticeText({text,visible}){
  const element=useRef(null)
  const [page,setPage]=useState(0)
  const pages=noticePages(text)
  useLayoutEffect(()=>{
    const layer=element.current.closest('.visit-notification-overlay')
    const card=element.current.closest('.visit-notification-card')
    if(!visible || pages.length<2) return
    const timer=setInterval(()=>{
      if(card.dataset.visible==='true' && layer.dataset.docked==='true') setPage(p=>(p+1)%pages.length)
    },1550)
    return ()=>clearInterval(timer)
  },[pages.length,visible])
  return <span ref={element}><span className="notice-whole">{text}</span><span className="notice-page">{pages[page]}</span></span>
}

function positionNotifications(layer) {
  const activeCards = [...layer.querySelectorAll('[data-notification][data-visible="true"]')]
  if (!activeCards.length) return
  const shell = layer.closest('.visit-shell')
  const stage = shell?.querySelector('.visit-map-stage')
  if (!stage) return
  const overlayRect = rectOf(layer)
  const docked=shell.querySelector('.adv-launch') && window.matchMedia('(orientation:portrait) and (max-width:760px)').matches
  layer.dataset.docked=String(!!docked)
  if(docked){
    const map=stage.querySelector('.manor,.visit-map-wrap')
    const dock=map && portraitDock(rectOf(map),rectOf(map.querySelector(':scope > div[dir="ltr"]')),overlayRect)
    if(dock){
      let bottom=dock.bottom
      for(const card of [...activeCards].reverse()){
        card.dataset.compact='false'
        card.style.width=dock.width+'px'
        card.style.left=dock.left+'px'
        bottom-=rectOf(card).height
        card.style.top=bottom+'px'
        bottom-=3
        card.dataset.placed='true'
      }
      return
    }
  }
  const bounds = intersectNotificationRects(rectOf(stage), overlayRect)
  if (!bounds) return

  const elements = [...stage.querySelectorAll(protectedSelectors.join(','))]
  const rects = elements.map(rectOf).filter((rect) => width(rect) > 0 && height(rect) > 0)
  const obstacles = rects.map((rect) => insetNotificationRect(rect, -gap))
  const safeBounds = insetNotificationRect(bounds, gap)
  const journal = stage.querySelector('.visit-live-journal')
  const journalRect = journal && intersectNotificationRects(rectOf(journal), bounds)
  const legend = stage.querySelector('.visit-action-rail .visit-legend')
  // The bottom of the live journal is often unused; on the smallest phones
  // it is also our non-interactive fallback. Never put a card on the board,
  // movement pad, HUD, Guardian status, or gameplay buttons.
  const journalBody = journalRect && intersectNotificationRects(journalRect, {
    ...journalRect, top: Math.max(journalRect.top, rectOf(journal.querySelector('.visit-live-journal-heading'))?.bottom ?? journalRect.top),
  })
  const journalEntries = journal ? [...journal.querySelectorAll('li, p')].map(rectOf) : []
  const blankJournal = journalBody ? freeNotificationRects(insetNotificationRect(journalBody, gap), journalEntries.map((rect) => insetNotificationRect(rect, -gap))) : []

  // On very short screens, allow the non-interactive journal/legend surfaces
  // and adjacent empty space as a last resort, but keep all other items protected.
  const fallbackObstacles = elements.filter((element) => element !== journal && element !== legend)
    .map(rectOf).filter((rect) => width(rect) > 0 && height(rect) > 0)
    .map((rect) => insetNotificationRect(rect, -gap))
  const used = []
  for (const card of activeCards) {
    const occupied = [...obstacles, ...used]
    const free = freeNotificationRects(safeBounds, occupied)
    const journalFree = blankJournal.flatMap((region) => freeNotificationRects(region, used))
    const journalFallback = journalBody ? freeNotificationRects(insetNotificationRect(journalBody, 2), used) : []
    const fallback = freeNotificationRects(safeBounds, [...fallbackObstacles, ...used])
    const placed = placeCard(card, free, overlayRect) ||
      placeCard(card, journalFree, overlayRect) ||
      placeCard(card, free, overlayRect, true) ||
      placeCard(card, journalFree, overlayRect, true) ||
      placeCard(card, journalFallback, overlayRect, true) ||
      placeCard(card, fallback, overlayRect, true)
    if (placed) used.push(insetNotificationRect(placed, -gap))
    else card.dataset.placed = 'false'
  }

  // If two notifications arrive together on a very small screen, try alternate
  // positions/widths side by side before using the single-card fallback.
  if (activeCards.length === 2 && used.length < 2) {
    const [warning, notice] = activeCards
    const regions = freeNotificationRects(safeBounds, fallbackObstacles)
    const candidates = [...regions].sort((a, b) => width(b) - width(a) || b.bottom - a.bottom)
    for (const [first, second] of [[warning, notice], [notice, warning]]) {
      for (const region of candidates) {
        for (const ratio of [1, 0.58, 0.5, 0.42]) {
          for (const edge of ['left', 'right']) {
            const firstRect = placeCard(first, [region], overlayRect, true, ratio, edge)
            if (!firstRect) continue
            const remaining = freeNotificationRects(safeBounds, [...fallbackObstacles, insetNotificationRect(firstRect, -gap)])
            if (placeCard(second, remaining, overlayRect, true)) return
          }
        }
      }
    }
    // Keep the danger warning visible if a viewport is too small for two
    // complete cards at once; the separately dismissible notice remains active.
    if (!placeCard(warning, regions, overlayRect, true)) warning.dataset.placed = 'false'
    notice.dataset.placed = 'false'
  }
}

export default function VisitNotifications({ warning, notice, onDismiss, iso }) {
  const layerRef = useRef(null)
  // Retain the last message only for the opacity transition; the existing
  // notice state and its manual dismissal still determine when it is active.
  const [lastNotice, setLastNotice] = useState(notice)
  if (notice && notice !== lastNotice) setLastNotice(notice)

  // Position before paint on updates, and on scroll/resize/orientation changes.
  // No game state, camera coordinates or element layout are written.
  useLayoutEffect(() => {
    if (warning || notice) positionNotifications(layerRef.current)
  })
  useLayoutEffect(() => {
    const layer = layerRef.current
    const shell = layer.closest('.visit-shell')
    let frame = 0
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => positionNotifications(layer))
    }
    const observer = new ResizeObserver(schedule)
    observer.observe(layer)
    observer.observe(shell.querySelector('.visit-map-stage'))
    for (const element of shell.querySelectorAll(protectedSelectors.join(','))) observer.observe(element)
    for (const card of layer.querySelectorAll('[data-notification]')) observer.observe(card)
    window.addEventListener('resize', schedule)
    window.addEventListener('scroll', schedule, true)
    window.visualViewport?.addEventListener('resize', schedule)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('scroll', schedule, true)
      window.visualViewport?.removeEventListener('resize', schedule)
    }
  }, [iso])

  return <div className="visit-notification-overlay" ref={layerRef}>
    <div className="visit-perk-warning visit-notification-card" data-notification="warning" data-visible={Boolean(warning)} role="status" aria-hidden={!warning}>
      <b>סכנה בקרבת מקום</b><span>Trap Warning מזהה מלכודת בטווח, בלי לחשוף את מיקומה.</span>
    </div>
    <div className="visit-notification-card visit-notification-message" data-notification="notice" data-visible={Boolean(notice)} aria-hidden={!notice}>
      <MessageLayer messages={lastNotice ? [{ id: 'visit-perk-notice', text: <NoticeText key={lastNotice} visible={!!notice} text={lastNotice}/>, type: 'status' }] : []} className="visit-perk-message-layer">
        {lastNotice && <button type="button" className="visit-message-dismiss" onClick={onDismiss} disabled={!notice} tabIndex={notice ? 0 : -1} aria-label="סגירת הודעה">×</button>}
      </MessageLayer>
    </div>
  </div>
}
