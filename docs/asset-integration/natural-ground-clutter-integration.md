# Natural Ground Clutter integration

Original source archived byte-identically (741451 bytes, SHA-256 ce7139553b42044a5ba4283f2184ae414ae830f457e07c1fcbb7d22fd55aa65f). Native Maths, Mesh, Registry, Geometry, Impostor and Runtime sections are unchanged. The already-optimized texture generator retains the exact original 22 albedo/normal/roughness RGBA golden hashes and atlas hashes. No demo renderer, demo map or donor resource ledger enters gameplay.

## Placement and ownership
- The existing Hillview 100 x 100 logical map at 3 m/unit is unchanged. Each 30 m streamed cell has one deterministic habitat population. The two legacy generic GC anchors remain available as resource and vista reservation inputs; the new natural batch replaces their terrain visuals.
- Use full donor geometry bounds across all four LODs, terrain surface normals and sampled ground support. Preserve the full road corridor, parcels, shared courtyard and mapped path/track/driveway masks. Roadside stones and gravel occupy safe outer verge/dirt/erosion ground beyond the paved corridor. This deliberately avoids scattering directly on the modular road's narrow inner verge or designated walkways. Reserve existing town props, litter zones, resource footprints and approaches, and actual vista/local tree trunks. No forced placement if the candidate cannot fit.
- Roots are near real trees, leaf/bark litter and branches in wooded/shaded areas, mushrooms in shaded moist woodland, and ground moss in damp locations. Moss-covered rock and log geometry uses the donor condition. Special rock/log/root-surface moss and shelf-fungus assets stay available as catalog references rather than being placed without verified surfaces. Wetness is a shared shader uniform.
- Boulders and full logs alone may create meaningful oriented-box/capsule collision. Leaves, gravel, pebbles, exposed roots, moss, mushrooms, bark and small branches are visual-only. Stable collision and solid rows survive density/LOD changes. Full logs are not independent loot piles; fungal edibility is unspecified.
- The host resource-world owns stone/wood inventory and existing IDs. For eligible branch/stone/short-log rows, the original resource envelope and all quantities at both resource LODs are measured before choosing a donor geometry projection. It uses the same quantity and ledger, not a second collector. A mismatch preserves the existing approved RES asset. A bounded single short-log wood pickup may be added to designated existing H resource cells only after the legacy two nodes and extra footprint checks; it uses the existing approved wood item and stable resource ID. No arbitrary new masses, recipes or bark/fungus items.
- One chunk batch grouped by prototype/material, shared leases and native instancing, no debris update loops. Adaptive density and LOD use the existing scheduler with hysteresis and at most one refresh per interval. Obstacle collision is independent of density. Release all instance buffers and shared leases on cell eviction and world shutdown. The renderer preserves donor material maps rather than flattening them into an albedo-only atlas.

## Original geometry audit
All 144 entries, 576 configurations (four LODs), finite vertex attributes and indices, authored ground pivots.

| LOD | Triangles | Vertices | Source material batches |
|---|---:|---:|---:|
| 0 | 86990 | 59191 | 265 |
| 1 | 24974 | 18972 | 259 |
| 2 | 8497 | 7103 | 246 |
| 3 | 4673 | 4234 | 213 |

LOD3 is 94.6% fewer catalog triangles than LOD0. Catalog geometry counts are not GPU draw calls. The branch validation uploads all-variant, all-cell placement and paired native construction/mesh-submission reports. The browser comparison renders the canonical terrain and identical individual/batched rows, and records real renderer.info and software render times; these are not hardware-GPU results. Inspect final CI/browser artifacts before certifying release.

## Reproduce
`node --test tests/natural-ground-clutter-integration.test.mjs tests/ground-clutter-materials.test.mjs tests/hillview-wave.test.mjs tests/hillview-resources-r01.test.mjs tests/terrain-dressing-lifecycle.test.mjs` plus complete npm test, asset/provenance validation, public build and public audit. No main changes or deployment.
