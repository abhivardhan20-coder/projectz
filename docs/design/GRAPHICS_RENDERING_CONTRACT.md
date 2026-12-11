# Graphics rendering contract (P01-003 index)

Binding implementation documents: [strict native 3D](../STRICT_3D_RENDERING_CONTRACT.md) and [native Full HD policy](../NATIVE_1080P_RENDERING_POLICY.md). This page summarizes acceptance and does not supersede either.

| ID | Mandatory invariant | Proof |
|---|---|---|
| GFX-01 | Gameplay only via native Three.js WebGL2. No Canvas 2D, isometric, baked scene or automatic fallback. Legitimate HTML/CSS HUD, text, UI maps and Canvas texture generation are not gameplay. | Forced WebGL2 denial stays outside active session; legacy renderer=2d cannot activate fallback. |
| GFX-02 | Real native default draw buffer ≥1920×1080 on supported 16:9 devices; current implementation exactly 1920×1080 Low/Auto/High. Do not upscale a lower-resolution render target or label CSS dimensions native. | Assert gl.drawingBufferWidth/Height, complete depth framebuffer, actual scene drawn and zero overlay stretch. |
| GFX-03 | Preserve 16:9 via containment for alternate shapes; current buffer does not multiply DPR. Higher-resolution policy is separately reviewed. | Test common small, ultrawide, portrait, high-DPI and resized viewports; actual framebuffer remains compliant, UI reachable. |
| GFX-04 | Graphics loss freezes simulation/input, preserves state, and restores/rebuilds native resources boundedly. Only a real accepted frame may resume. | Loss on menu/inventory/game; retry success restores position/vitals/door; denial remains paused with actionable feedback and no automatic 2D. |
| GFX-05 | Reduce scene work before resolution. No average FPS substitution for test evidence. | Same scene/readiness/route, settings and real buffer; save and actor state independent of visual detail. |

The supported hardware matrix is not proven by source checks. Consult [hardware requirements](../performance/HARDWARE_REQUIREMENTS.md) and [budget](../performance/PERFORMANCE_BUDGET.md).
