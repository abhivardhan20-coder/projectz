# Graphics failure test report

- **Pass, P02-002 browser:** software Chromium 131 + SwiftShader mutated the real context via WEBGL_lose_context while inventory was open; preserved frozen pose, resumed same canvas at native 1920×1080, retained gear/door and saved/continued. Observed restore wait 560 ms, not certification.
- **Pass, focused Node:** missing context/invalid viewport limits, bounded small probes, no 2D, aspect/target and completeness requirements, stale canvas and repeated detachable listeners. No renderer allocation under impossible dimensions.
- **Not equivalent to acceptance:** physical loss and native FPS, zoom/fullscreen on supported devices, restart/memory over many cycles. The [retirement suite](../../tools/qa/graphics-retirement-browser.cjs) covers menu/inventory/game and explicit fresh native retry; record its exact candidate output and do not infer it passed solely from the earlier inventory run.
