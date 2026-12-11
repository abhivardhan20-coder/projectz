# Canonical Hillview map specification (P01-004)

**Required:** 100×100 logical; exactly 3 m per logical unit; 300×300 m; 90,000 m² plan area. Keep existing bounds and authored IDs. **Repository baseline:** [3951143 and its unchanged runtime](PROJECT_BASELINE.md). **Authority pending:** final per-feature reconciliation and explicit approval of reference priority, not the owner-directed scale.

## Source and interpretation

The original [Hillview Alpha World Blueprint.png](https://chatgpt.com/library?file_id=libfile_f1b68ab7fb3481919678751cae10045c) is available and byte-verified at 1536×1024, 3,458,975 B, SHA-256 608eb9799158e6d369e1f32a21096244d4e4a47fbaae4f9309b14f4fdb39b7ea. Its pinned adapter revision is hillview-terrain-v1. Do not replace it with a map concept or flatten/archive a substitute. See [reconciliation notes](../assets/forge-world-raster-check.md) and [M68 render and data](../../authoring/blueprints/forge/world/M68-hillview-world.json).

The authored runtime is owned by [layout](../../game/src/world/layout.mjs), [terrain regions](../../game/src/world/terrain-regions.mjs) and [civil mesh](../../game/src/world/civil-mesh.mjs). Map registration frame [74,91,896,837] is the existing image adapter, not proof of alignment. Printed road bands X=48–51 and Z=47–50 do not equal the implemented arterial centerlines X=51.3 and Z=53. A printed band, drawn centerline, perspective roof and world ground footprint are not interchangeable. Retain both evidence layers; mark review areas and seek owner decision (DEC-03). No relocation or road changes during Phase 01.

## Coordinates and scale

- Northwest origin: +X east, +Y up, +Z south; north is decreasing Z. Logical axes are X/Z. Positions are [X,Y,Z] in metres, plan bounds [minX,minZ,maxX,maxZ]. Convert [x,z] → [3x,Y,3z] once at the main boundary; inverse X/3, Z/3. Source adapters may need their own offset; never apply the legacy Z shift to main world or persisted coordinates.
- Logical cell geometry is 0…100 inclusive on the boundary; ownership queries are half-open at 100. Each logical unit's sample center is i+0.5; streaming cell side is 10 logical/30 m, geometric center (10i+5,10j+5) logical, owner selected by floor. Native meshes are already in metres. Elevations are not grid-scaled; use shared civil heightfield/traversal sampler at measured world coordinates.
- Nine district envelopes and 14 authored parcels are described in the [districts](DISTRICT_SPECIFICATIONS.md) and [placement manifest](WORLD_PLACEMENT_MANIFEST.md). Ordinary road connectors can fall outside designated envelopes; use neutral Hillview rather than force a false district.
- Runtime uses 17 authored road links including central and side loops, exact section 6.5 m asphalt + 1 m verge and 2 m sidewalk on each side = 12.5 m. Connectivity and the shoreline are stored in M68. The estuary district begins at X=270 m; actual wet boundary is curved/time-sensitive and not identical to the district edge.
- The full M68/M69 technical survey exports remain unchanged. Their checked digests and validator prove correspondence to runtime factories, not exact image or architectural approval.
