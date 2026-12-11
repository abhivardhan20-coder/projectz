# Feature inventory — source versus native survey

[M68 source registry/export](../../authoring/blueprints/forge/world/M68-hillview-world.json) includes nine districts A–I, 14 parcel ID rows, 17 road links and 13 nodes, an east estuary, terrain zones, B courtyard paths and a technical shoreline. [M69 houses](../../authoring/blueprints/forge/world/M69-houses.json), [B plans](../../authoring/blueprints/forge/world/M69-apartments.json) and [civic floors](../../authoring/blueprints/forge/world/M69-civic.json) carry actual factory-native positions, entries and extents.

| Layer | Visible source | Technical correspondence / limits |
|---|---|---|
| Districts/roofs | A homes A01–A06; B01/B02; C01; D01; E01; F01; G house plus G01; H01 woodland; I01 estuary | Runtime codes A–I; names remain stable. G01-HOUSE and G01 separate; H/I are natural areas, not missing building sites. Captured parcel bounds are not source roof vertices. |
| Roads and nodes | Perimeter, branching central arterial, west–east trunk, local residential road, visible approaches | 17-link runtime graph; corners and road-marking types must compare like for like, width 6.5 asphalt + verges/pavement. Printed bands conflict with runtime; centerline coordinates and ancillary paths are different datasets. |
| Land/water | West woodland, cultivated farm, east natural shoreline/croc habitat; no invented lake or bridge | Runtime terrain/environment zones and sampled estuary shoreline; planting and grass subzones usually interpretative, not source-precision polygons. |
| Utilities and public features | Fenced utility, clinic/market/workshop entrances, sidewalks and crossings, seen local signage/markings | Trace asset provenance and actual approach. Do not classify every painted prop as exact immutable position or confirm a drainage network from its section diagram. |

See [discrepancy ledger](MAP_DISCREPANCY_LEDGER.md) for open review items; inventory does not assert missing or extra placement without equivalent boundaries.
