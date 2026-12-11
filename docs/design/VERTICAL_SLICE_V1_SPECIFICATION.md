# Hillview Vertical Slice V1.0

**Scope requested by owner; route, balance and implementation choices proposed pending owner review.** [GDD](GAME_DESIGN_DOCUMENT.md) · [requirements](GAMEPLAY_SYSTEMS_SPECIFICATION.md) · [world](HILLVIEW_WORLD_BIBLE.md) · [acceptance plan](../qa/VERTICAL_SLICE_ACCEPTANCE_PLAN.md). A separate slice world is prohibited: test within the authored 300 × 300 m Hillview.

## One repeatable player journey

| Step | Player experience and candidate location | Dependencies / current gap |
|---|---|---|
| VS-01 | Launch public-like build from a fresh browser context, use New Game and reach native 1920×1080; spawn supported at A01. | GFX-01…04, GP-01; no 2D or fake first frame. |
| VS-02 | Leave the starting area, walk the genuine residential path, then enter a furnished A01 house through a real door. | Approved blueprint/entry, collision, stock layout and normal player controls. |
| VS-03 | Search approved storage, collect food/water/medical plus an approved garment and backpack, equip both, transfer an item and check load. | GP-04/12/13/14; garment and fit/equip are open, not substituted by a viewer; don't seed items artificially in final run. |
| VS-04 | Eat, drink and apply medical supplies to a relevant need; show observed state changes. | GP-05/06; lawful gameplay state/hazard, not use of medical action that changed nothing. |
| VS-05 | On the residential-to-connector route encounter an authored infected; choose a safe escape or defend with supported basic combat; observe injury/recovery honestly. | GP-07/17, preserved actor state; exact deterministic actor/location and alternate legal outcome to be pinned before acceptance. |
| VS-06 | Walk authored connections into H woodland, then follow existing roads to an approved I shoreline approach and return. Use a safe land/safe shallow route; don't require deep crossing or crocodile attack. | GP-01/03/18, navigation/survey. Candidate nodes WM–MID–EM, verified approaches required before recording. |
| VS-07 | Harvest one supported resource reachable along the approved path and craft one legal useful recipe with actual inputs, e.g. bandage via approved cloth stock if the selected source supports it. | GP-14/15, source accessibility and recipe compatibility; confirm exact resource/recipe before pinning route. |
| VS-08 | Return to known A01 shelter, close/restore door as appropriate, rest and recover; save manually once. | GP-07/19/23 and confirmed durable save notice. |
| VS-09 | Fully close the browser. Reopen the same origin with the same disposable persistent profile, Continue, and verify position, vitals, equipped IDs, consumption/recipe deltas and door/loot/actor state match intended save. | Records correct; unrelated changes from another origin or a QA seeded reload do not substitute. |

Technical instrumentation can log state but must not teleport, mutate or bypass in the final journey. Coverage can use multiple replay fixtures for failures and difficulty controls; a collection of isolated snapshots cannot substitute for the uninterrupted sequence. Read [placement](WORLD_PLACEMENT_MANIFEST.md) and [catalog](../assets/ASSET_CATALOG.md), retain approved objects and settle the source, garment, encounter/camera and rest target with the owner before implementation acceptance.
