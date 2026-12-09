# Buoyancy and water movement

The player's first-person controller owns spatial movement and native
collision. The estuary sample supplies real mean depth, surface displacement
and current for dry ground, wading and swimming decisions. Small local waves
affect presentation, not the wet/dry classification. No lab skeleton,
pre-existing clothing bindings, independent actor simulation, new stamina
penalty, or drowning rule is introduced by the water module.

`game/src/systems/water/buoyancy.mjs` adapts the V100 displaced-volume model:
boxes use four tilted quadrature samples; spheres use the submerged-cap
volume approximation. Gravity, displaced mass, quadratic drag, heave damping,
added mass, torque, and the bed contact are bounded. `advanceBuoyantObject`
receives an externally registered entity state and authoritative water query.
It returns the new state rather than replacing game collision or inventory.
Tests verify lighter and heavier bodies react differently and current advects
a floating prop. No movable coastal debris, boat, or vehicle controller is
registered by the default Hillview map.
