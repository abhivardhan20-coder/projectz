# Interactive woodland

The R03 woodland models retain their original geometry, materials, LOD, textures
and authored trunk collisions. The independent Woodland Trees V1 laboratory
donates its height-dependent crown deformation, flutter, local falloff and
damped spring constants. The same vertex deformation is used in the color and
depth materials. Actor position and wind are transformed from the shared world
into each tree's local coordinates; lower roots remain close to rest and a
nearby disturbed tree recovers in bounded fixed steps.

Production responds to nearby actor contact and shared weather, not the
laboratory's pointer-drag controls. Branch joints, leaf picking, snapping,
felling and foliage litter are not gameplay interactions in this pass.
