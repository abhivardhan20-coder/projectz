# Known limits
- Oak kitchen contains a single bundled showroom module, with embedded glTF tooling references but no independent model exports recovered from checkpoint 002. The showroom is indexed, not registered as a native kitchen kit.
- Medical and food-equipment sources are available for downstream integration, not new gameplay placements.
- Model, animation, appearance, rig and collision acceptance are separate from file validation. Not every representation or historical variant was visually inspected.
- Catalog inspection is developer-only. No deployment or change to the live Vercel preview is part of this migration.

Converted furnishings are opt-in via `?nativeFurnishings=on`. The first
converted-enabled software WebGL smoke did not meet the door traversal
movement gate. Default play keeps the previous procedural furnishings while
that optional path is profiled.
