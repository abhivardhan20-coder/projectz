# Hillview asset wave 02

The 13 authored showcase packs are available as native Three.js factories. Their
1,156 catalog entries are revision-qualified configurations, not 1,156 unique
objects placed in the world. The inventory lives under `hillviewWave2` in the
[asset registry](../../game/data/assets/registry.json). The [source manifest](../../game/data/assets/hillview-wave-02-sources.json)
records the original HTML filenames and hashes. The originals remain in the
supplied files; the game does not ship the demo controllers, embedded renderers
or CDN bootstraps.

## What appears in play

- Seeded grass, ground litter, shrubs, woodland trees, conifers, bamboo and
  ground-spreading vegetation dress terrain outside roads and building parcels.
  Tree trunks obstruct walking. These props stream with the active terrain.
- A01's ground-floor front-right bedroom uses the Foundry bed, wardrobe and
  bedside table where the existing layout permits. Their persistent IDs and loot
  remain intact.
- A05's labeled ground-floor study uses the native desk, desk chair and filing
  cabinet. There are no new powered-device interactions.
- The alternate bedrooms, the earlier climbing set and civilian clothing are
  catalogued. The clothing's inspection rig is not the live player model.
  Harvesting and wall-mounted vegetation are not enabled by this integration.

Use `?dressing=off` to compare against the original world dressing. To regenerate
the catalog, run `node tools/asset-wave/build-catalog.mjs`. Run
`npm run validate:assets`, `npm test` and `npm run build:public` to verify a
checkout.
