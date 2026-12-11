# Engine dependencies and startup

[Baseline](CORE_ENGINE_BASELINE.md) · [Ownership](MODULE_RESPONSIBILITY_MATRIX.md)

    index.html → title intro (presentation only)
              → game host → renderer startup/budget → native WebGL2 canvas
                          → persistence → survival coordinator → actor validators
                          → native world → world stream → ChunkStream → terrain/site factories
                          → navigation → occupancy, route readiness, interaction
                          → UI, diagnostics and environmental presentation
    infected behavior / estuary behavior → pure player-vitals operation
    survival coordinator → pure player-vitals operation (damage API remains re-exported)

The two pre-change relative import cycles were survival ↔ infected and survival ↔ estuary. Their reverse edges existed only to call damage. Shared vitals operation removes those reverse edges without changing APIs, actor IDs or save format. This is an import-order hazard removal, not a claim that an intermittent startup error was observed.

## Execution sequence

1. Shell and title module show accessible controls; host creates menu, settings and guarded save availability. No WebGL session or simulation in the title handler.
2. New or Continue captures the accepted generation and input gating. Continue validates state via the save adapter; confirmation cannot silently reread a new snapshot into an old user's choice.
3. Initialize WebGL2 profile and verified Full HD framebuffer. Load public native registry/templates, assemble native scene, stream needed terrain and sites, restore collision and state, and resolve supported spawn.
4. Complete first real geometry frame with WebGL2/depth and same generation; reveal HUD, enable control and queue the authoritative loop.
5. Each running frame checks graphics and fixed steps, computes navigation/gameplay, requests bounded streaming, synchronizes views and presents. On loss or exit invalidate ownership, pause, drain entered work, retire views and release assets. No new queued terrain/site creation once close has begun.

Relative import scan included 192 non-vendor .mjs files at baseline, ordinary local import/export-from and literal dynamic imports, and found the two listed cycles. This is not a bundler proof for computed imports. Broad host composition, long frame procedure and some shared presentation dependencies are maintenance risks; constrain seams and test before extraction. No evidence of two active simulation schedulers on the covered path. Browser observers and visual job scheduling are not authoritative loops.
