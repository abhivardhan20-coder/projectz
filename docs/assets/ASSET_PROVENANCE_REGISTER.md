# Asset provenance register (P01-006)

[Production manifest](ASSET_PRODUCTION_MANIFEST.json) · [Base catalog](ASSET_CATALOG.md) · [existing rights](ASSET_LICENSE_STATUS.md). Source names with archive member syntax are provenance, not a playable URL. Never reinterpret explicit rights for one hash or supplied UI asset as clearance for unrelated legacy materials.

| Scope | Authoritative record and evidence | Permitted interpretation |
|---|---|---|
| 87 native converted representations | [Public registry](../../game/data/public-native-registry.json), [rights hashes](../../game/data/assets/public-rights.json), [before-clearance conversion snapshot](../../game/data/native-assets.json), [notices](../../references/notices) | Allowlisted exact descriptors/payloads, not 87 deployed placements. Historical pending rights in conversion catalog remain historical where the exact public hash is approved. |
| 53 catalog families/29 source packages | [Read-only registry](../../game/data/assets/registry.json), [factory sources](../../game/data/factory-sources.json), [archive index](../migration/ARCHIVE_INVENTORY.md) | Preserve sources including archived GLB member references. Presence/owner clearance, geometry correctness and live activation are separate. Exact named file absent in tree may still be an archived source; fetch and verify before new use. |
| Wave 02 and alternatives | [Source manifests](../../game/data/assets/hillview-wave-02-sources.json), [placement notes](HILLVIEW_WAVE_02.md) | Collection runtime state applies only to selected mounted variants and exact source revision; keep alternate versions and do not overwrite with a branch donor. |
| Oak | [Catalog](../../game/data/assets/oak-kitchen-catalog.json), [recovery notes](../asset-integration/oak-kitchen-source-recovery.md) | Per-source attestation and QA mounting do not create ordinary public activation or close browser interaction acceptance. |
| Forge | [Tracker](../../game/data/assets/production-tracker.json), [ledger](PRODUCTION_LEDGER.md), [authoring](../../authoring/blueprints/forge) | A model implementation or functional QA checkpoint is not evidence of registered public gameplay. Need source/rights/placement evidence before promotion. |
| Official UI | [Title](../../game/data/assets/public-ui.json), [menu](../../game/data/assets/public-menu-ui.json), [enter](../../game/data/assets/public-world-loading-ui.json), [Continue](../../game/data/assets/public-continue-loading-ui.json), [archive](../../authoring/ui), [integration](../qa/CINEMATIC_UI_INTEGRATION.md) | Exact source parts are reconstructable, review derivatives separately, identify where actual game capture replaced visual concept; archive standalone concept art, don't bundle its PNG. |

Validated with 16/16 existing source checks. Add exact original path/member, whole-file SHA, material/animation origins, author/license/permission basis and original notices. Record each derivative recipe/hash and its mount/registry path and cleanup ownership. Mark no usable evidence as unknown instead of borrowing provenance from a similarly named asset. Keep hold reason/date when rights are pending or version conflicts unresolved.

## Phase 04 checked inventory

See the [hash and path evidence](../qa/evidence/phase-04/inventory-evidence.json) and [version register](ASSET_VERSION_REGISTER.md) for the reviewed source rows. The audit matches exact public native descriptor bytes. This evidence neither turns an unresolved original reference into a usable source nor grants rights or approval.
