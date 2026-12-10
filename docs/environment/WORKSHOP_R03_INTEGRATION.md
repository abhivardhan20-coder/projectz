# Workshop Tools R03 — integration checkpoint 13

Status: implemented and functionally verified checkpoint, **not final release certification**.
Base: resources-r01-integration, 4efbdd988869ac00b53462e367bd3020d8151554.
Only projectz changed; no main merge, production deployment or pz changes.

## Source and geometry

Exact supplied Project_Z_Workshop_Tools_R03(1).html: 999158 bytes, SHA-256 aee632462049c86fa5ce3b4cea19b76f679a3e7ebcbf52fc2ddd4551a4cf25db. Embedded script SHA-256 268271b950ca04f1b02088022044557c5a0da2da07adba19c9a37040b0ed7872. The extraction matches the existing native equipment/workshop.mjs exactly (SHA-256 6b2e7788109934b5d5bd2ee541200dffdd3b2d39aae2c0d091ad795ce377a75e). 49 definitions, 16 primary tools, 33 components, 3 metric LODs. No additional engine/viewer or GLB runtime. Provenance and verification script committed. Untouched source is preserved in the delivered source archive, not added to the public runtime repository pending redistribution review.

## World and mechanics

39 arrangements: E01 22; A01 3; A06 3; B01/B02 3 total; D01 2; F01 3; G01 3. 24 distinct source IDs. Existing supports, door/bay clearances, world transform and blueprint placement retained; no new buildings or artificial garages. C01 has no dedicated maintenance cupboard and is intentionally omitted. A02–A05 lack suitable workshop supports. Replace old generic toolbox and duplicated scatter, preserve canonical loot container IDs. Resource pack owns fasteners; duct_tape is the single repair-tape identity. Remaining source components are available through the catalog, not each individually scattered.

Seven unique collectible types use host inventory, legacy migration, persistent native state and drop positions. Host T panel and inventory use the source transition logic. Drill charging is power- and proximity-gated, with integral battery state. Stored components use static batching; equipped tools use source grip transform. Unsupported general vehicle repair/construction, hand/IK animation, separate socket/bit/battery inventory and per-tool repair/durability simulation are not represented as completed mechanics. Item weights and charging rate are gameplay estimates. Some fixtures remain decorative.

## QA

Parent suite 230/230; final full suite 236/236 (181557 ms), including six targeted R03 tests. Verified exact catalog/LOD, native mechanical interlocks, conserved inventory/migration, metric support/approach fit and alias uniqueness, triangle-preserving batching and grip, service pickup/equip/charge/drop/reload. Existing E01 shell and roll-up bay tests pass. npm run build:public and npm run validate:assets both pass (210 native payloads; 87 cleared converted assets; 29 packages, 53 catalog entries and 87 native IDs). git diff --check clean.

Per-model stored draw submissions, unchanged triangles: toolbox 82 to 9 (10312); drill 86 to 17 (10658); socket set 10 to 2 (4416); wrench 7 to 5 (688); shears 11 to 6 (1104); tape measure 15 to 6 (1512).

Browser: Chromium SwiftShader, 800x450, low quality, clear weather, infected off, fixed save [181.75,2.5847826086956522,199.55], same camera. Sample of 12 RAF intervals including startup/streaming spikes, not a steady-state benchmark. Baseline start 7744 ms, p50 141.7 ms, p95 2316.7 ms, 273 calls, 175518 triangles, 286 geometries, 111 textures. Initial integration after: 11410 ms, p50 66.65 ms, p95 24765.7 ms, 461 calls, 222544 triangles; drill equip/drop worked, retrieval UI timed out. Fixed nearby drop priority, re-anchored grip on articulation, rejected swimming drops. Final rebuilt browser run passes take/equip/trigger/held visual/drop/pickup/toolbox UI, zero exceptions and failed requests. Final metrics: 10199 ms startup, p50 75.05 ms, p95 12232.7 ms, 451 calls, 220080 triangles, 375 geometries, 162 textures. E01 22 mounted rows, 108 tool draws and 36980 tool triangles, no rejected mounts. Total scene draw calls and tail latency regress despite per-model batching. Desktop GPU/60 FPS and cold/warm repeated profiles are unverified; no performance acceptance claim.

Evidence: [before/after and overhead captures](evidence/workshop-r03-comparison.jpg) (initial browser run), [final verified gameplay capture](evidence/workshop-r03-gameplay.jpg). Eye-level shows native bench equipment and held drill, toolbox panel. Overhead roof-off capture does not clearly expose interior and is inconclusive. No full-world overlay, every-district eye-level validation, or final combined audit completed. Actual gameplay QA command: npm run build:public && node tools/qa/workshop-r03-browser.cjs /path/to/baseline-dist (Playwright Chromium required). Omit baseline arg for after-only run.

Packs 14–19, consolidated blueprint/visual/performance audit and release gates remain pending.
