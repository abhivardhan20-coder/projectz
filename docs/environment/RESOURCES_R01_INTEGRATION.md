# Hillview resources R01 integration checkpoint (pack 12)

Parent: clutter R01 integration, 335e9ab92cbc1eaf82bebaad7443ba7197aa0e51. No changes to frozen landmark transforms, road graph, or the legacy pz repository.

## Source and ownership
- Supplied file Project_Z_Resource_Assets(1).html (860362 bytes), SHA256 f226903d65f13942ffa7e463f3cafacbd76ac238bcddfb9094d2dc5d6db641dd.
- Embedded module SHA256 9937040008a6142dee882b06fe7327e5aac714fea5a942c38f0b6ec6cf0c380b.
- Existing native game/src/assets/equipment/resources.mjs is byte-identical to extracted module (SHA256 740dba71a803d74021e9c93cb7cd048103dd6a8565d085f83bacf1bd3563d578). No preview renderer, HTML, or preview ledger in gameplay. The untouched supplied HTML and provenance are preserved in a separate source archive, pending source redistribution review.
- 42 selectable definitions: 17 primary families and 25 components. All primary families represented by native models or their supported components. Native catalog and geometry retained.
- resource-stock.mjs maps PZ-MAT-001/002/003 to existing wood/scrap/cloth, PZ-MAT-005 to duct_tape, TOOL_Nail/TOOL_Screw to nail/screw, and records visual aliases for future integration. Binding rope/twine are piece-count rope; meter/fraction conversions from the wearable/survival pack are not implemented. Mixed organizers have no blanket one-item alias. Newly added host item weights are gameplay estimates, not donor mass measurements.

## Placements and transactions
25 workshop rack arrangements (including the original two), 17 site resource rows (A01 3, A06 3, B01 2, C01 2, D01 1, F01 3, G01 3), 8 woodland rows and 7 reachable dry-bank rows, plus the original G01 outdoor firewood, for 58 arrangements. One rural cut log is decorative. Candidate ground positions that fail clearance, terrain or overlap checks are rejected. Existing shelf, clinic and rural container identities are preserved. Physical stock follows authoritative ledger quantities; caps prevent overfilling the fitted display. Pre-existing saved quantities above new caps are retained, not silently destroyed; their display is capped. New item types are seeded once per existing container, including on older saves, without replenishing depleted pre-existing types. Host transactions enforce quantity and capacity. Existing recipes remain authoritative; returning materials to a supported stock node is implemented. Free placement/drop, relocation, construction and per-piece durability are not available in the existing host and are not implemented as fake actions. Clutter appearance does not automatically create inventory. Resource roots are released with site/cell owners. Quantity-only rebuilds and source instancing are used; global cross-node batching is not complete.

## Tests
Baseline 224/224. Final npm test 230/230 (155575 ms), including six new resource-specific tests. All 42 definitions and three native LODs, count bounds, rack fit over supported gameplay quantities, alias uniqueness, capacity, gather/return/craft, persistence/eviction and placement assertions passed. An original utility test expected only two stock visuals; it now asserts the original two and all 25 expanded rack visuals, preserving original checks. Public production build and asset-catalog validation passed before the final small alias/guard/test correction. Build reported 87 converted assets and 210 native payloads. No new runtime GLB imports.

## Playable browser evidence
[Matched before/after views of workshop, rural shed, and woodland](evidence/resources-r01-comparison.jpg). Captures from actual game, same position/yaw per district. Chromium headless software rendering, short eight-frame timing samples during streaming (not a stabilized device benchmark). All six runs had zero reported browser errors and bad asset requests. Scene-level metrics:
| district | build | start ms | p50 ms | p95 ms | draw calls | triangles |
|---|---|---:|---:|---:|---:|---:|
| E | before | 6055 | 100.0 | 583.4 | 264 | 169564 |
| E | after | 10188 | 33.3 | 4716.5 | 330 | 177556 |
| G | before | 29048 | 75.0 | 6366.3 | 267 | 147658 |
| G | after | 17812 | 116.7 | 6233.1 | 278 | 149158 |
| H | before | 3619 | 216.7 | 633.3 | 54 | 72435 |
| H | after | 3091 | 658.3 | 15299.3 | 65 | 73125 |

Reviewed the contact sheet: rack stock is visible, rural shed remains visually sparse at the camera distance, woodland shows streaming differences and limited ground-resource visibility. Timing spikes, especially in woodland and workshop, remain unacceptable for final performance sign-off. Native organizer example: 20 fasteners, 19 draw submissions, 40 instanced entries, 3024 triangles. No claim of improved universal FPS. Browser captures precede the final alias/guard/test correction; final automated suite includes that correction. Full visual review of every support, cold/warm hardware profiling, blueprint roof-on/off overlays, cross-pack loot and performance audit and packs 13–19 remain open. Candidate checkpoint only, no main merge or production deployment.
