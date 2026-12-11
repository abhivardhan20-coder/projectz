# Phase 09 technical baseline

Status: **implemented and verified in scope, blocked for production acceptance**. Preserve canonical map, native WebGL2 and Full HD, stable asset/item/actor IDs and save version 1. This baseline does not approve unverified assets or mechanics. See [acceptance](../qa/PHASE_09_ACCEPTANCE_REPORT.md).

- [Model](INFECTED_CHARACTER_SPECIFICATION.md), [pose](INFECTED_ANIMATION_LIBRARY.md), [rig/LOD](INFECTED_RIG_AND_LOD_CONTRACT.md): six existing native variants on individually mutable legacy19 rigs.
- [Behavior](INFECTED_STATE_MACHINE.md), [perception](PERCEPTION_ARCHITECTURE.md), [pursuit](INVESTIGATION_AND_PURSUIT_CONTRACT.md): authoritative stable actors, distinct sight/noise, copied finite memory, bounded search and return to patrol.
- [Navigation](INFECTED_NAVIGATION_ARCHITECTURE.md), [obstacles](OBSTACLE_AND_DOOR_BEHAVIOR.md): current native collisions and prepared-cell checks; bounded local detours, no authored long-route completion claim.
- [Combat](COMBAT_SYSTEM_ARCHITECTURE.md), [damage](DAMAGE_RESOLUTION_ARCHITECTURE.md), [noise](GAMEPLAY_NOISE_EVENT_CONTRACT.md): single fixed-step melee intent, once-only authoritative impact crossing, fictional game rules with no new weapon classes, same-floor/line checks.
- [Roster](INFECTED_POPULATION_ARCHITECTURE.md), [persistence](INFECTED_PERSISTENCE_CONTRACT.md), [tiers](AI_SIMULATION_TIER_POLICY.md): 24 unchanged stable IDs, version 1 remains compatible, at most four locally simulated, no models required for local movement but warnings required for impact. No distant autonomous patrol or replenishment.
