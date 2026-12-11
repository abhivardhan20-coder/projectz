# Hillview Alpha — development checkpoint 0.0.3

> The original checkpoint paragraph below is historical. For the audited main and current design/release separation, use the [Phase 01 baseline](design/PROJECT_BASELINE.md) and [acceptance report](design/PHASE_01_ACCEPTANCE_REPORT.md).

Development only; not a playable production release. Remote includes the 21 procedural factories, pinned vendor runtime, two PNGs, world streaming and native site adapters, player collision, survival and inventory, save adapter, native asset loader/registry builder, house furnishing adapter, browser host and development build script. Local checkpoint contains the complete 210 native payload/descriptor files, the generated registry, development build and 112 passing Node tests. Remote still lacks 208 native files and generated asset metadata; the browser host therefore cannot initialize from the remote tree alone. The local browser navigation restriction prevents visual/gameplay or performance certification. C01, G01, third-person/infected actors, complete wildlife, furnishing and other requested systems remain incomplete. Asset rights review outstanding. Do not promote to production.


## Strict native Full HD — phase 1

The new rendering contract removes the explicit and automatic 2D gameplay pathways and requires a verified 1920 x 1080 default WebGL2 drawing buffer before activation and during recovery. All three existing quality presets retain Full HD; other viewport shapes letterbox. Legacy renderer=2d is ignored. Local focused graphics tests: 21/21. Full browser and physical GPU validation, matched-resolution profiling, Medium/Ultra and higher-resolution choices remain pending. No deployment or relaxed render-work ceiling. See docs/STRICT_3D_RENDERING_CONTRACT.md, docs/NATIVE_1080P_RENDERING_POLICY.md and docs/PERFORMANCE_OPTIMIZATION_REPORT.md for the contract, baseline evidence and outstanding blockers.
