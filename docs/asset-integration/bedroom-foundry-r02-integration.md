# Bedroom Foundry R02 integration

The exact 709,059-byte donor is archived and its native generator is unchanged. Foundry, Realistic R2 and historical Lab retain separate revision-qualified catalog IDs. The previous native comparison ran on pinned Three.js r170 ([run 48769663398](https://github.com/abhivardhan20-coder/projectz/actions/runs/48769663398)).

| LOD | Foundry triangles | Realistic R2 triangles | Foundry visible meshes | Realistic R2 visible meshes |
|---|---:|---:|---:|---:|
| 0 | 283896 | 293352 | 359 | 309 |
| 1 | 71436 | 109308 | 294 | 309 |
| 2 | 25616 | 56528 | 294 | 309 |

The measured reduction at LOD2 is 54.7%; these are native geometry counts, not GPU FPS. Foundry is the preferred interactive residential candidate because it has explicit bed assemblies and independent synchronous moving components compatible with the existing host furniture controller. R2 remains available as an alternate fit-checked visual candidate; historical Lab remains inspection-only. All 12 families are catalogued, with 72 individual configurations tested by the comparison. The family-totals report records geometric trade-offs by category; no across-the-board close-up visual superiority is assumed.

## Selection and placement
- A01 original native bed, wardrobe and bedside transforms and loot IDs remain unchanged.
- Other house bedrooms try a room-purpose-appropriate double/single bed, wardrobe, bedside assembly and dresser. Use the existing fixture envelope, orientation and floor. Minimum uniform scale 0.85; reject excessively underfilled horizontal envelopes. Fit the lamp and cable on the original authored socket; if the complete assembly does not fit, preserve the original bedside. No independent room-shell placement or new apartment controller.
- Mattress, pillow and blanket are integrated in the donor bed modes; standalone bedding, mirrors, desks, chairs and unsupported lamp variants remain catalog references unless an appropriate existing placement is verified. Apartment ownership, survival rest key and loot ledger are not replaced.
- The same furnishing controller handles drawers and doors plus town-powered lamp intent; only connected clear approaches register a control. No inventory reseeding or mandatory new loot gate. Persist the optional bedroom site snapshot separately from the existing office snapshot; no changes to old container IDs.
- Moving parts retain independent native meshes; material pool and site leases are shared, existing room fit and streaming lifecycle remain authoritative.

## Validation
The prior release-hardening regression was reproduced in run 48769663398: 472/473 passed; the failing assertion hard-coded 16 mandatory provenance checks after two new verifiers were added. The test now pins all required names, checks uniqueness, verifies all missing gates are reported and accepts additional mandatory checks. No verifier is removed.

Run all branch CI tests, provenance and asset validators, public build/audit, and browser comparison. Renderer measurements and screenshot review are separate from native geometry counts. Full acceptance remains pending until the latest run completes. No main changes or deployment.
