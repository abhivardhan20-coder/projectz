# Hillview presentation pass — 2026-12-11

Runtime baseline: 7f0242401f9b994e22ce93f1242a5a6b6454a77d.
Runtime candidate: abb6636480a794d5a473cf7048ad827364fbd43a.
No map, asset source, collision, simulation, interaction ID or save schema changes.

## Changes

- index.html and host/style.css: restrained field-interface design, session and
  loading hierarchy, responsive menu, readable vitals, scrollable modal content
  with a fixed return action, focus contrast, small-screen reflow, grouped rows.
- host/presentation-ui.mjs: labelled native controls, modal focus containment and
  restoration, retained scroll/focus on same-panel refresh, changed-value vitals.
- host/presentation-settings.mjs: version-one browser-local preferences independent
  of IndexedDB; validated graphics quality, sensitivity, reduced motion and four
  movement bindings; safe fallback on unavailable or malformed storage.
- host/game.mjs: connected actual mouse sensitivity/movement bindings, preserved
  fixed interaction keys and pause inventory/map shortcuts, loading stage indicator,
  carrying-capacity and crafting sections, map heading and legend, save feedback
  and focus restoration, mouse-capture failure guidance, death/restart explanation.
- host/smooth-presentation.mjs: reduced-motion preference removes vertical camera
  damping without writing player state.
- host/world-lighting.mjs: existing night hemisphere light gains a bounded .32
  ambient lift at night, fading to zero by daylight .167; less saturated night sky
  tint. Noon ambient 1.32, direct light intensity and shadow policy unchanged.
  No added lights, post-process passes, shaders, textures or geometry.

## Actual visual evidence

[Interface](presentation/interface.webp) · [A–C](presentation/districts-abc.webp) ·
[D–F](presentation/districts-def.webp) · [G–I](presentation/districts-ghi.webp).
These contact sheets contain actual runtime captures, resized and compressed, not
generated concept art. Original capture SHA-256 values, authored camera positions,
yaw, time, renderer counters and frame budget samples are in
[capture-report.json](presentation/capture-report.json).

Chromium 141.0.7390.37, 960x540 CSS viewport, DPR 1, low graphics, clear weather,
SwiftShader WebGL2, infected disabled. Same authored positions, yaw and starting
world time in each pair; no teleport during the capture. A/C/D/F/G/H are full
viewport captures including HUD from the initial UI candidate; later source
changes affected save feedback, keyboard shortcuts and night lighting, not those
daytime views. B/E/I are matched direct eye-camera JPG captures (624x351 buffer)
from the final presentation candidate, without HUD, using existing QA capture
hook after ordinary pause. This avoids compositor timeouts in B and I during
the initial candidate pass. Camera coordinates matched exactly for all nine.
The menu and inventory examples were captured in the initial UI candidate.

| District | Sampled scene | Observation / disposition |
|---|---|---|
| A | Residential kitchen | Counter and cabinets visible; preserve approved furniture placement. |
| B | Apartment upper floor | Corridor and doors legible; repeat doors are intentional architecture. |
| C | Clinic | Corridor/medical furniture visible; preserve treatment equipment and clearances. |
| D | Supermarket | Shelves and stock readable; already expensive under SwiftShader, add no props. |
| E | Workshop at 01:00 | Verified near-black scene; improve bounded ambient light. |
| F | Utility compound | Gate and fence readable; preserve boundary and access. |
| G | Farm | Ground and cultivated area readable; no unverified geometry or texture replacement. |
| H | Woodland | Low-detail vegetation sparse in sampled view; retain authored density and LOD. |
| I | Estuary | Shore/water silhouette readable; preserve native environment and wildlife. |

E central 60% image grayscale mean 2.747 to 12.105; median 2 to 9 (8-bit
JPEG RGB-to-L conversion, not calibrated photometry). Same camera, no player
lamp active. This is a readability adjustment, not bright daytime lighting.
The paired B captures submitted 655 calls/645904 triangles each; I submitted
29/68830 each; D viewport samples 420/540388 each. Other counts vary with
asynchronous site/asset readiness. No frame-rate improvement or representative
hardware budget certification inferred from noisy software samples.
The changed runtime files total 62131 -> 84740 bytes; independently gzipped
20271 -> 27699 bytes (+7428). No additional external network art/font resources.

## Validation

- Final exact source: 401/401 Node tests, zero failed/skipped, 232164.12 ms.
  Four new preference/camera tests and one bounded-night-light test.
- Asset catalogue: 29 packages, 53 entries, 87 native IDs.
- Canonical world verification: 10 artifacts, 14 sites, 20 deck/site plans,
  20 scale specimens, 87 public registry envelopes.
- Public build: 87 cleared converted assets, 210 native payloads.
- presentation-ui-browser.cjs passed at 360x640, 800x560, 1280x720 in Canvas2D.
  No horizontal overflow, focus containment/restore, reduced-motion default,
  preference reload/reset, reserved-key protection, actual remapped movement
  (old W no movement, new Z moves), keyboard Pause, map/inventory shortcuts,
  no-save Continue feedback, save and return to menu. Zero unexpected browser
  errors or failed requests.
- Existing gameplay-lifecycle browser cases: death/restart, malformed-position
  rejection preserving saved data, rest/craft rejection, market collection/
  treatment/craft/depletion persistence, swimming/reload all passed. Market
  first timed out while running concurrent software-rendering tests; isolated
  retry passed. Malformed position intentionally logs its error.
- Nine matched before/after district capture pairs: no unexpected errors or
  failed requests in successful paired captures. Original B/I compositor
  timeouts are retained as limitations rather than treated as passes.

## Reproduce

Install Playwright Chromium, system dependencies and system fonts, then:

    npm run build:public
    node tools/qa/presentation-ui-browser.cjs
    node tools/qa/gameplay-lifecycle-browser.cjs
    node tools/qa/presentation-tour.cjs

Use PZ_DIST pointing at a public build of the baseline commit and
PZ_PRESENTATION_OUT pointing to a separate output directory to compare the
same authored eye-camera checkpoints. PZ_PRESENTATION_CASES=B,E,I selects
districts. Optional PZ_CHROMIUM_PATH sets the browser executable.
The current tour writes native camera JPGs, plus menu and inventory PNGs for A.

## Open scope

The samples do not establish exhaustive inspection of every mesh, seam,
surface, vegetation placement, room, stair, shadow or animation. Existing
character/hen/crocodile implementation and gameplay remain unchanged;
full in-browser foot grounding, animation transition and LOD visual acceptance
remain open. No unsupported character features, touch gameplay or audio added
(the inspected game host has no audio system). Movement bindings are configurable;
fixed interaction keys remain intentional. Browser UI checks cover representative
flows, not every specialist equipment button. Physical-GPU and long-soak
performance certification remain open. Development warnings and 2D compatibility
mode remain. No production deployment.
