# Woodland trail visual polish

The western trail kept its authored centerline, width, surface classifications, and walkable geometry. The player view had a conspicuously straight dirt stripe and mip seams where the terrain shader switched between ranked atlas materials.

- The native terrain renderer now uses a deterministic, wider soil-to-litter fade inside the H-path mask only. Surface and collision queries keep the original field. No props, textures, geometry or draw calls were added by this change.
- The terrain shader now calculates atlas texture gradients from continuous world coordinates before applying each material's repeat frequency. This avoids sampling a blurrier mip at the instant a ranked material changes. The original authoring shader remains archived unchanged.
- A comparison against main `6442e83` hashed equal positions, normals, UVs, indices, groups, and 10,000 physical queries across all 100 Hillview chunks (21,009 vertices). Seven Foundry tests passed, including near/far seam matching and the visual-only feather. Only source provenance hashes changed in the regenerated map metadata.
- The native visual check uses the same 1920×1080 first-person camera, noon/clear settings and existing woodland save fixture as the previous capture. This is not a physical GPU benchmark or production acceptance.
- The prior pinned nine-scene software run still reported 260 woodland draw calls against 230 allowed; the other eight scenes met the draw-call ceilings. The visual polish does not clear that release gate.
