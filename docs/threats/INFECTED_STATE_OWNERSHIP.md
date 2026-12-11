# Infected state ownership

| Value | Authoritative owner | Presentation / consumers |
|---|---|---|
| Identity and variant | Frozen `infectedSites` in `game/src/gameplay/infected-state.mjs`; canonical roads | View and map display stable IDs |
| Position, yaw, mode, elapsed, health, hit latch and cooldown | `state.world.actors[id]` via infected state functions | Native model pose reads the actor and interpolates derived transforms |
| Instant perception and motion | `stepInfected`, shared navigation/collision and prepared stream | No separate visual raycast or mesh-controlled displacement |
| Strike effects and player cooldown | Infected state calls canonical player vitals for player damage; player stamina and cooldown remain player fields | HUD warning is feedback only |
| Save/restore | Existing survival state validation and save store | View reconstructs from saved state; meshes and poses are transient |
| Scheduling at baseline | Fixed host steps feed the infected view bridge, which gates simulation on mounted models | This coupling is tracked as a separate architecture gap |
