# Strict native 3D rendering contract

The production host accepts only native Three.js WebGL2 gameplay. Legacy renderer=2d query parameters are ignored on local and public origins. The old Canvas 2D world renderer is retained only in the historical authoring archive, outside runtime paths. No playable fallback, static scene substitute, or alternate world is supported.

The game initializes a fresh 1 x 1 context to probe capabilities, then validates a complete depth-enabled default framebuffer before loading the world. A playable session requires an actual native Full HD frame with scene geometry. A lost or invalid buffer suspends input and simulation; restoration validates the original framebuffer and a real scene submission before resuming. Explicit fresh-context recovery retains the existing save guard. Failed profiles are bounded and retired before the next context allocation. Legitimate Canvas 2D texture creation, maps and UI remain supported.

The previous UI, persistent world, native geometry, collision, and approved 100 x 100 / 3 m map are unchanged. The public build policy rejects the retired gameplay renderer and known selection branches in the production host. Browser startup, persistence, presentation, and context-loss gates require native WebGL2 instead of compatibility mode.

See [resolution policy](NATIVE_1080P_RENDERING_POLICY.md) and [performance report](PERFORMANCE_OPTIMIZATION_REPORT.md). Source-level enforcement is implemented; release acceptance requires passing the actual browser gates and physical-device testing.
