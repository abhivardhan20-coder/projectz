# Streetscape and landscape integration pass

This pass uses the existing Hillview Alpha source factories and canonical layout, not the donor game.

- Terrain: seven shared generated tileable surface textures with continuous full-map far terrain behind the near collision mesh; 100 canonical cell boundaries remain unchanged.
- Roads: chunk-owned double yellow markings, lane edges and stop bars. No extra collider or GLB load.
- Town: native street furniture, utilities, traffic signs, manholes and grates, ground litter, boundary sections, native tree/shrub/ground-clutter variants, resource piles, dumpsters and workshop supplies.
- Yards: placements are computed against actual building bounds and reserve entrance corridors. They are attached to parcel ownership, and are removed before factory resources are released.
- Static detail groups are compacted where geometry/material layouts permit; generated geometry is disposed with its owner. Detail requests yield between objects. Real gameplay simulation and canonical save IDs are retained.
- Grass uses more instances in the existing shared wave batch, not independent meshes.
- Explicit opt-out: ?dressing=off remains available for comparisons.

This is an environment pass, not a claim that all 87 converted representations, 23 original factories or 1,156 later catalog configurations are visible in gameplay. Historical variants and component subparts must be selected according to context. Native furnishings, chicken/crocodile AI, medical clinic, complete farm, specialized retail and equipment integration, visual QA and measured performance remain separate gates.
