# Hillview environmental simulation

This change keeps Hillview's existing 100 × 100 **logical** grid. The canonical
layout maps it to 300 × 300 physical metres at a scale of three; simulation and
world queries use those physical coordinates. It does not resize or change
roads, terrain heights, parcels, buildings, loot IDs, or the Three.js version.

The five uploaded labs are preserved byte-for-byte in
[authoring/environment-labs](../../authoring/environment-labs/). The source
manifest provides hashes. Earlier converted botanical packs and the existing
clothing inspection rig remain separate and intact.

## Runtime

- One host owns the frame, input, renderer, collision and persistence.
- [Weather](../../game/src/systems/environment/weather.mjs) uses saved world time
  to provide the same wind and rain to the estuary and nearby vegetation.
- [Water](../../game/src/systems/water/) is lazy-loaded east of A01 and follows the
  existing estuary. The V100 solver is authoritative; small local domains
  propagate ripples and give gameplay and visuals a common water query.
- [Water locomotion](../../game/src/player/water-locomotion.mjs) extends the
  player controller with hysteretic wading and swimming, bounded rise,
  buoyancy, and current drift. Existing stamina rules are reused.
- [Vegetation](../../game/src/systems/vegetation/) uses the established planted
  assets, nearby interactive bending and recovery, and a pooled grass trail
  texture. It keeps actual trunk collision and terrain exclusions.

Weather can be reproduced with `?weather=clear|wind|rain|storm`.
`?environment=off` disables the added simulation but preserves Wave 02 static
dressing. `?envDiagnostics=1` enables a read-only developer diagnostics function.
Use the original archive pages for the laboratory UIs and experiment tools.
Those pages are not served by the production game build.

## Saves and unsupported features

A versioned, optional environment record persists meaningful water settings.
Transient waves, rain particles, foliage bend and grass trails are reconstructed,
not saved. Original saves without the environment record still load. Rain and
wind are derived from existing game time.

The production game has no authored driving/boating controller, movable floating
prop pipeline, or live third-person skeleton. The laboratory vehicles, clothing
wetness, full swimming animations, runtime GPU waves and hydraulic gate UI are
not enabled. Hydraulic mass/drainage and buoyancy adapters are available for
configured fixtures; this change does not invent sewers, flood gates, or other
infrastructure. Player-visible weather here means shared wind, lighting change
and water response; there is no town-wide precipitation particle layer.
