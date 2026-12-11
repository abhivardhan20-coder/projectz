# Hillview world bible

[Canonical coordinates/source](CANONICAL_MAP_SPECIFICATION.md) · [districts](DISTRICT_SPECIFICATIONS.md) · [placement](WORLD_PLACEMENT_MANIFEST.md) · [parity plan](../qa/MAP_PARITY_ACCEPTANCE_PLAN.md).

## Spatial storytelling and priorities

Keep the intimate nine-district neighborhood and existing time/weather cadence. Residential homes anchor a repeated loop; common paths make apartment/clinic/market/workshop/utilities choices legible. Rural cultivation gives a transition from built streets, woodland provides obscured but navigable travel and the estuary gives an exposed dangerous edge. Proposed storytelling dressing must not alter an approved footprint, path, interaction socket or state ledger.

## Infrastructure rules

Use authored links/intersections and exact masks from [modular roads](../../game/src/world/modular-roads.mjs), [traffic dressing](../../game/src/world/traffic-dressing.mjs), [utilities](../../game/src/world/utility-props.mjs), [waste](../../game/src/world/waste-layout.mjs) and [yard dressing](../../game/src/world/yard-landscape.mjs). Mark roads versus pedestrian access independently. Keep signs, streetlights, crossings, waste/furniture, fences and service equipment away from protected approach corridors unless their own verified collider/interaction is intended. Preserve public and service sides of D01 and F01 gate clearance. Road and plot drainage geometry is not evidence of a linked flood system; identify authored inlets and test a network only in a later scoped phase. Working power, permitted gates and persistent service interactions need separate tests.

## Ecology and ground use

Use [terrain regions](../../game/src/world/terrain-regions.mjs) and [terrain dressing](../../game/src/world/hillview-terrain-dressing.mjs), not random whole-map scatter. H woodland is the primary forest belt; use actual terrain zoning to place native woodland/conifers, bamboo and grass, then shade shrubs and climbing vegetation against legitimate host surfaces. G cultivated zones and pens are not wild scatter. I reeds/shore clutter belong on valid depth/grade and habitats; crocodile stays in its authored estuary habitat, hens around G01. Clutter, rocks, loose branches and vegetation must avoid tagged roads, sidewalks where continuity is required, door swings, stairs, valid water exits, foundations and fenced gates. Keep the approved close silhouettes, shade and interaction; tune density with readable travel corridors, collision checks and seeded replay. Do not invent population numbers or expand habitats as part of documentation.

## Traversal

Keep A01 front door and safe approach, B01/B02 court/entries/stair flights, clinic public/staff entrances, D01 public/loading routes, F01 gate and G01 farm access continuously walkable. Keep the legal estuary entry and exit distinct from deep water/hazard. Use [navigation](../../game/src/player/navigation.mjs) and [water locomotion](../../game/src/player/water-locomotion.mjs) for real collision and supported cross-sections, not visual maps only. Evaluate slopes, stair risers, clearance, threshold height, stance and neighboring collision through player paths. Store world ownership and stream IDs so crossing a seam cannot reset actor/door/stock or strand an interior. Evidence/uncertainty by site lives in M69 rather than by inference from concept photos.
