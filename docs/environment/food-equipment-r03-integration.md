# Native food packaging and survival equipment R03 — Pack 15

Parent: 7653fbdbeaa1eb72dba1f9f210b0742e556b36e5 (Pack 14). The blueprint and site transforms are unchanged.

## Source and ownership
The supplied HTML (upload suffix (1)) contains 19 lexical source modules and 48 definitions (12 food; 20 standalone equipment, one replaceable cartridge and 15 components/accessories). The existing native factory is an exact byte-for-byte extraction, including original indexed RGB label art. See authoring/food-equipment-r03/provenance.json and catalog.json. Original HTML, native module and original blueprint are retained in the delivered source archive; raw source redistribution review is pending. No viewer, GLB or separate renderer was introduced.

Nine existing food inventory IDs map to native food; unsupported definitions remain cosmetic/catalog-only. AA batteries map to the existing battery ID; resource/workshop rope and tape retain their existing world ownership. No additional unsupported equipment functionality is claimed. New pantry assortments seed only missing ledgers; no old stock is replenished or silently migrated. Fresh fridge seeds omit canned beans. Existing saved fridge contents are retained.

## Placement
D01: 927 of 5807 existing stock rows meet exact source dimensions (beans and tomatoes; shelf, ambient backroom/receiving and checkout slots). Larger R03 jam, pickle and vegetable variants cannot fit their existing slot envelopes and retain their original representations. No duplicate stock or added colliders. Sector-scoped shared templates, material merge, compact instance counts, synchronized stock masks and near/medium source LODs; existing distant shelf representation remains. New household props use measured support raycasts; resident apartment floor groups own and release their props.

Tested additional placements: A01 6, A02 4, A03 5, A04 4, A05 5, A06 4, G01-HOUSE 8, B01 ground 6, B02 ground 3, E01 3, G01 shed 4. All 12 food models occur across the test sites, including clearly cosmetic sardines, sauce and preserve container. C01 separately checked: one cosmetic emergency blanket on lower shelf of existing sealed-stock-cart, no errors (headless geometry probe). F01 existing equipment/resource visuals retained; H01 no approved new drop anchor. No unsupported equip/condition/safety/recipe/decay mechanics added. Whole-unit successful consume triggers native opened/empty packaging visual on the existing camera.

## Verification
- npm run build:public: passed, 87 cleared converted assets and 210 native payloads.
- npm run validate:assets: passed, 29 packages, 53 catalog entries, 87 native IDs.
- npm test: 245/245 pass, zero failures, duration 62967.6 ms.
- Four dedicated tests: 144 model/LOD combinations; source closure/quantity states and ownership; 927 exact-fit slots and synchronized masks, transfer and save round-trip; residential/service support and apartment floor eviction; native consumed packaging feedback.
- Live browser: tools/qa/food-r03-browser.cjs /tmp/food-baseline-dist, Chromium SwiftShader, 800x450, quality low, clear weather, infected off, dressing off. Four same-position before/after captures (D01 and A01) passed with zero page/console errors or failed requests. D01 live UI take one tomato can, consume one, save, reload, search same ledger: 27 -> 26; carried item absent after consume. Comparison sheet: docs/environment/evidence/food-r03-gameplay.jpg.
- D01 after diagnostic: 311 active replacement slots, 16 batches, 136956 submitted replacement triangles, 3 shared texture maps, estimated RGBA8+mips 1327106 bytes (~1.27 MiB). Isolated high-detail test: 326 active slots, 20 batches, 212136 replacement triangles, same estimate. These estimates exclude unrelated textures and GPU allocation overhead.

| Live sample | Before | After |
| --- | ---: | ---: |
| D01 startup ms | 10457 | 8602 |
| D01 median frame ms | 566.7 | 50.0 |
| D01 P95 ms | 866.6 | 1533.3 |
| D01 whole scene calls | 224 | 226 |
| D01 whole scene triangles | 269064 | 383420 |
| D01 renderer texture count | 137 | 146 |
| A01 startup ms | 2128 | 2035 |
| A01 median frame ms | 116.7 | 116.8 |
| A01 P95 ms | 366.7 | 616.6 |
| A01 whole scene calls | 199 | 208 |
| A01 whole scene triangles | 73750 | 79258 |
| A01 renderer texture count | 59 | 62 |

Only short software-rendered frame samples; startup and streaming/cache effects mean these are not sustained hardware performance results. P95 worsened in both locations; no universal performance improvement claimed. Dense aisle and kitchen context captured, but a dedicated close-range label readability review, full district eye-level review, individual equipped unsupported variants and sustained hardware GPU profiling remain open. Source art retained and geometry/state verified, not a claim that every source asset is a gameplay item. No main merge or production deployment; combined 19-pack audit pending.
