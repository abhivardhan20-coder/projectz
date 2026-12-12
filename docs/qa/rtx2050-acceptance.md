# Physical RTX 2050 acceptance

Status: **not yet certified**. Linux SwiftShader results do not count as physical GPU evidence.

On the Windows RTX 2050 machine, select the NVIDIA high-performance adapter for Chromium in Windows graphics settings. From a clean checkout of the exact candidate:

```powershell
npm ci
npx playwright install chromium
npm run build:public
node tools/qa/rtx2050-soak.cjs
```

The gate rejects non-Windows, software renderers and GPUs other than the RTX 2050. It audits the public build and records its manifest digest and commit. It launches headed Chromium on Direct3D11, verifies 1920 x 1080 native drawing buffers, observes active gameplay at nine authored positions for 120 seconds each by default, turns the camera with real keyboard inputs and opens/closes inventory. It fails on unexpected graphics recovery, shader errors, missing requests, page crashes or stopped rendering. All saves are created in disposable browser profiles.

For a longer run, set `$env:PZ_SOAK_SECONDS_PER_DISTRICT='300'`. Minimum is 60 seconds per district. The default quality is Auto; `PZ_SOAK_QUALITY` may select low or high. Keep the test windows visible and do not interact with them during sampling.

Evidence: `qa-artifacts/rtx2050-soak/report.json`, `build-manifest.json`. Browser animation-frame intervals are not GPU execution timings, and estimated texture bytes are not measured VRAM. Review actual p95/p99/max intervals and existing performance budgets before release. Separate scene soaks are not a continuous interdistrict traversal. Also run the existing D3D11 startup/save/recovery acceptance (`$env:PZ_REQUIRE_D3D11='1'; node tools/qa/graphics-startup.cjs`).

No production promotion is justified by the presence of this test alone.
