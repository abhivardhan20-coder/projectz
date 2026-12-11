# Hillview walkability and accessibility map

Use the [technical zoning view](../qa/evidence/phase-03/zoning-technical.svg) and [road graph](ROAD_NETWORK_SPECIFICATION.md) as reference layers, not a certified accessibility overlay.

| Class | Intended treatment |
|---|---|
| Roads, sidewalks, connecting paths | Physical sweeps must confirm pavements, corners, curbs and crossings, including seams across 30 m cells. |
| Building entrances and accessible interiors | Match pad height, actual door anchor and standing width. Preserve intentionally locked or restricted regions. Closed doors block where specified; opening updates collider, not only visuals. |
| Woodland and rural | Keep existing trail, farm-entry and required route envelopes clear. Distinguish natural blocking details from a misplaced obstacle. |
| Riverbank | Preserve intended dry/shallow access; use authoritative [water depth](WATER_BOUNDARY_AND_DEPTH_CONTRACT.md). No inferred bridge or blanket walkability. |
| Boundary and unavailable collision | Block outside authored extent and before readiness; do not add visible walls or pretend all interior assets are present. |

See [route matrix](../qa/WORLD_TRAVERSAL_TEST_MATRIX.md) for measured coverage.
