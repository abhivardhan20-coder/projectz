# Simulation compatibility

| Feature | Actual integration |
|---|---|
| V100 CPU wave core and sampler | Lazy-loaded for the existing east estuary; bounded domains, displaced surface, velocity and dry-bank checks |
| V100 sediment, controls and batch experiments | The original core and authoring tools remain available; full-tile sediment coloring and live structure controls are not enabled across Hillview |
| Gameplay water interactions | Wading, swimming, current drift and shared stamina on the existing first-person controller |
| Graphics | One native renderer, depth/shore tint, foam and pooled splash; no second shader simulation authority |
| Flooding/drainage | Conservative hydraulic solver and testable local adapters; no new town-wide drain network or street-flooding events |
| Object buoyancy | Tested reusable adapter; no production floating-debris entities |
| Grass V3, tree, pine, bamboo | Native vegetation sourced from Wave 02, interacting through reviewed mechanics from the labs; seeded placement, wind and elastic recovery |
| Production mannequin, vehicle rig, boats | Not imported |
| Save migration | Existing version-1 records without water continue to load; optional nested version-1 environment data |
| Renderer and asset dependencies | Same repository Three.js r170; no production CDN import, GLB or second renderer from this wave |
