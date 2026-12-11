# Resource assets

The [existing item definitions](../../game/src/gameplay/survival-state.mjs) and [resource adapter](../../game/src/world/resource-world.mjs) govern sources, counts and roles. Use existing material bundles and native crop/packaging models where a gameplay ID exists. Do not add a harvested object or construction category based on a donor lab alone. Reusable bottle states retain their instance identity at zero, whereas discarded final food packaging is not a new pickup unless approved. Validate the same resource through streaming, depleted state and existing save slots.
