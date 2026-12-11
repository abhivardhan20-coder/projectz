# Native asset factory contract

One metre per scene unit. Record local origin, +Y vertical, artist-facing forward and signed transform; do not guess a universal asset forward differing from source. Record width X, height Y and depth Z with measured bounds in the declared pose. Mount through the [existing world adapter](../../game/src/world/native-sites.mjs), not a global placement register.

- Native factory returns a local Three.js group and the applicable existing collision, anchor, animation and identity resources. Immutable reusable data can be shared; instance motion, doors and inventory remain independent. Register native payload representations through the [existing native library](../../game/src/assets/native/native-library.mjs), with exact dependencies and scoped rights.
- Reuse the declared material family and physical parameters. Wood, metals, masonry, fabric, vegetation, asphalt, glass and water may have different shaders; shared parameter intent does not mean merging incompatible materials.
- Use agreed LOD descriptors and the same persistent identity, anchors and authoritative collider through all variants. Destroy resources only through the lease owner. The [GPU lifecycle contract](../engine/GPU_RESOURCE_LIFECYCLE.md) applies.
- A factory owns no independent renderer, game camera, document bindings or game tick. An authoring-specific forward view is not a runtime simulation clock. Conversion is offline; authoring GLB/GLTF is never added to a live loader.
