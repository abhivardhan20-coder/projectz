# Civilian Clothing R01 — compatibility integration

## Verified source and current architecture
Exact 69,679-byte original archived at `authoring/hillview-wave-02/clothing-r01/source/PZ_Civilian_Clothing_R01(2).html`, SHA-256 `d1ab70816c6c8d6bfa1c230024e267a1a5a3d1461791fbae34947947323670ca`. The original extracted geometry, fabric pixel generator, 96 variants, six variants per 16 families, condition masks, layering recipe and legacy state codec are unchanged. Runtime-only rig/skin/material ownership checks and an inspection outfit adapter were added.

The requested Adventurer target does not exist in the current repository tree. `game/src/host/game.mjs` creates a first-person PerspectiveCamera and updates its transform from the player position, crouch eye height and yaw. No player SkinnedMesh, bind matrices, imported animation clips, or Adventurer payload are available on this branch. Do not infer a mapping from bone names. No GLB/GLTF import, new character body, speculative inventory mass, protection/warmth statistics, weather effects, or new parallel wearable-storage ledger.

`game/src/world/infected-view.mjs` already constructs six legacy outfits on the same native donor rig. Preserve these existing actors, animations, LOD2 and bounded population. This is not Adventurer retargeting.

## Actual supported compatibility mapping
The exported `legacyRigContract()` records the 19 bone indices, exact parent indices and metre-space rest coordinates from the donor. The verified mapping for the current native infected and inspection rig is identity by index, with canonical inverse translations; all existing bone transforms must be finite, unit quaternion and unit scale. Rig acquisition rejects different bind matrices, hierarchy, missing bones or a noncanonical creation transform. Skin attachment independently rechecks the contract and validates attribute lengths, finite vertices, index range and normalized weights before allocating. Shared material leases are idempotent; partial skin and actor allocation rolls back. No external rig is accepted merely because names match.

## Equipment and animation boundary
All nine authored slots (base, mid, outer, legs, hands, feet, head, neck, waist) remain available via the native inspection outfit builder. It preserves original layer order, hood conflict policy, belt coverage, color, fit, dirt/wetness/wear state and version-one recipe serialization. One skeleton per outfit, transactionally rebuilt LODs, pooled textile materials and textures, with independent native actor skeletons. Original single-garment wave settings remain compatible. Preview poses (idle, walk, run, crouch, reach, carry) are test poses only. Test existing infected idle/walk/chase/strike/stagger/dead animation modes separately.

Existing player inventory and unique wearable-storage ownership are unchanged. No clothing items are seeded into wardrobes or stores, equipped to the player, assigned durability, dropped or transferred in survival saves until a real player rig, equip policy and approved item balance exist. Do not extend NPC outfits or claim clipping-free animations without rendered review. Inspection recipe persistence is not player save ownership.

## Measured donor geometry
Local audit of all variants and three LODs: 288 generated configurations, every vertex weight normalized, maximum original double-precision sum error 2.22e-16.

| LOD | Triangles | Vertices | Material batches |
|---|---:|---:|---:|
| 0 | 368094 | 216866 | 419 |
| 1 | 112536 | 71679 | 364 |
| 2 | 61822 | 39391 | 286 |

LOD2 has 83.2% fewer triangles than LOD0. These are catalog sums, not in-game GPU draw calls. Existing infected remain at LOD2; inspection can change LOD on the same skeleton. The browser evidence workflow compares actual legacy outfits and their animation poses, not the absent Adventurer player. Final visual clipping review and hardware performance remain release gates.

## Reproduction
`node --test tests/clothing-r01-integration.test.mjs tests/hillview-infected.test.mjs tests/hillview-wearable-r05.test.mjs tests/save-store.test.mjs`, `node tools/qa/clothing-r01-catalog.mjs`, full npm test and required asset/provenance/build/audit gates. The CI browser evidence is produced from the public native runtime, outside the shipped artifact.
