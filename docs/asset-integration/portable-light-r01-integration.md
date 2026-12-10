# Pack 17 — HVR10 R01 checkpoint

Parent: cffc937332e326a2547bf455775bee17d076f96a. Projectz only. Frozen world geometry unchanged. Original source archive and exact factory hashes are recorded in portable-light-r01-provenance.json.

## Changes
- All 8 original light families, 3 LODs, optics, mechanical channels and battery metadata retained.
- portable-light-state.mjs owns unique serialized lamp records. Legacy flashlight stacks migrate without duplicating quantities. Legacy shared charge applies to the first previously carried lamp; other lamps are assigned full installed cells because no per-instance historical charge exists. AA reuses battery, AAA and D are separate typed consumables. Recharging uses the existing powered E01 workshop charger access and cannot run concurrently with drill charging.
- The existing handheld spotlight is replaced in the playable host by one donor portable pool, three active devices maximum, no extra portable shadow maps. Collision-range policy conservatively shortens rays and radial lights near blockers; not per-pixel shadowing. Models use native emitter axes, hand or camera-head mount and shared kit caches. Stored opaque parts merge by material, with transparent optics kept separate. Existing municipal infrastructure is not duplicated.
- L or Inventory > Portable lighting opens the equipment panel; F toggles the equipped light. Pick up, mount, set power, control compartments and mechanical features, replace typed cells, store, drop and recover. New masses (source does not supply authoritative mass), in source order: 0.16, 0.62, 0.055, 0.18, 0.32, 0.39, 0.75, 0.28 kg. Initial added-stock charge and spare-cell quantities are explicit balance choices. High drain inherits 0.14 percentage points/s, low 0.045, charger 2/s. No extra inventory capacity.
- Actual native supports: A01 original coffee-table flashlight; A02 bedside pocket torch; B01 ground-floor nightstand emergency lantern; C01 records-cabinet emergency lantern; D01 staff table work light; E01 original reserved bench handheld plus work and inspection lights on shelves; F01 service cabinet top heavy-duty; G01 house coffee table headlamp and shed shelf camping lantern. No additions to H/I or unapproved structures. Nine new homes and two reused legacy stock positions. All candidate surfaces pass flat-contact and standing approach checks. No new roads/footprints.
- Tests preserve source triangles under opaque batching, finite LODs, mechanics, typed cell consumption, charge and ownership persistence, pool selection/release and collision clipping. Source factory hashes updated.

## Evidence and limits
New focused tests: 5/5 passed. Existing lighting/wearable/survival tests: 12/12 passed. Public build succeeded (87 cleared converted assets; 210 native payloads). Full suite and night-time Playwright QA were started but the nonpersistent sandbox expired before complete results/captures could be collected. All 14 changed/new code and test files were reconstructed or transferred and matched the original sandbox's Git blob IDs. The final complete full-suite report and live browser screenshots are not available at this checkpoint. No hardware frame time or visual acceptance certification. The first-person player has no rendered third-person head rig; headlamp optic/beam uses camera mounting without drawing the strap across the eyes. All typed replacement and recharge behavior has focused state tests but not completed live D/E/F interaction verification.

## Reproduce
npm run validate:assets
npm run build:public
npm test
node --test tests/hillview-portable-lighting-r01.test.mjs
QA_SITE=A01 node tools/qa/portable-light-r01-browser.cjs [baseline-dist]
Use the browser script at E01, F01, G01-HOUSE and C01 for additional support observations. It requires Playwright Chromium and system libraries. Complete the actual visual and performance gates before release. No main merge or production deployment is authorized by this incomplete checkpoint.
