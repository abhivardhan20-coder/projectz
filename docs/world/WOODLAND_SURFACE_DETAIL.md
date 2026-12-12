# Woodland surface detail

Parent: `3fb63a047a02185632cf9fec87146a46e7c4a63c`.

## Materials

- The existing Terrain Foundry gameplay atlas now gives compacted and loose soil embedded chips and clods, forest litter fallen leaves with irregular orientations and veins, and moss its own clumped height and color. All use the existing base-color, roughness/height/AO and normal channels. The production atlas has the same 512 × 384 dimensions and 2,359,296 uploaded base-level bytes across the three channels.
- The existing terrain shader uses a less aggressive mip bias and a stronger response to the existing normal samples. It still uses unwrapped gradients, the same atlas fetch count and the same material batching. The gameplay-only extract no longer contains the unused donor debug overlays; the original standalone authoring material is unchanged.
- Woodland R03's darker bark uses a slightly stronger bump response, with the original approved bitmap, birch bump scale, leaf geometry, wind and collision intact. The extraction checks apply named production deltas to the checksum-verified originals.
- No new meshes, draw passes, render-resolution options, atlases, height or movement changes, or altered placements.

## Validation scope

Matched low-preset native WebGL2 capture at `[15, 7.56626, 142]`, yaw `0.10598`, at 12:00 game time, after the 119 near-field grass instances were resident. The 1920 × 1080 image shows larger individual debris, separate green moss patches and a stonier exposed path. Before/after review captures were not pixel-locked to all streaming state: unrelated civil draws differed (77 vs 83), so they are visual evidence, not a performance comparison. The final shader removes unused declarations in addition to the captured material changes.

The parent passed all nine canonical render-work ceilings (woodland 197/230 draw calls and 123,645/152,449 triangles). Software WebGL2 can verify the runtime and render workload; it cannot certify physical GPU frame rates.

The art review also passed the A01 kitchen and the 15:30 woodland view at the same native resolution, with no browser or asset request errors. Eighteen focused terrain, woodland and clutter tests, all 28 source-provenance checks, the asset catalog and all ten canonical world files passed. The exact public build contains 429 files and 31,291,217 bytes against the unchanged 31,292,043-byte ceiling. Public manifest SHA-256: `6840fff4f740eb455a0fcffbeb098e71afc1815569af23c5b681f004498d328f`.

The exact candidate separately passed the canonical woodland software profile in Chromium 141.0.7390.37 (12 frames, eight warmup, Low). It rendered at native 1920 × 1080 with **220/230** draw calls and **129,198/152,449** triangles, no errors and verified inventory input. The final shader has no new geometry submission path; measured scene residency varies, so this is a pass against absolute ceilings, not a claimed speed-up. The full nine-scene result above belongs to the parent.

## Byte-identical atlas startup optimization

The padded texture gutters now copy wrapped interior texels instead of re-running the procedural color, roughness/height/AO, and normal generation at each border. At the shipping 128 × 128 tile size, procedural evaluations per tile drop from 16,384 to 12,544 (23.4% fewer); the texture still has the same padding and complete set of channels. No shader, texture upload size, placement or drawing-buffer changes.

Across four tile sizes (32, 64, 128 and 256) and three seeds (482917, 31 and 234159), all three atlas images matched the parent byte-for-byte (36 image comparisons). The regression test locks the shipping atlas hashes and checks wrapped edges. In one warmed, alternating Node 22.24.0 microbenchmark (15 fresh atlases per build), median CPU generation at the shipping size was 121.16 ms before and 98.22 ms after, a 19% reduction. This measures only atlas creation, not overall loading time or gameplay FPS.

The exact public artifact passed its audit and unchanged size cap: 429 files, 31,291,617 bytes, manifest `4d3d73bb572cd840add38ac4adda4cf74a23ce5693fb27045e826a2688ced747`.

Eight focused terrain tests and deterministic extraction passed. The packaged native WebGL2 smoke passed New Game, walk, door, save, reload, and module worker checks; that baseline smoke disables dressing. A separate canonical woodland profile with dressing enabled exercised the optimized texture at native 1920 × 1080 and verified inventory input with no page/request errors: 230/230 calls and 129,684/152,449 triangles. The call budget has no spare margin in that sample. Streaming residency varied; the sample does not establish a change in draw workload or hardware GPU performance.

## Roadside hydrant batching

Town dressing now packs the four same-material LOD2 hydrant meshes into one opaque mesh per placed hydrant. It preserves the original material (including painted-metal color and bump maps), vertex normals, UVs, triangles, shadow flags, placement/collision and chunk ownership. Standalone and interactive hydrant factories retain their independent parts. A two-cycle tile test confirms both roadside hydrants in woodland-adjacent cell `1:3` obstruct movement and release their packed geometry on unload.

Native WebGL2 asset verification (Chromium 141 / SwiftShader, 1920 × 1080): swapping the original and packed hydrant at three rotations with directional shadows off and on produced byte-identical rendered PNGs in all six pairs. Each frame submitted 738 triangles including the fixture floor, and per-hydrant calls fell from four to one. These are equivalent-work comparisons, not a physical-GPU FPS benchmark.

All 677 Node tests passed. The audited public artifact passed the existing ceiling at 31,291,887 of 31,292,043 bytes across 429 files (manifest `b84e6b7ff8b10855500de8cb37478e91a7c4399e7d5afb60e309ab730741e07c`). The scoped canonical woodland browser sample at native 1080p passed its absolute ceilings: 224/230 calls and 129,724/152,449 triangles. Inventory opened via the real keyboard input, with no page or request errors. This is a scoped check, not the full nine-district release gate.
