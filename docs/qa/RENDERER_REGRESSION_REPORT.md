# Renderer regression report — P02-002

Baseline cb6c64a; defects reproduced before applying fix: aspect-mismatched 2560×1080 incorrectly passed the live guard; recovery observation had no detach contract. The new tests fail on baseline and pass after correction. They verify correct-ratio ≥1080p, offscreen rejection, repeated simulated loss/restoration and explicit idempotent unsubscription. Existing bounds, denied context and legacy setting tests stay intact.

- Focused Node: renderer-startup, framebuffer-recovery, strict-3d-recovery, hillview-render-budget and presentation-settings.
- Build/audit/package cap: 414 files, 31,282,767 B (9,276 B remaining), digest 4091e9e43765c5f95f8f9b57712811d3d482a14d1ffd4d198a5667ac6575b92f.
- Local Chromium 131 + SwiftShader, inventory WEBGL_lose_context fixture via node tools/qa/release-browser.cjs candidate. Real 1920×1080 New/Continue and same-canvas restore in 560 ms; frozen state during loss, preserved inventory/door and moved/saved after recovery. No unexpected errors.
- Hardware GPU, system fullscreen, real browser zoom/device matrix and long recovery soak still unverified. No deployment or measured GPU speedup.
