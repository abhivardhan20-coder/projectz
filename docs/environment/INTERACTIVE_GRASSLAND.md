# Interactive grassland

The production map keeps its authored 100 × 100 logical grid at 3 physical metres
per logical unit. The original Grassland V3 \`TrailField\` now maps its signed bend
and temporary flattening texture across those physical coordinates. Both the
character's movement direction and local radial clearance contribute to the
trail; the donor decay returns it to rest without saving individual blades.
Steps in sufficiently deep water do not leave dry-grass trails.

Existing Wave 02 geometry and materials do the rendering. One instanced batch
adds up to 64 smaller clumps per streamed terrain cell on top of the original
reference-size plants. Seeds are stable, placement excludes roads, plots and
shore, and active camera distance with hysteresis trims the batch. Each batch
shares the production grass geometry, color/depth shader and trail texture.
No demonstration terrain, rig, asset loader, second renderer or animation loop
is used.

The reusable event input accepts up to three additional moving actors. No
extra NPC system is created by this integration. Cutting and persistent
resource changes are not enabled. Only existing botanical visual families are
drawn; shader distance presets affect density, not collider or save state.
