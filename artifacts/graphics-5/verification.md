# Beginner House 2.5D graphics verification

Checkpoint `76b79bfb033a722e97c1bc908d044974a25eee2f` was the clean HEAD. The verified full-history backup is `artifacts/pre-graphics-5.bundle.local`. Changes remain in the working tree. No deployment was made.

## Scope

The original Guest artwork, motion, direction adapter, external movement pad, HUD, house geometry, engine, timers, AI, trap rules, audio and persistence are unchanged. The existing Beginner-only ManorView gate still selects the renderer. Phase 6 was excluded.

1. Guest checks cover all 16 movement and initial facing combinations, direction reversal, animated pose selection, damage and end states.
2. The Guardian draws at the existing entrance during the present phase. Embers fade after retreat. New owner activations animate only when present. Beginner House has no configured Guardian Perks, so the recording uses an injected test activation.
3. The renderer reads existing triggered states and equipment detection. A hidden source has no marker, light or particles before discovery or activation. Gas area feedback follows the active duration or equipment detection. The scene uses cached sconces, floating motes and directional contact shadows.
4. Pinch or pan on the canvas to enter manual mode. Minus and plus zoom, the house shows the whole map, and the target button restores follow. Dragging or zooming does not dispatch movement.
5. Static surfaces, lights and armor use reusable Canvas buffers. The animation loop culls out-of-view effects, reduces particles and targets approximately 30 updates per second under sustained slow cadence, and suspends rendering on document hide. Tests cover scheduling recovery, listener and observer cleanup and state equality during animation.

## Browser checks

Headless desktop Chrome used a temporary profile, touch emulation and device scale factor 1. The local visit fixture used the Beginner compound and a Guest at (3, 2). Tested at 390×844, 320×568, 375×667, 844×390, 568×320, 667×375 and 1366×768. No blocked button centers, main screen overflow or intersections of the measured gameplay regions were detected. Both pad positions and both inspectors were exercised at 390×844 and 844×390. Pinch, pan, overview and recenter kept the step counter at zero. North, south, east and west then produced step counts 1, 2, 3 and 4. Switching back to 2D restored its four relative controls and removed the prototype pad and canvas.

[Portrait](gfx-390x844.png) · [Landscape](gfx-844x390.png) · [Left pad](gfx-left844.png) · [Small portrait](gfx-320x568.png) · [Small landscape](gfx-568x320.png) · [Overview](overview390.png) · [Pinch](zoom390.png)

## Renderer comparison

The benchmark loaded both renderer revisions from the local Vite server in the same headless Chrome session. It used a stationary Guest at (9, 9), Guardian present, default 3× zoom, the same Beginner House, 1.2 seconds of warm-up and a requested four-second window per sample. Measurements time JavaScript draw callbacks with performance.now, excluding asynchronous GPU work. FPS is based on the interval between the first and last observed drawn frames. These are single samples, not device guarantees.

| Canvas | Version | Frames sampled | Active FPS | Mean draw ms | p95 draw ms |
|---|---|---:|---:|---:|---:|
| 535×267 | [Before](manor-before844.png) | 96 | 58.17 | 3.18 | 5.30 |
| 535×267 | [After](manor-after844.png) | 241 | 59.76 | 2.27 | 4.60 |
| 370×398 | [Before](manor-before390.png) | 240 | 60.01 | 2.64 | 4.00 |
| 370×398 | [After](manor-after390.png) | 240 | 60.01 | 1.88 | 3.40 |

The landscape baseline captured only about 1.63 seconds of active frames. Its FPS and timings are less reliable than the matched portrait samples. The comparison measures the renderer directly, independently of React HUD updates. Physical iPhone frame pacing, thermal behavior, battery use, Safari gestures and safe areas remain unmeasured.

## Visual fixtures and asset provenance

[Recording](graphics-effects.webm) · [Owner activation](graphics-perk.png) · [Electric](graphics-electric.png) · [Floor](graphics-floor.png) · [Door](graphics-door.png) · [Gas](graphics-gas.png)

The recording uses renderer fixtures to show entry, perk activation, retreat and each triggered trap in sequence. It is not an ordinary gameplay route. Actual engine replays separately exercise health, damage and trap outcomes.

Original project-specific Canvas paths and procedural effects were added. The Guardian cloak and door detail reuse the existing project-supplied graphics upgrade.png. No external asset packs, fonts, libraries or licenses were added. Commercial rights to the supplied painting were not independently verified.

## Automated test comparison

The baseline passed 154 of 158 tests. The upgraded suite passed 162 of 166. The same four failures concern free room placement, trap placement on bypass routes or entrances, Builder viewport sizing and wall-disconnected rooms. No fixes to those unrelated systems were attempted.
