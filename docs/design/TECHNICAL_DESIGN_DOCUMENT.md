# Project Z technical design (P01-003)

Evidence: [baseline](PROJECT_BASELINE.md), [system matrix](SYSTEM_STATUS_MATRIX.md). This document allocates engineering responsibilities; [architecture](ENGINE_ARCHITECTURE.md), [graphics contract](GRAPHICS_RENDERING_CONTRACT.md), [performance budgets](../performance/PERFORMANCE_BUDGET.md) and [hardware requirements](../performance/HARDWARE_REQUIREMENTS.md) hold their detailed contracts. No engine rewrite is approved.

| Technology | Actual use and boundary |
|---|---|
| JavaScript ES modules / Three.js | Browser source ESM, Three.js vendored r170 in [game/src/vendor](../../game/src/vendor); [npm manifest](../../package.json) marks module project. No CDN or runtime GLTF loader dependency. |
| WebGL2 | Real default framebuffer with depth; 1920×1080 and 16:9, current Low/Auto/High same resolution; no compatibility gameplay renderer. |
| Workers | A native module worker generates crocodile atlas data from same origin; use transferable bounded data and version/generation tags for future pure-data jobs, not direct world state mutation. [Worker owner](../../game/src/world/estuary-wildlife-view.mjs). |
| IndexedDB | Browser local, version-1 save shape and database; atomic current/previous/revision transaction in [save-store](../../game/src/persistence/save-store.mjs). Host owns session lifecycle. |
| Node / Actions / Playwright | Node 22.24.0 pinned by [.node-version](../../.node-version); Playwright 1.56.1 locked via [package-lock](../../package-lock.json); [workflow](../../.github/workflows/graphics-startup.yml) separately builds, verifies provenance, profiles and browser-tests one audited artifact. |
| Vercel | [Static dist](../../vercel.json), same-origin resource policy, manual deployment only. Need observed response headers and exact revision; a local synthetic origin is not live production. |
| Blender | Optional offline authoring proposal. Export/reconcile into approved Three.js modules or native payloads; record source and version, never ship Blender authoring data or runtime GLB/GLTF. |

## State, identity and lifetime

- World uses authored layout, exactly 100×100 at 3 m; native coordinates are +X east, +Z south, +Y up. Shared lattice and site IDs are canonical runtime facts, not proof of raster parity. Seed only deterministic local decoration/fixtures where declared by code; do not turn existing authored placement into random generation.
- Make stable IDs come from authored site/item/actor definitions, not draw order, chunk LOD, GPU objects or object allocation identity. Hydrate on mount from the session ledger; retire view instances separately. A cached inactive site is not necessarily disposed.
- Extending the save: retain schema v1 where compatible; add explicit defaults/migrations, bounded data validation and round-trip tests on readonly old fixtures. Observe a revision once through recovery confirmation; reads must not silently rebaseline a pending decision. Assert unchanged, and retain atomic comparison at write. On failure or quota leave previous valid records intact; on recovered backups do not rearm autosave before a successful explicit save. Renderer loss freezes session, not recovery semantics.
- Native asset identity uses stable registry IDs and versioned source/checksum. Exact original donors stay in authoring. Derivatives are reviewed, bounded payloads with format/rights/manifest validation. Model factories expose local pivots, meters, collision/LOD/sockets; template cache owns shared GPU resources until last lease retires. Private galleries/QA are not release rights.

## Engineering rules

Small synchronous transaction boundaries; no global state mutation from view or workers; validate finite/range-safe data at IO. Use fixed deterministic Node fixtures for logic, disposable Playwright for actual controls/recovery, both-source and byte-dual-build audits, and full named scene coverage. Keep visual acceptance, workload thresholds and physical frame-time measurement as separate gates. If the observed flaw is a stale locator or process deadline, correct that verification boundary without removing a scene. Never change caps/tests solely to get a green run.
