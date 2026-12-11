# Hillview navigation architecture

P03-008 inspected `cb84ace`, 2026-12-11 UTC. [Player navigation](../../game/src/player/navigation.mjs) owns occupancy, continuous swept steps, support queries and door selection. It combines triangulated civil height, authored paved height, ready site colliders, interior floors/stairs and spatially indexed obstacles. The [world stream](../../game/src/world/world-stream.mjs) refuses cells before their collision ownership is prepared. Existing dynamic door state feeds authoritative collision; a displayed mesh is not permission to pass.

Keep outdoor road topology, local site navigation and live collision distinct. An edge in the authored graph does not guarantee actual movement. Preserve native techniques and consistent physical units; do not add a competing navmesh or assert AI support based on player sweeps. Navigation for future infected/wildlife needs the same obstacle, door and water truth but is not established by these fixtures.
