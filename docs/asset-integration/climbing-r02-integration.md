# Climbing Vegetation R02 integration

## Provenance and revision boundary
The byte-identical 60,880-byte original is archived in `authoring/hillview-wave-02/climbing-r02/source/PZ_Climbing_Vegetation_R02(2).html`, SHA-256 `bd676ad68bad4d047a985b08fc4ebe958018f263031e982636fe9dde6dca0651`. All 35,739 characters of the original native generator remain identical. Only exports and a separate host adapter were added; the viewer, demo hosts, stress fixture and CDN bootstraps are authoring-only. R01 remains separately registered; no unsafe node-ID migration.

## Native host binding
- Selected house rear/side solid wall spans derive from the existing collision and rendered brick/siding recipes, excluding front entry, rough openings and frame margins. Candidate corner wraps resolve both actual face planes; decline any incomplete support. A02/A04/A05/A06/G01-HOUSE are selective test/placement sites, not a new abandonment classification. A01, clinic, workshop, utilities and market entry areas are unchanged.
- B02 short trailing candidates resolve existing high-floor balcony slab geometry; they stay outside the ledge, away from the walking surface and lower balcony.
- Privacy fence candidates resolve the actual rendered fence face with ray samples; pickets, gates and alpha-cutout chain link are excluded.
- Woodland tree ivy projects onto triangles of the actual native trunk tube at the tree's streamed LOD; no constant-radius demo cylinder. The existing vegetation plan owns the tree. Groundcover uses existing seeded anchors projected against the canonical heightfield, protected paths, natural clutter and resource reservations.
- All four summer geometry LODs must fit the same support before activation. Seasonal variants remove leaves or change their material state without reassigning plant identity. No arbitrary coordinates, no second vegetation population, no new collision or loot system. Unsafe variants are declined, not forced into the map. Separate host types may remain unsupported if no candidate passes.

## Interaction and performance
The native world-stream owner retires each plant before its site/tile support disappears. The shared R02 renderer uses original stem/leaf buffers and donor textures, one mesh per material part (no per-leaf objects), shared color/depth material and texture caches, immutable geometry leases with count and byte limits, a single GPU wind clock, and one budgeted host build/LOD refresh per existing vegetation tick. User quality affects only presentation. Seasons are deterministic 90-game-day intervals; save time selects the same season after reload.

G trims a visible reachable side branch only with the existing equipped `tool_shears`. Reach/line-of-sight checks use existing navigation. Root stems are protected. Side cuts use source pruning, regenerate deterministically from the original recipe and canonicalize ancestor/descendant cuts. Store only revision-2 branch IDs under `world.climbingR02` with variant, seed, stage, condition, host and support signature. A missing/mismatched support does not erase old saved cuts; R01 JSON is rejected. No new tool stats or inventory rewards.

## Original catalog audit
Local Node audit of all 80 variants, 7 families, all four seasons at all four LODs (1,280 buffer configurations): valid indices and attributes. Original donor pruning round-tripped for all 54 variants containing side branches.

| LOD (summer catalog) | Triangles | Vertices | Material parts |
|---|---:|---:|---:|
| 0 | 2024296 | 1762301 | 204 |
| 1 | 545656 | 519906 | 204 |
| 2 | 104288 | 108822 | 198 |
| 3 | 29058 | 39744 | 192 |

98.6% fewer catalog triangles from LOD0 to LOD3. These are catalog totals, not actual in-game FPS. The dedicated regression job records selected support IDs and pruning results; the browser job renders real streamed native Hillview hosts close and distant using public runtime, recording renderer.info and software render wall times. Final results must be checked from Actions, not inferred from the existence of the tests.

## Validation
Run `node --test tests/climbing-r02-integration.test.mjs tests/hillview-interactive-vegetation.test.mjs tests/hillview-wave.test.mjs tests/terrain-dressing-lifecycle.test.mjs tests/save-store.test.mjs`, full npm test, asset/provenance checks, public build and public audit. Review browser evidence and actual unsupported support decisions before release. No main changes/deployment. Prior ground clutter renderer comparison is corrected to use identical frustum-culling conditions only in the isolated equal-workload benchmark; exact triangle equality and playable host measurements remain.
