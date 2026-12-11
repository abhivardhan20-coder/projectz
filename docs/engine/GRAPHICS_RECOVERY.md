# Native graphics recovery — P02-002

Baseline cb6c64a99084e00b52e6e2375b88efacf6fcbde7. [Strict contract](../STRICT_3D_RENDERING_CONTRACT.md), [validation](../performance/NATIVE_1080P_VALIDATION.md). Audited [shell](../../index.html), [host](../../game/src/host/game.mjs), [renderer selection](../../game/src/host/renderer-startup.mjs), [render budget](../../game/src/host/render-budget.mjs), [quality preferences](../../game/src/host/presentation-settings.mjs), [URL policy](../../game/src/host/release-parameters.mjs), and [public allowlist](../../game/data/public-runtime-files.json). Gameplay cannot select the historical authoring renderer or Canvas2D via startup, URL, settings, pressure or recovery. Menus, UI maps and texture canvases remain legitimate.

A current WebGL lost event permits restoration, clears held input and pauses simulation. Native same-canvas restoration resizes/checks the default framebuffer and verifies a real scene frame before recovery can close. Explicit retry writes a validated live save first when needed and uses bounded replacement WebGL2 profiles. Failure keeps or exposes actionable paused/error UI, never 2D. Retired host recovery listeners are detached before disposal and forced context loss; forced release runs even if disposal throws. One renderer/event owner per installed canvas. A browser may still deny or delay restoration on real hardware.

Previously the live guard admitted unequal 16:9 dimensions if both beat the minima; now it rejects a distorted live buffer before stepping gameplay and reports the same native-size predicate in diagnostics. No new buffer/asset, light/shadow policy, LOD, saved schema or resize profile changed.

Phase 13 preserves exact native checkpoint recovery and the enforced Full HD default framebuffer.
