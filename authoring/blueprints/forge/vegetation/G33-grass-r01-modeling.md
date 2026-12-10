# G33 · Interactive Grassland R01 modeling direction

Use the actual [reference sheet](G33-grass-r01.png). Its main panel and meadow
card show splayed narrow blades, visible gaps at the base, 0.80 m width and
approximately 0.2–0.4 m upper height. Its plan's horizontal axes are **XZ** in
Hillview (not XY), and its tall/dry card height captions conflict with each
other. These are layout aids, not botanical measurements. The metric values
below govern this implementation. Plate and grid are lab-only context.

- Origin is the center of a ground-aligned 0.8 × 0.8 m repeating clump; Y is up.
  Ground stays an external surface. Preserve this envelope with deterministic,
  seeded positions and local geometry bounds. The envelope excludes animated
  wind deflection. Plants do not add gameplay colliders.
- The eight independent presets use Hillview's native registry, with these
  target heights and visible dominants:

  | Preset | Native donor | Height |
  | --- | --- | --- |
  | Lawn | G1-03, uneven lawn | 0.105 m |
  | Meadow | G2-04, dense meadow; small G7-02 flowers underneath | 0.275 m |
  | Tall | G3-06, seed-bearing leaves | 0.525 m |
  | Dry | G4-02, brittle stems; scattered G6-01 spikes | 0.535 m |
  | Weeds | G5-02, broad plantain blades | 0.265 m |
  | Clover | G7-02, triple leaves, white blossoms | 0.113 m |
  | Seed heads | G6-03, soft branching panicles | 0.530 m |
  | Verge | G8-02, mix of ochre tips and live green | 0.470 m |

- Retain each donor's procedural curvature, taper, UVs, veined broad leaves,
  stems, crowns, canonical pigment variation and basal bending attributes.
  Near and middle modes use donor indexed ribbon geometry. Far mode switches to
  shared donor-derived alpha cards, not the generated concept art. Reuse one
  pool and at most two instanced draws per clump; do not allocate a mesh per
  blade or spawn an alternate global grass system.
- The native shader deforms foliage about the ground and shares the field
  texture and wind uniforms. The lab can cut and trample the isolated field and
  let it recover. Production Hillview still owns its existing temporary trails,
  world shader parameters, and save state; this kit intentionally has no
  harvest or persistent mowing game integration.
- Check three detail tiers, two-instance resource independence, exact
  dimensional reference, actual native browser render, field updates and
  teardown. Orbit/orthographic views, wind, field-demo buttons, wireframe,
  and screenshot are inspection affordances, not player interaction claims.
