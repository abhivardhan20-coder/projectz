# Pack 16 — wearable storage R05 integration checkpoint

Parent: 407fac65a8b74ad69881ebfde614b5cfeda4dcd7 (Pack 15). Scope is projectz only. No main merge or production deploy. Original blueprint, structures, roads and footprint data unchanged.

## Source and implementation
The exact uploaded HTML matches the prior source factory. See wearable-r05-provenance.json and tools/extraction/check-wearable-r05-source.mjs. Runtime subtracts 57,274 bytes of duplicate equipment-preview code, retaining the eight native bag families and their source state, geometry, materials, sockets, LOD and motion. Shared Pack 15 rope equipment factory is used where available. No GLB runtime loader or preview mannequin.
- wearable-state.mjs: persistent, unique shell ownership; one equipped wearable; host kg limit; rope reservation, detach and recover; original belt pouch identities; validation of saved records.
- wearable-layout.mjs: native support/clearance search, eleven sparse positions in A01, A02, A04, A05, B01, B02, C01, E01, F01, G01-HOUSE and G01; no unapproved D/H/I spawns. A01 is in the bedroom, not a free starting item.
- wearable-world.mjs: streamed near/distant visuals, shared geometry/material template kit, material batches, source pixel-based LOD, safe dry-floor drop and recovery, first-person hand mount, host rig adapter; one existing infected actor can have a non-lootable cosmetic rear backpack (not another spawned actor).
- game.mjs: B key or Inventory > Wearable storage, pick up, mount, open/close, compression, pouch/rope operations and drop. No extra compartment capacity or invented items. Flat inventory and existing 16 kg limit remain authoritative.
- Source has no authoritative mass data; new explicit empty-shell tuning masses are 0.35, 0.50, 1.10, 1.70, 0.65, 0.45, 0.20 and 0.50 kg for the eight donor families in source order. These values are balance choices, not measured donor masses.
- Corrected existing home-furnishing collision list to exclude absent colliders from decorative records; drop search tests several distances and headings and requires a reachable return path.

## Tests
Full regression suite: 248 passed, zero failed (before final narrow collision/drop fix); final focused tests: 3 passed after both fixes. Public build passed, 87 cleared converted assets and 210 native payloads. Asset registry validation passed, 29 packages, 53 catalog entries and 87 native IDs.
All eight families tested across all allowed mounts plus stored state and LOD0–2 with actual named bone rig transforms; source opening/closing, carry sample finiteness, capacity checks, ownership, rope/pouch conservation, support and floor approach checks. This is not a comprehensive animated-body clipping test.
Actual browser A01: take, hand mount, open/close, drop, recover, rear mount, save and reload passed in final run; E01 and C01 live Take prompts passed in earlier run. No page errors or failed requests in those passing runs. Earlier A01 tests uncovered absent-collider errors and inaccessible drop locations; both corrected and the final A01 sequence passed.

## Limited performance sampling
1000x700 Chromium SwiftShader, low quality, clear weather, infected and dressing off. Twelve animation-frame intervals per sample, highly variable software-rendered frame times. E01 and C01 samples preceded final A01-only fixes; whole-scene values vary with streaming and must not be interpreted as isolated bag rendering cost.
| Site | Startup before/after ms | Frame median before/after ms | P95 before/after ms | Calls before/after |
| --- | --- | --- | --- | --- |
| A01 | 2172 / 1164 | 500 / 433.4 | 916.7 / 916.7 | 147 / 147 |
| C01 | 828 / 986 | 100.1 / 133.3 | 266.7 / 250 | 185 / 63 |
| E01 | 4097 / 6403 | 83.2 / 316.6 | 283.3 / 1766.7 | 28 / 28 |

Evidence: wearable-r05-browser-captures.jpg contains actual playable captures (not renders from the donor viewer). C01 floor bag is visible. The A01 and E01 angles are occluded; not a visual-placement certification. A01 hand capture only partially shows the bag. The browser checks confirm active instance/interaction, not visibility from every angle.

## Open acceptance gates
No player third-person body/IK exists in the current host, so non-hand player mounts are persisted equipment selections without a rendered player body. No authoritative volumetric/nested compartment inventory exists; shells are empty, compression/zip states are real visual controls, not pretend storage. Existing infected actor adapter tested for mount transforms, not live animated clipping certification. Full animation/outfit clipping review and improved A01/E01 camera inspection remain open. Hardware GPU performance and final combined 19-pack blueprint overlay/audit are pending. Pack 16 is a functional partial checkpoint, not a release certification.
