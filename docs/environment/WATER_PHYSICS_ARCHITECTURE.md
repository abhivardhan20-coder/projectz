# Water physics authority

[Production V100 adapter](../../game/src/systems/water/water-system.mjs) exposes water identity, height/depth, flow, vertical velocity and foam using actual terrain support. [Player locomotion](../../game/src/player/water-locomotion.mjs) owns dry/wade/swim thresholds with hysteresis and collision; existing species consumers use the same query. Do not duplicate the host physics engine, infer access from a shader pixel or introduce new drowning/severity policy.
