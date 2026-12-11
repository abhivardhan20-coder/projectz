# Hillview asset wave 02

The 13 authored showcase packs are available as native Three.js factories. Their
1,156 catalog entries are revision-qualified configurations, not 1,156 unique
objects placed in the world. The inventory lives under `hillviewWave2` in the
[asset registry](../../game/data/assets/registry.json). The [source manifest](../../game/data/assets/hillview-wave-02-sources.json)
records the original HTML filenames and hashes. The originals remain in the
supplied files; the game does not ship the demo controllers, embedded renderers
or CDN bootstraps.

## What appears in play

- Seeded grass, natural ground clutter, shrubs, woodland trees, conifers, bamboo and ground-spreading vegetation dress the canonical 300 m world. Ground clutter now uses habitat-aware, surface-normal-aligned chunk instances, reserved paths/town/loot footprints and independent boulder/log collision. Small debris and fungi do not block walking. Existing stone and wood ledgers remain authoritative; compatible native donor projections can replace their visuals without duplicate loot. No demo terrain or second resource ledger is used.
- A01's ground-floor front-right bedroom retains its existing Foundry furnishings. Other authored house bedrooms may use Foundry beds, wardrobes, bedside assemblies and dressers only if the complete candidate fits the original collision envelope and orientation. Persistent IDs, loot and apartment furnishing ownership remain intact. K controls register only at connected, free approaches; unsupported placements retain the existing fixture. The full bedroom integration CI and visual review are release gates.
- The native desk, chair and filing cabinet remain confined to authored study rooms, including A05's ground-floor study. The office adapter uses reachable placements, native desktop sockets, individual drawer controls (K), gated filing-cabinet loot and town-power-driven workstation controls. Acceptance on the integration branch is pending the full world and public-build checks.
- The historical Bedroom Lab is catalogued for inspection and regression only. Its former third visual-selection slot now uses the Realistic R2 candidate, subject to the same collision-preserving fit gate. Existing Foundry assignments and persistent furnishing IDs remain intact. The other alternate bedrooms, earlier climbing set and civilian clothing are catalogued. Clothing R01 uses a checked legacy 19-joint inverse-bind contract for inspection and the existing native infected outfits. The first-person player has no Adventurer mesh, bone hierarchy or animation clips on this branch; player clothing and inventory integration remain blocked, not silently emulated.
- Climbing R02 uses fit-checked native host charts for selected exterior walls, compatible corners, privacy fences, balcony edges, real woodland trunks and groundcover anchors. Its seeded graph stays revision-qualified; equipped garden shears can trim a reachable side branch (G). LOD, seasonal color/leaf changes and GPU wind are presentation-only. No new harvestable item, demo fixture or R01 graph migration is introduced. Unsafe/unverified candidates remain catalog references. R01 is preserved byte-identically and all 80 historical IDs remain available via the shared wave library. Its original viewer JSON can be wrapped and restored with `restoreClimbing` without changing revision, seed, anchor, host or pruned node history. This is not an R01-to-R02 or viewer-to-gameplay migration; R02 retains exclusive default host placement.

- Shrubs R02 preserves all 120 native configurations, uses chunk-instanced garden/woodland vegetation and fit-checked boundary modules, and shares the G garden-shears action with climbing plants. Small foliage stays passable. The native berry visuals are decorative: Hillview has no approved berry item or harvest ledger; the canned-fruit item is not reused. Cut and trampled plants recover by saved simulation time.

Use `?dressing=off` to compare against the original world dressing. To regenerate
the catalog, run `node tools/asset-wave/build-catalog.mjs`. Run
`npm run validate:assets`, `npm test` and `npm run build:public` to verify a
checkout.
