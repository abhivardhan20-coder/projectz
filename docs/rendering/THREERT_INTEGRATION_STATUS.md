# ThreeRT initial integration checkpoint

Project Z inspected baseline: cdb8516b1ea9ad9741dac2976393991f041d5f7a.
ThreeRT source pin: f62b0db26ea24398394b013d12103a8889a3e7f9 (MIT).
This checkpoint intentionally leaves browser runtime and existing release gates untouched.

| Area | Status and evidence |
|---|---|
| Upstream compatibility | Source inspected: packages/three, path/sample, path/js, tools/build.ts. Native path host supported by upstream build on macOS/Linux; Windows native host is not built by that script. |
| Three.js | Project Z r170, upstream sample r187, upstream adapter peer range >= r155. Native bundle aliases both imports to the vendored r170. Actual native bundle/runtime compatibility not yet verified. |
| Dependencies | Pinned isolated upstream checkout; no new browser dependencies. |
| Asset gate | A01 canonical house factory, placement, real procedural DataTexture and BufferGeometry; CPU regression test included. Diagnostic capture harness is not a playable vertical slice. |
| Resolution | Host --scale 1 and native render quality request; probe rejects incorrect frame dimensions, reported trace scale, dynamic resolution and frame generation. Direct allocation telemetry remains a later gate. |
| Native GPU | Not tested/certified in this environment. |
| Browser baseline | Current render-budget enforces native 1920x1080. Current WebGL recovery, submission fences, save store and WASM remain unchanged. Full main release evaluation must run. |
| Native platform | DOM-driven game.mjs, IndexedDB, pointer lock, workers, audio, shader-specific and resource recovery paths still require compatibility work. |
| Full-world rendering | Not implemented; no claims of playable native integration or benchmark improvements. |

See [native target](../../native/threert/README.md). Keep the 27 authoring-only art references out of runtime distributions. Continue using the canonical blueprint, game ownership and public rights decisions.
