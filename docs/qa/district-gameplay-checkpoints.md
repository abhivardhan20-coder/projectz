# District gameplay checkpoints — 2026-12-11

Tested runtime: `3fccbe78294a05b3573a2e175d312a5bd708a0b5` on main.
Public build; Chromium 141.0.7390.37; 800x560; low quality.

## A–I movement and save/reload

The new `tools/qa/district-gameplay.cjs` uses the existing authored
district-tour scenario positions and the real IndexedDB save store.
Each isolated browser context loads its checkpoint, moves using an actual
keyboard control, opens inventory, closes it, saves through the pause
panel, reloads the page and continues the saved game. Every result must
retain a supported position within 0.1 m of the saved coordinates and
report no browser errors or failed HTTP responses.

Compatibility 2D mode; dressing and infected disabled; environment
disabled except in I. These are short local checkpoints, not a single
continuous route, comprehensive fixture interaction tests or 3D visual QA.

| District | Scenario | Movement (m) | Save/reload | Result |
|---|---|---:|---|---|
| A | residential-kitchen | 0.260 | Exact observed position | Pass |
| B | apartment-b01-floor-1 | 0.130 | Exact observed position | Pass |
| C | clinic | 0.130 | Exact observed position | Pass |
| D | supermarket | 0.130 | Exact observed position | Pass |
| E | workshop-night | 0.130 | Exact observed position | Pass |
| F | utility-compound | 0.127 | Exact observed position | Pass |
| G | farm | 0.130 | Exact observed position | Pass |
| H | woodland | 0.149 | Exact observed position | Pass |
| I | estuary-wildlife | 0.341 | Exact observed position | Pass |

9/9 passed. All used W. Zero reported browser errors and failed HTTP
responses. Movement distances are measured, not target walking distances.

## Additional native WebGL2 checks

The existing lifecycle harness passed three selected cases with WebGL2
and SwiftShader software rendering at low quality, dressing/infected off.
No browser errors or failed HTTP responses.
- Death lock and new-game restart: 100 health, standard initial inventory.
- D01 collection, drinking, bandaging, crafting and shelf depletion after
  save/reload: health 87.88, bleeding 10, thirst 33.9925, two pickles and
  one crafted bandage retained.
- I swimming: mode swim at startup and reload; real W movement to
  [289.8128, -1.0414201, 150.0349917].

This does not certify hardware performance, a long unbroken A–I route,
full wildlife/infected combat interaction, all powered fixtures, or all
inventory ownership paths in the browser. See
[survival-gameplay-readiness.md](survival-gameplay-readiness.md) for open gates.

## Reproduce

Install Playwright Chromium, system dependencies and system fonts, then:

```sh
npm run build:public
node tools/qa/district-gameplay.cjs
PZ_GAMEPLAY_RENDERER=webgl2 PZ_GAMEPLAY_CASES=death,market,swim node tools/qa/gameplay-lifecycle-browser.cjs
```

Optional `PZ_CHROMIUM_PATH`, `PZ_DIST` and `PZ_DISTRICT_REPORT` override
the executable, public build directory and district report path.
