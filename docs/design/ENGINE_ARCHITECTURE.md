# Engine architecture, dependencies and lifecycles

[Technical design](TECHNICAL_DESIGN_DOCUMENT.md) · [Baseline](PROJECT_BASELINE.md). Arrows show responsibility and data flow, not proposed new frameworks.

## Component graph

    HTML/CSS shell → game host → title/menu/loading presentation
                        ├→ DOM input + preferences → player navigation + eye camera
                        ├→ session state → survival/stock/workshop/medical/actors
                        │                 ↔ validated IndexedDB adapter (explicit writes)
                        ├→ world stream → chunks, terrain, sites, doors, interior ownership
                        │           └→ native registry → template leases → Three.js views
                        ├→ atmosphere/weather/water/plant/wildlife views
                        └→ renderer startup → native framebuffer → render frame + diagnostics

[Core](../../game/src/core) owns plain data and stream primitives; [native world](../../game/src/world/native-world.mjs) coordinates assembled view; [player](../../game/src/player) consumes read-only collision/support and interaction descriptors. [Infected](../../game/src/gameplay/infected-state.mjs) and wildlife models keep authoritative actor state in world; distance scheduling/rendered clones are not second actors. Canvas texture rendering and HUD are separate from native scene. Audio ownership is unimplemented; future audio would subscribe to gameplay/presentation events and never drive simulation outcome.

## Startup and recovery sequences

    shell → read-only availability → New Game / guarded Continue
      → probe WebGL2 capabilities → allocate and validate actual depth framebuffer
      → prepare registry, world and accepted initial position
      → render first scene with geometry → enable input and gameplay → ongoing frame loop

    context loss/invalid live framebuffer → freeze input and fixed-step accumulator
      → recovery UI with explicit bounded retry
      → rebuild renderer-owned resources and re-validate real native frame
      → resume preserved authoritative state OR remain safely paused with actionable error

The same monotonic generation guards async work; a stale callback cannot activate another session. Gameplay is not shown until loading resolves and a real native frame exists. Close/detach cancels/invalidates ownership first, then releases resources, listeners, request loops and cache leases.

## Frame and update sequence

    Browser frame timestamp
      → guard active native session and status input
      → bounded 1/60 s fixed steps (movement + simulation + authoritative interaction)
      → update stream request / collect current ready views
      → camera and render-only interpolation/detail/culling → draw
      → sampled draw/triangle/resource/timing counters and UI

The host source is the composition root. Collision resolves in authored world coordinates and keeps dynamic doors/obstacles current; static cells/sector indices reduce candidates without changing exact tests. [Render budget](../../game/src/host/render-budget.mjs) and [frame policy](../../game/src/host/frame-policy.mjs) control presentation, not game state.

## Incremental work only

- Host is a broad orchestration surface. First map owner and add trace spans; extract only a reproduced defect seam with a test, not an engine migration.
- Check scene equality using approved assets, camera/readiness and repeated before/after frames. Use instancing for repeated geometry by spatial cell with measured culling tradeoffs; preserve material semantics and near LOD. Prewarm known shaders only if trace and memory justify it.
- Bound queues for inactive chunks, geometry/material ownership, texture decode/upload and workers. Use measured scratch reuse/pools in hot paths only; keep per-instance interactivity and visibility semantics.
- Keep debug diagnostics local, opt-in and bounded; public app should neither expose private state nor rely on QA hooks. Future telemetry requires informed scope and minimization.
