# Spatial index contract

[Layout](../../game/src/world/layout.mjs) preindexes parcels for all touched cells; NW origin and half-open cell ownership prevent duplicate border IDs. [World stream](../../game/src/world/world-stream.mjs) publishes cached immutable active membership; objects are live view carriers, not gameplay copies. [Market index](../../game/src/world/market-collision-index.mjs) and [disc index](../../game/src/world/disc-index.mjs) prune candidates conservatively; exact occupancy and dynamic obstacles remain current. Do not index visual geometry in place of physical or inventory authority.

Root terrain/site visibility is owned by world streaming. The synchronizer records visibility per mounted ID, updates only transitions, and clears the record before unloading; per-fixture visibility and LOD remain under native model owners. New/remounted objects always receive an initial assignment. Existing snapshot/collision readiness and capture/restore ordering are unchanged.
