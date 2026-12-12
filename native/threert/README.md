# ThreeRT native compatibility target (experimental)

This is the first executable integration gate, **not** a playable desktop port. It reuses the actual A01 Hillview architectural shell, vendored Three.js r170, procedural textures and canonical parcel transform. The diagnostic ground and lighting are not gameplay or final art. Browser WebGL2, Rust/WASM, saves, world streaming and public packaging are unchanged.

## Build and run on supported hardware

Use a separate Node.js 24+ environment, Git, the pinned upstream Rust toolchain and upstream platform build prerequisites (JavaScriptCore/WebKitGTK on Linux, system JavaScriptCore on macOS). See [upstream build docs](https://github.com/meshy-dev/ThreeRT/tree/f62b0db26ea24398394b013d12103a8889a3e7f9). Linux/macOS native path host only at this revision; no Windows port or RTX 2050 support is claimed. A hardware-ray-query-capable GPU and working drivers are required for the probe.

From the Project Z root:

```sh
node native/threert/run.mjs build
node native/threert/run.mjs probe
```

The build fetches the exact upstream commit into ignored .threert-cache/upstream, runs its locked npm install and native path build, and records binary/runtime hashes. The probe bundles the Project Z scene and actual upstream adapter against the same vendored r170 module, launches the native path host with a fixed 1920 x 1080 viewport and --scale 1, requests native quality with frame generation off, and checks the bridge's actual hardware flag, native frame sequence, geometry count, trace scale and nonblank PNG. A no-GPU exit is a failed probe, not a pass. Evidence is written to qa-artifacts/threert; native.log is preserved on host failure. Do not commit caches or binaries.

This gate establishes only a real-asset compatibility capture when it passes. It does not measure sustained gameplay FPS, directly inspect all allocated ray buffers, certify full-world lighting, or demonstrate native game controls/persistence. The native platform services and shared playable host still need implementation.

## Browser compatibility and rollback

No native dependency is loaded by the browser or added to its package lock, and no public allowlist is widened. Remove the optional native folder and its focused tests to roll back this milestone. Existing browser release evaluation continues on main.

## Next acceptance stages

1. Execute the native build and real GPU probe; inspect the capture and verify r170 compatibility. If necessary isolate a reviewed upstream patch or Three.js upgrade instead of silently substituting another renderer.
2. Extract the existing browser-specific render submission/recovery and platform services into shared contracts, retaining WebGL2 behavior.
3. Integrate actual terrain, streaming, input, game UI, simulation, save adapters and custom material translation into a native playable vertical slice.
4. Expand to all canonical districts and run full regression and physical hardware certification. Preserve actual Full HD internal tracing and all existing release gates.
