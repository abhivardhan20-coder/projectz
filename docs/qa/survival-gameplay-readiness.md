# Survival gameplay readiness — 2026-12-11

Baseline: main 0279329b596f41f0eed0dc16809c54e32d12452e.
This pass changes host gameplay and validation only. The canonical 100x100
Hillview layout, native donor models, physics step, resource counts, recipes,
survival rate constants, fixture identities and ordinary version-1 saves
are unchanged.

## Verified defects and corrections

| ID / priority | Reproduction / root cause | Correction |
|---|---|---|
| SUR-01 P0 | Seed an existing save with health 0; Continue, press I. The death overlay became Inventory; the CSS also overrode the hidden Return-to-game button. | Central dead-player panel guard, key guard, immediate death overlay, no dead save, semantic hidden button CSS. Explicit restart remains available. |
| SUR-02 P1 | Dead state API accepted transfer and craft. | Reject both before mutation; preserve the last living save. Existing consume already rejects dead state. |
| SUR-03 P1 | A saved position at [154,999,125] passed schema and collision-only startup. | Verify actual terrain/floor/water support in addition to collision; allow legitimate crouched or swimming saves. Unsupported positions fail explicitly without overwriting the original save or arbitrarily teleporting. |
| SUR-04 P1 | Releasing C under a low ceiling grew the capsule and eye height without testing standing clearance. | Retain crouched stance until standing fits, including pause/reload and camera height. |
| SUR-05 P1 | East-region startup initiated water import without waiting for it, so initial locomotion could be dry at a swimming save. | Await required water initialization before publishing playable state; reset locomotion from restored sample. |
| SUR-06 P1 | Array-valued actor ledger accepted by save validation; ensureInfected silently replaced invalid existing records with fresh living actors. | Require plain record ledgers; validate known infected identities against existing version-1 requirements and reject corrupted existing entries. |
| SUR-07 P2 | R returned even when no loot existed; first key-down never reached the rest input state. | R retains search precedence but enters the existing hold-to-rest path away from loot. Document in controls. |
| SUR-08 P2 | Inventory action failures silently refreshed; egg containers showed invalid Store actions; P power prompt depended on door selection; bleeding missing from HUD. | Visible action rejection, no egg Store buttons, independent power hint, bleeding readout. |

Source files: game/src/host/game.mjs, game/src/host/style.css,
game/src/player/navigation.mjs, game/src/player/water-locomotion.mjs,
game/src/gameplay/survival-state.mjs, game/src/gameplay/infected-state.mjs,
index.html. New tests: tests/gameplay-lifecycle.test.mjs and
tools/qa/gameplay-lifecycle-browser.cjs.

## Test evidence

- Baseline actual Canvas 2D browser: I changed the dead overlay to Inventory.
- Baseline Node: dead transfer=true, dead craft=true, collision-only
  occupancy=true at 999m, array actor ledger accepted.
- Six new regression tests pass. Includes actual streamed A01 support,
  unprepared cell movement, crouch clearance, corrupt infected save
  rejection, item accounting, death and real estuary water mode.
- Full npm test: 384 tests, 384 passed, zero failed/cancelled/skipped/todo;
  246858.60 ms. Asset validation (29 packages, 53 entries, 87 native IDs)
  and public build (87 cleared converted assets, 210 native payloads) pass.
- Browser: Chromium 141.0.7390.37, 800x560, Canvas 2D compatibility, Low,
  clear weather, infected/dressing off; environment enabled for swim only.
  Disposable separate IndexedDB contexts. The actual game controls performed
  all transactions, rest, restart, movement and saving. Seeded positions
  and initial scenario stats are not a claim of a continuous walk-through.
  Five cases passed; zero failed requests and zero unexpected console/page
  errors. The unsupported-save case intentionally reports its startup
  rejection. Runner fonts were installed after initial zero-height text
  measurements; actual visibility assertions retained.

| Case | Verified result |
|---|---|
| Death/restart | I/M/Escape/E/B/Q leave death screen locked; Return-to-game hidden; New game restarts at 100 health with original water/beans/bandage. |
| Unsupported save | Startup rejected [154,999,125]; IndexedDB original unchanged. |
| Rest / rejected crafting | Fatigue 50.0045 -> 49.9027; stamina 21.8 -> 29.1167; failed craft visibly reported; inventory unchanged. |
| D01 shelf loop | Take soda and two pickles, consume soda, apply bandage, craft a bandage from seeded cloth, save/reload. Shelf remains empty, pickles=2, soda/cloth absent, bandage=1; health 87.96, bleeding 10, thirst 33.9975. |
| I swimming | Initial mode swim, actual W movement to [289.7894,-1.039814,150.025783], water snapshot saved, reload mode swim. |

Reproduce:
    npm run validate:assets
    npm test
    npm run build:public
    node tools/qa/gameplay-lifecycle-browser.cjs

The browser script requires Playwright Chromium, system dependencies and
a usable system font. Optional PZ_GAMEPLAY_RENDERER=webgl2, PZ_GAMEPLAY_CASES
(comma separated death,unsupported,rest,market,swim), PZ_GAMEPLAY_TIMEOUT,
PZ_CHROMIUM_PATH, PZ_DIST, PZ_GAMEPLAY_REPORT.

## Scope and open gates

Source inspection covered survival, workshop, medical, wearable and portable
ownership; navigation/loot targeting; infected, hens and estuary actors;
world streaming, save store, water, weather, vegetation and utility/market
power projections. The existing tests exercise most native subsystem
contracts; their success is not a new whole-game district certification.

Residential interaction probe: sampled the six authored furnished houses
using the existing explicit approach distances and collision-aware combat
sight function. Some sight lines crossed the selected furniture's own
body; excluding only that furnishing yielded no unrelated blockers in the
sample. Do not indiscriminately require that sight line or make accessible
furniture unusable. This is not an exhaustive proof for every fixture.

Open: full A-I uninterrupted playable route and every interaction acceptance,
representative WebGL browser coverage, full portable lighting/wearable,
utility power, medical, chicken/crocodile and infected cross-system live
sessions, prolonged browser soak with repeated streaming and save/reload.
Current distant actor suspension and lazy model construction are retained;
render failure/actor activation independence and water lazy-load failure
recovery still need a separate design and test pass. No new wildlife
mechanics, utility networks, map changes, or release certification claimed.
The prior Oak QA-only public exclusion and hardware performance gate remain.
