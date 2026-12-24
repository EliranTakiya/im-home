import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const source = await readFile(new URL('./VisitGame.jsx', import.meta.url), 'utf8')
const styles = await readFile(new URL('./VisitGame.css', import.meta.url), 'utf8')
const shellStyles = await readFile(new URL('./VisitGameShell.css', import.meta.url), 'utf8')
const sharedShellStyles = await readFile(new URL('./GameShell.css', import.meta.url), 'utf8')
const builderSource = await readFile(new URL('./Builder.jsx', import.meta.url), 'utf8')
const builderStyles = await readFile(new URL('./Builder.css', import.meta.url), 'utf8')

test('floating direction controls sit next to the map and expose current facing', () => {
  assert.match(source, /<MapFirstLayout className="visit-map-stage" startRail=\{[\s\S]*?map=\{<VisitMap[\s\S]*?endRail=\{<div className="visit-control-rail">[\s\S]*?<DirectionPad[^>]+facing=\{guest\.facing/)
  assert.match(source, /מבט \{facingLabels\[facing\]/)
  assert.match(source, /facingRotationDegrees\(visit\.guest\.facing \?\? 'north'\)/)
  assert.match(source, /className="visit-compass-hint"/)
  assert.doesNotMatch(source, /visit-movement-tools/)
})

test('movement uses only explicit directional inputs and exposes no automatic path toward the hidden destination', () => {
  assert.match(source, /ArrowUp: 'forward'[\s\S]*?ArrowLeft: 'left'[\s\S]*?ArrowRight: 'right'/)
  assert.match(source, /onClick=\{\(\) => onMove\('backward'\)\}/)
  assert.match(source, /onClick=\{\(\) => moveGuest\('forward'\)\}/)
  assert.doesNotMatch(source, /הליכה אוטומטית|autoTimerRef|toggleAutoMovement/)
  assert.doesNotMatch(source, /advanceVisit\(activeCompound, current\)\)/)
  assert.doesNotMatch(source, /visit\.target(?:\W|$)|<span>צעדים נותרו<\/span>/)
  assert.match(source, /visit-hud-steps"><span>צעדים שבוצעו<\/span><b>\{guest\.stepsTaken\}<\/b>/)
})

test('control layout adapts for desktop, mobile, and short screens without covering the map', () => {
  assert.match(source, /import \{[^}]*MapFirstLayout[^}]*\} from '\.\/GameShell\.jsx'/)
  assert.match(sharedShellStyles, /\.ih-map-first-layout\{[^}]*grid-template-areas:"start map end"/)
  assert.match(sharedShellStyles, /\.ih-map-first-layout\{[^}]*direction:ltr/)
  assert.match(sharedShellStyles, /grid-template-areas:"map" "start" "end"/)
  assert.match(shellStyles, /\.visit-map-stage\.ih-map-first-layout\{flex:1;min-height:0/)
  assert.match(shellStyles, /\.visit-world-panel>\.visit-map-stage\.ih-map-first-layout\{flex:1 1 0;[^}]*grid-template-columns:minmax\(104px,\.72fr\) minmax\(0,3\.7fr\) minmax\(104px,\.72fr\);grid-template-rows:minmax\(0,1fr\)/)
  assert.match(shellStyles, /\.visit-map-stage\.ih-map-first-layout\.has-start-rail\.has-end-rail\{grid-template-columns/)
  assert.match(shellStyles, /\.visit-world-panel\{display:flex;flex-direction:column;min-width:0;min-height:0\}/)
  assert.match(shellStyles, /grid-template-areas:"map" "start" "end"/)
  assert.match(styles, /@media\(max-width:1000px\)[\s\S]*?\.visit-layout\{grid-template-columns:minmax\(0,1fr\)\}/)
  assert.doesNotMatch(styles, /\.visit-map-stage\{[^}]*grid-template-columns/)
  assert.doesNotMatch(shellStyles, /\.visit-map-stage>\.(?:visit-map-wrap|guardian-status-panel|visit-floating-controls)\{/)
  assert.match(styles, /@media\(max-width:420px\)/)
  assert.match(styles, /@media\(max-height:650px\) and \(min-width:761px\)/)
  assert.match(styles, /touch-action:manipulation/)
  assert.match(styles, /\.visit-map\{direction:ltr\}/)
  assert.match(styles, /rotate\(var\(--facing-rotation,0deg\)\)/)
  assert.doesNotMatch(styles, /\.visit-floating-controls\{[^}]*position:fixed/)
})

test('the trap decision uses a fixed, scroll-safe modal with its actions kept visible', () => {
  assert.match(source, /isActive && visit\.pendingAction && <TrapDecisionDialog/)
  assert.match(source, /role="dialog" aria-modal="true"/)
  assert.match(source, /השתמש בכלי/)
  assert.match(source, /המשך ללא כלי/)
  assert.match(source, /usesRemaining/)
  assert.match(source, /describeToolImpact\(tool\)/)
  assert.match(source, /decisionLockRef\.current === decisionKey/)
  assert.match(source, /if \(visitRef\.current\.pendingAction\) return/)
  assert.match(source, /document\.body\.style\.overflow = 'hidden'/)
  assert.match(styles, /\.trap-decision-backdrop\{position:fixed/)
  assert.match(styles, /max-height:calc\(100dvh - 24px - env\(safe-area-inset-top\)/)
  assert.match(styles, /\.trap-decision-actions\{[^}]*flex:0 0 auto/)
  assert.match(styles, /\.trap-decision-content\{min-height:0;overflow:auto/)
  assert.match(styles, /@media\(max-width:380px\)/)
  assert.match(styles, /@media\(max-height:520px\) and \(orientation:landscape\)/)
})

test('the game HUD keeps core status and turn controls beside the map', () => {
  assert.match(source, /className="visit-hud"/)
  assert.match(source, /visit-hud-step/)
  assert.doesNotMatch(source, /visit-hud-auto-button/)
  assert.match(source, /aria-expanded=\{equipmentOpen\}/)
  assert.match(source, /className="visit-hud-equipment-popover"/)
  assert.match(styles, /\.visit-hud\{display:grid/)
  assert.match(styles, /\.visit-hud-equipment-popover\{position:fixed/)
  assert.match(styles, /env\(safe-area-inset-bottom\)/)
})

test('visit inspectors float over a single-column workspace without overriding the map or tile artwork', () => {
  assert.match(source, /<WorkspaceFrame className="visit-workspace">/)
  assert.match(source, /<FloatingInspector title="תיק הציוד"/)
  assert.match(source, /<FloatingInspector title="נתוני ביקור ויכולות"/)
  assert.match(source, /<VisitNotifications warning=\{nearbyTrapWarning\} notice=\{perkNotice\}/)
  assert.match(shellStyles, /\.visit-layout\{grid-template-columns:minmax\(0,1fr\)/)
  assert.match(source, /startRail=\{<div className="visit-action-rail">/)
  assert.match(source, /endRail=\{<div className="visit-control-rail">/)
  assert.match(shellStyles, /\.visit-details-inspector,\.visit-equipment-inspector\{position:fixed/)
  assert.match(shellStyles, /@media\(orientation:landscape\) and \(max-height:650px\)/)
  assert.doesNotMatch(shellStyles, /\.visit-map\s*\{|\.visit-tile(?:\.[\w-]+)?\s*\{/)
})

test('the visit visual layer follows saved guest position and facing without changing movement state', () => {
  assert.match(source, /className="visit-guest-layer"/)
  assert.match(source, /const columns = compound\.map\.width/)
  assert.match(source, /const rows = compound\.map\.height/)
  assert.match(source, /left: `\$\{\(\(visit\.guest\.position\.x \+ 0\.5\) \/ columns\) \* 100\}%`/)
  assert.match(source, /top: `\$\{\(\(visit\.guest\.position\.y \+ 0\.5\) \/ rows\) \* 100\}%`/)
  assert.match(source, /facingRotationDegrees\(visit\.guest\.facing \?\? 'north'\)/)
  assert.match(source, /visit-guest-damage/)
  assert.match(source, /visit-guest-equipment/)
  assert.match(source, /visit-trap-triggered/)
})

test('Dark Neon Adventure effects are scoped, responsive, non-interactive, and respect reduced motion', () => {
  for (const color of ['#172435', '#19c7c2', '#78d957', '#ff7048', '#a78bfa', '#f5c451']) assert.ok(styles.includes(color))
  assert.match(styles, /\.visit-guest-layer\{[^}]*pointer-events:none/)
  assert.match(styles, /\.visit-guest\{[^}]*transition:left \.22s[^}]*top \.22s/)
  assert.match(styles, /@keyframes guest-breathe/)
  assert.match(styles, /@keyframes trap-activated/)
  assert.match(styles, /@keyframes gas-drift/)
  assert.match(styles, /@keyframes hud-damage/)
  assert.match(styles, /@keyframes dialog-enter/)
  assert.match(styles, /@media\(prefers-reduced-motion:reduce\)[\s\S]*?\.visit-guest\{transition:none\}/)
  assert.match(styles, /@media\(max-width:760px\)/)
  assert.match(styles, /@media\(max-width:380px\)/)
  assert.match(shellStyles, /@media\(orientation:portrait\) and \(max-width:760px\)/)
})

test('builder and visit use the same row-major coordinates and left-to-right map orientation', () => {
  assert.match(builderSource, /const x = index % columns\s+const y = Math\.floor\(index \/ columns\)/)
  assert.match(source, /const x = index % columns\s+const y = Math\.floor\(index \/ columns\)/)
  assert.match(builderStyles, /\.compound-grid,\.map-coordinates-top\{direction:ltr\}/)
  assert.match(styles, /\.visit-map\{direction:ltr\}/)

  const asymmetricCompound = {
    entrance: { x: 0, y: 7 },
    exit: { x: 10, y: 1 },
    traps: [{ x: 2, y: 5 }, { x: 9, y: 3 }],
  }
  const indexOf = ({ x, y }) => y * 12 + x
  assert.deepEqual(
    [asymmetricCompound.entrance, asymmetricCompound.exit, ...asymmetricCompound.traps].map(indexOf),
    [84, 22, 62, 45],
  )
  assert.doesNotMatch(styles, /\.visit-map(?:-wrap)?\{[^}]*transform:/)
})

test('the Builder requires an owner-selected reachable destination before saving a house', () => {
  assert.match(builderSource, /const validVisitDestination = Boolean\(mapTemplate\.destination && Number\.isFinite\(minimumVisitSteps\(compound, mapTemplate\.destination\)\.steps\)\)/)
  assert.match(builderSource, /if \(!validVisitDestination\) \{ setNotice\('בחרו ושמרו יעד ביקור נגיש לפני שמירת המתחם\.'/)
  assert.match(builderSource, /saveDisabled=\{!routeAnalysis\.reachable \|\| !validVisitDestination\}/)
})

test('visit map restores the original tactile wall and corridor textures while retaining distinct tile surfaces', () => {
  assert.match(styles, /\.visit-tile\.tile-wall\{background-image:repeating-linear-gradient\(135deg/)
  assert.match(styles, /\.visit-tile\.tile-passage\{background-image:repeating-linear-gradient\(135deg/)
  assert.match(styles, /\.visit-tile\.tile-room\{background-image:repeating-linear-gradient/)
  assert.match(styles, /\.visit-tile\.tile-entrance\{background-image:repeating-linear-gradient/)
  assert.match(styles, /#494235/)
})
