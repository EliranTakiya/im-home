import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { freeNotificationRects, insetNotificationRect, intersectNotificationRects } from './visitNotificationLayout.js'

const rect = (left, top, right, bottom) => ({ left, top, right, bottom })

test('a safe notification region never intersects the board, rail controls, or another notification', () => {
  const stage = rect(15, 110, 829, 385)
  const map = rect(154, 110, 689, 385)
  const actions = rect(693, 110, 829, 240)
  const pad = rect(693, 269, 829, 385)
  const guardian = rect(15, 110, 151, 162)
  const blocked = [map, actions, pad, guardian].map((r) => insetNotificationRect(r, -4))
  const available = freeNotificationRects(insetNotificationRect(stage, 4), blocked)
  assert.ok(available.some((r) => r.right - r.left >= 110 && r.bottom - r.top >= 60))
  for (const region of available) {
    assert.deepEqual(intersectNotificationRects(region, stage), region)
    for (const obstacle of blocked) assert.equal(intersectNotificationRects(region, obstacle), null)
  }

  const warning = rect(19, 312, 147, 381)
  const nextRegions = freeNotificationRects(insetNotificationRect(stage, 4), [...blocked, insetNotificationRect(warning, -4)])
  assert.ok(nextRegions.some((r) => r.right - r.left >= 110 && r.bottom - r.top >= 40))
  for (const region of nextRegions) assert.equal(intersectNotificationRects(region, warning), null)
})

test('a safe area can be clipped to the visible viewport and handles fully occupied regions', () => {
  const viewport = rect(40, 0, 804, 365)
  assert.deepEqual(intersectNotificationRects(rect(0, 100, 844, 390), viewport), rect(40, 100, 804, 365))
  assert.equal(intersectNotificationRects(viewport, rect(0, 366, 844, 390)), null)
  assert.deepEqual(freeNotificationRects(viewport, [viewport]), [])
  assert.deepEqual(freeNotificationRects(null, []), [])
})

test('the visit notification overlay is separate from rails, input-transparent and fades only opacity', async () => {
  const visit = await readFile(new URL('./VisitGame.jsx', import.meta.url), 'utf8')
  const css = await readFile(new URL('./VisitNotifications.css', import.meta.url), 'utf8')
  const notices = await readFile(new URL('./VisitNotifications.jsx', import.meta.url), 'utf8')
  const manor = await readFile(new URL('./ManorView.css', import.meta.url), 'utf8')
  const shell = await readFile(new URL('./VisitGameShell.css', import.meta.url), 'utf8')

  assert.match(visit, /<\/WorkspaceFrame>\s*<VisitNotifications warning=\{nearbyTrapWarning\} notice=\{perkNotice\}/)
  assert.doesNotMatch(visit, /className="visit-perk-warning"/)
  assert.doesNotMatch(shell + manor, /\.visit-action-rail[^{}]*\.visit-perk-(?:warning|message-layer)/)
  assert.match(css, /\.visit-notification-overlay\s*\{[^}]*position: fixed;[^}]*overflow: clip;[^}]*pointer-events: none;/)
  assert.match(css, /\.visit-notification-card\s*\{[^}]*position: absolute;[^}]*transition: opacity 160ms ease, visibility 160ms;/)
  assert.match(css, /prefers-reduced-motion: reduce/)
  assert.match(notices, /data-visible=\{Boolean\(warning\)\} role="status" aria-hidden=\{!warning\}/)
  assert.match(notices, /disabled=\{!notice\} tabIndex=\{notice \? 0 : -1\}/)
  assert.match(visit, /trapWarningActive && hasNearbyTrapWarning\(activeCompound, visit, 2\)/)
  assert.match(visit, /isActive && visit\.pendingAction && <TrapDecisionDialog/)
})
