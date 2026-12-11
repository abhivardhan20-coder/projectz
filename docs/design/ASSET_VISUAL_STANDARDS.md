# Asset visual standards (P01-005)

[Art Bible](ART_BIBLE.md) · [scale survey](../../authoring/blueprints/forge/world/M70-scale-reference.json) · [existing import guide](../assets/ASSET_IMPORT_GUIDE.md). New limits below are production guidance until confirmed by an asset review and the measured [budget](../performance/PERFORMANCE_BUDGET.md).

## Common contract

Model in native metres; the 3 m grid conversion belongs to world placement, not meshes. Record pivot (actual support/hinge/axle center as applicable), forward/up axes, orientation adapter, actual deployed bounds and intended scale beside reference. Avoid position-dependent material behavior that breaks when placed; verify mirrored parts and winding. Interaction/collision volumes must be named, persist by stable IDs, and fit real articulation. Provide LOD silhouettes, transition thresholds and collision ownership; distant geometry may simplify but cannot alter authority or hide navigable exits.

Use a common physically plausible color/roughness/metalness workflow appropriate to Three.js materials. Mark base color sRGB; scalar maps and normal data stay linear. Avoid baked specular highlights, physical impossibilities and material count inflation. Split texel/normal detail budget by readable distance and actual role. Prefer masked foliage where equivalent; sort or budget intentional transparency and moisture; validate shadows and cutout silhouettes. Reuse textures/samplers/materials by compatible visual semantics, not by accidental duplicate names. Preserve exact donor extraction checksums and perform derivatives separately with evidence.

| Category | Required visual/technical checks |
|---|---|
| Buildings/roads/infrastructure | Ground-level footprint, door/window offsets, stair rise/run, road section, curb transitions and frontage match authored choices; modular pieces close seams and don't double up asphalt. Test roof-on/roof-off maps and measured clearance. |
| Furnishings and equipment | Support pivot, dimensioned drawers/hinges, actual handle reach, held grip and unfolded/equipped envelope. Look at all states relevant to the game and check independent collider. |
| Clutter and vegetation | Physical ground contact, non-flat breakup, botanical crown/branch/leaf structure, weathering and suitable species mix. Test contact wind/branches, silhouette at distance, shallow heightfield and road/entry exclusions. |
| Clothing and survivor | Measure rig pose, attach socket, sleeve/shoe and accessory clearance, motion fit in walk/sprint/crouch, body proportions and damage/surface state. Do not use a showcase mannequin as proof of fitted gameplay. |
| Infected and wildlife | Readable aggressive/nonaggressive silhouette, natural posture and contact, animation continuity across LODs and habitat. Keep rendering complexity independent of authoritative enemy/capture state. |

## Acceptance sequence

1. Check exact source bytes/status, unit grid, axis, categories and reference side-by-side. Reject runtime GLB/GLTF, missing credits or anonymous replacement.
2. Compare front/side/top/back and three-quarter views at scale markers; zoom important materials, openings, joints and supports. Inspect textures after intended compression and same daylight/dusk/night lighting.
3. Record mounted scene and gameplay-distance captures at close, middle and far, panning through real LOD boundaries. Verify clear indoor/outdoor routes, collisions with motion, interactions and persistence when applicable.
4. Compare matched reference/candidate buffer, viewpoint and settings; record draws, triangles, texture/heap estimates and long-cycle disposal. An HTML gallery clean run alone cannot certify gameplay or hardware.
5. Name reviewer, decision, exact version/commit and permitted activation separately. Open items remain pending; do not hide first-frame, stitch, silhouette or material defects behind quality knobs.
