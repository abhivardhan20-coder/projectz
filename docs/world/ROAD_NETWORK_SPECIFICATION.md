# Hillview road network specification

P03-004 technical baseline, `8dbdee1`, 2026-12-11 UTC. [Layout](../../game/src/world/layout.mjs) owns IDs, endpoint coordinates and section. The [modular adapter](../../game/src/world/modular-roads.mjs) fits native meshes, height and ports to that graph; donor dimensions do not replace it.

| Network | Existing links |
|---|---|
| Northern loop | NW–NT, NT–NE |
| Western loop | NW–WR, WR–WM, WM–SW |
| Southern loop | SW–ST, ST–SE |
| Eastern loop | NE–EM, EM–SE |
| North–south arterial | NR–NT, NT–MR, MR–MID, MID–ST, ST–SR |
| East–west links | WM–MID, MID–EM, WR–MR |

The 17 edges connect 13 nodes, including boundary ends NR and SR. Native corridor section is **12.5 m**: 6.5 m asphalt plus 1 m verge and 2 m sidewalk each side. Native curb support is queried through the road adapter. Markings, potholes, covers and drain visuals from the [road integration](../environment/MODULAR_ROAD_INTEGRATION.md) are dressing, not graph topology.

A fitted module must not add an edge, shift its centreline, change corridor width or create a traversable exit past world bounds. The raster screening [does not clear image parity](../qa/ROAD_NETWORK_PARITY_REPORT.md).
