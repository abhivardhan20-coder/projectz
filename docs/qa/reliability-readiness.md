# Reliability pass — 2026-12-11

Baseline main: 5d9f3f273e02a93ec888edbf2b2d961a4900b42a.

Persistence: keep the version-one current key and IndexedDB schema; atomically
write the previous validated snapshot, current payload and revision. Compare
observed revision and raw records inside the write transaction; stale upgraded
clients and changes from legacy clients are detected. Unpatched clients cannot
be forced to respect the check. Recover from previous without rewriting until
manual save; if neither validates, fail explicitly. New game and discard
require confirmation; no new game autosave until manual save succeeds.
Continued valid sessions autosave after 120 seconds of active simulation.
Autosave pauses simulation during capture and commit; failure disables automatic
writes until manual retry. Save and return is available. No save export/import
or generalized position teleport introduced.

Lifecycle: serialize snapshots against streaming, quarantine failed eviction
captures to prevent default-state recreation and reject partial saves. Bounded
generation-scoped dynamic import/constructor retries; stale completions cannot
construct. Water startup rollback retires the surface on invalid restore.
Return to menu retires world and clears scene/render lists; renderer is reused.
Native partial template/instance construction retires allocations, library close
aborts cooperative transports, bitmap disposal retries only failed closures.

Evidence: 396/396 node tests passed, 0 failed/skipped, 241645.42 ms.
Asset catalog and canonical world validation passed; public build passed.
Five gameplay-lifecycle browser cases passed on intermediate candidate.
Final Chromium Canvas 2D reliability harness: two tabs, stale writer rejected;
injected QuotaExceededError after backup write request rolls back all keys;
malformed current recovered without rewriting; manual recovery; cancel new game
preserves revision; three new-game/menu cycles retire world/library references;
autosave 120144 ms, revision 3. Zero unexpected errors/failed requests.
2D renderer counters were zero throughout; this is not a GPU leak measurement.

Reproduce: npm test; npm run validate:assets; npm run build:public;
PZ_RELIABILITY_AUTOSAVE=1 node tools/qa/reliability-browser.cjs
(with Playwright Chromium/system dependencies and fonts).
Optional PZ_RELIABILITY_RENDERER=webgl2 for GPU retirement checks.

Remaining: final WebGL context-loss and GPU resource soak, long repeated full
district traversal, all worker/listener failure injection, general save export
and import, further host decomposition. No deployment or production certification.
