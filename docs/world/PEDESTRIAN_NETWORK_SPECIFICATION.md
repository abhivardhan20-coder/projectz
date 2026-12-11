# Hillview pedestrian network specification

Street pavements follow the [technical road network](ROAD_NETWORK_SPECIFICATION.md) and use its concrete support surfaces. [District B exterior](../../game/src/world/district-b-exterior.mjs) owns its court, paths and shared parking. [Layout](../../game/src/world/layout.mjs) records approach bearings (S/N, opposing apartment E/W, G01 W); these are not surveyed door points or proof of a collision-safe route.

| Layer | Acceptance rule |
|---|---|
| Arterial and loop | Walk each required connector at standing player clearance, including junctions, curbs and driveways. |
| Residential and public sites | Reach the threshold from the existing approach and cross it without clipping. Check both apartment paths independently and distinguish market public and service access. |
| Utility, rural and shore | Verify existing gates and intended paths; do not infer full public access or add crossings based on the water envelope. |
| Markings | Retain authored crossings and stop bars where mounted; do not infer a new path or traffic logic from a marking alone. |

No new footpath registry: road section, local site paths and collision retain their existing owners. A surveyed pedestrian graph and actual walk of every intended connection remain pending.
