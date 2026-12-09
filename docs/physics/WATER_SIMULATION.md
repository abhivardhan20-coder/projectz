# Hillview water simulation

The east estuary is authored district I. Hillview's layout uses a 100 × 100
logical grid at scale 3; world queries accept physical metres, not logical
cells. The estuary uses the existing civil bed from x=270 to 300 m, and
measures actual depth against it rather than using the laboratory terrain or
adding another body of water. The default mean surface is 0.04 m above the
world datum. Representative coordinates at z=75 m: x=265 is dry, x=280 is
about 0.39 m deep, and x=294 is 2.84 m deep.

## V100 donor and runtime

The [original V100 laboratory](../../authoring/environment-labs/water/source/PROJECT_Z_PZ_SIM_001_Water_Physics_Laboratory_V100.html)
is preserved outside the public game build. See the
[source manifest](../../authoring/environment-labs/manifest.json) for its
checksum. `tools/extraction/extract-water-v100.py` extracts the donor
`createPhysicsCore`, `WaterSimulation`, `LandFlow`, finite-depth directional
background waves, local/hydraulic fields, and synchronous batch experiments
without rewriting their numerical routines. The renderer, audio, demonstration
rigs, input and self-running animation from the original are not imported.

`createWaterSystem({parent, quality, state})` shares the existing Three.js
scene. Use `sample(x,z)` to distinguish true mean depth from the displaced
surface and query current, vertical water motion, and foam. Dry ground reports
zero current. `tick(dt, {position, velocity, weather})` schedules the local
simulation and emits footfall/stroke/entry and nearby rain wave impulses.
External gameplay impulses have one entry point, `impulse(x,z,options)`.

V100's CPU solver is authoritative. The live host uses 64×64, 32-m grids only
where an impulse occurs. It blends the overlapping 24-m-spaced domains, applies
a shoreline mask, and lets quiet or distant grids go away. It advances with a
bounded 30 Hz accumulator. Rain allocates no waves far from the coast. Waves
are not coupled with storage flux; the absorbing near-bank mask is a visual
approximation rather than shoreline hydraulics.

One standard material uses Three.js lighting/fog with depth color, shoreline
and impulse foam, and a small Fresnel highlight. The draw uses localized
meshes, not a second context or full-scene reflection pass. Water patch
tessellation and update cadence vary by quality; the underlying solver and
gameplay depth do not. The spray pool is capped at 48 points (omitted at low
quality). This release does not add screen-space refraction, caustic projection,
or water audio. It saves mean level/current direction and opted-in persistent
hydraulic state, not transient waves, droplets or cosmetic foam.

The original lab remains the place to inspect its additional renderers,
marine craft, GPU experiments, controls, and source diagnostics. Neither the
boat nor the SUV in the original is a production Hillview player/vehicle.

Run `node --test tests/hillview-water.test.mjs` for water-specific regressions.
