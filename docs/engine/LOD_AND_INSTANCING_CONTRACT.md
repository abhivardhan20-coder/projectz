# LOD and instancing

Choose allowed native variants nearest to requested LOD, honoring deterministic lower-LOD ties and current rights. For view-driven LOD use site-specific measurements and hysteresis; preserve approved close silhouettes, materials, rig/attachment state and leaf detail. Distant instances may share approved static geometry/material and per-instance transform/variation only; mutable articulated doors, readable item state and poses must retain dedicated identity. Batch spatially and measure submitted triangles and calls with normal per-batch frustum rules (diagnostic fixed visibility separately).

An object ID, collision/nav and persistent inventory do not depend on view allocation or LOD. Test release/reacquire, replacement while one lease is live, source errors, restoration, equal visible comparison and verified physical memory/sample before tightening caches or adding shader prewarm. This work changes selection cost, not scene content.
