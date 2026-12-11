# Hillview water geography

P03-005, audited at `1cbd700`, 2026-12-11 UTC. The existing single body is `I:estuary`: its district/query envelope is X 270–300 m, Z 0–300 m. Its wet edge is not the western district border. The [civil mesh](../../game/src/world/civil-mesh.mjs) grades the bank and depresses the bed to about −2.8 m; `shorelineAt` is the grading reference, not the exact zero-depth contour. Distinguish the two in map overlays.

[Water system](../../game/src/systems/water/water-system.mjs) owns the envelope and adjustable mean level/current; the existing [native surface](../../game/src/systems/water/water-surface.mjs) owns the visual representation, near-water wave fields and bounded pooled effects. Reuse the [V100 integration](../physics/WATER_SIMULATION.md), not a second renderer. Keep roads, foundations, bank and estuary in the same metric frame.

Road grates and terrain ditch/drainage masks do not establish an operational hydraulic network. [Flood and drainage](../physics/FLOOD_AND_DRAINAGE.md) are opt-in adapters, not active flooding of Hillview. No approved estuary bridge or additional body has been established by this audit. The existing [estuary wildlife integration](../environment/ESTUARY_WILDLIFE_PASS.md) is documented separately; habitat scope does not change geography or rights status.
