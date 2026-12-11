# Phase 02 engine issue register

[P02-001 baseline](CORE_ENGINE_BASELINE.md). Scope: exact main snapshot and independently reproducible fixes. Historical failures and approval gaps are not marked fixed based on this file.

| ID | Finding and root cause | Change / verification | Remaining risk |
|---|---|---|---|
| ENG-I01 | Confirmed: calling close after queueing update but before it enters allowed terrain+site allocation. Only enqueue time checked the closing flag. | Recheck at execution in [world-stream](../../game/src/world/world-stream.mjs). [Regression](../../tests/world-stream.test.mjs) fails on the old code; counts 1+1 → 0+0. Second fixture drains one active load and never begins its queued successor. | Entered loads/saves are deliberately not mid-transaction cancelled. A noncooperative entered loader is a separate latency problem. |
| ENG-I02 | Confirmed static cycles: survival imports both actor ledger validators, actors called back into survival for damage. No proven TDZ crash. | Move bounded vitals operation into a leaf, preserve survival re-export, update allowlist. [Test](../../tests/survival-state.test.mjs) asserts shared identity, both import boundaries, clamping and atomic invalid-argument behavior. | Other dynamic dependency patterns need profiling, not a speculative rewrite. |
| ENG-I03 | Open: physical GPU smoothness, matched workload, long-running session and support tiers. | Separately verify proposed hardware, full scene gates and graphics cases; do not use software timings as certification. | Release gate, not fixed here. |
| ENG-I04 | Open: Phase 01 owner review and conflicting blueprint anchors. | Preserve layout bytes and scope; use exact map/source evidence from Phase 01. | Independent of the above lifecycle/leaf fixes. |
