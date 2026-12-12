# Hybrid computation

The browser host remains the composition root. The public default is JavaScript. A local QA origin may request any subset with `?envDiagnostics=1&kernels=terrain,collision,sight,rain`. The existing release parameter filter discards these switches on remote origins. No rendering setting, camera, weather, asset, actor count, simulation rate or save format depends on the backend.

1. startGame retires the previous graph and waits for the bounded load only if QA explicitly requested kernels. This avoids blocking an outstanding fetch with synchronous world construction. New Game, Continue, recovery and menu teardown share releaseSession. A generation change aborts pending initialization and drops the instance.
2. If initialization fails, the authoritative JS path starts normally. Browser bindings accept only a verified module and create a fresh instance. The acceleration service owns one bounded allocation and serializes synchronous batches. A null result means run the existing JS logic. A false overlap result is a successful negative query.
3. Pure Rust in rust/crates/pz-core handles oriented-box overlap, sight slabs, triangle interpolation, slope samples and precipitation. pz-wasm exports a scalar ABI with one thread-local scratch block. No imported timer, allocation callback, filesystem or GPU access is available.
4. Current candidate selection, geometry transforms, actor decisions and side effects remain with the callers. The optional worker is isolated from gameplay. Three.js still owns scene construction, materials, instancing, wind and WebGL2 resources.

The local module boundary is deliberate. Even a strong isolated workload improvement cannot establish a net benefit in the live world. The [acceptance report](FINAL_ACCEPTANCE_REPORT.md) records the remaining gates.
