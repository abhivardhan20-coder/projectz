# Map discrepancy ledger

| ID | Risk / layer | Evidence and action |
|---|---|---|
| MAP-D01 | Critical — map interpretation | Printed X=48–51 and Z=47–50 vs runtime X=51.3, Z=53. These are bands vs centers, not directly interchangeable. Owner must confirm reference priority. No topology edits. |
| MAP-D02 | High — junction registration | Five visual control picks under the existing affine frame show ~6–17 m divergence. Copy the registration and enumerate independently matched line and junction anchors; review possible drawing distortion and symbol ambiguity. Do not infer corrected node coordinates. |
| MAP-D03 | High — roof versus footprint | [Historical sample](../assets/forge-world-raster-check.md) compares roof centers with broad mounted AABBs. Architectural projections, lot outskirts and overhangs are non-equivalent. Derive ground-footprint/entry overlays before judging offsets. |
| MAP-D04 | High — water precision | Raster water blend and runtime sampled curved shoreline differ in semantics; owner must approve the survey boundary interpretation. No flood/drain or river relocation. |
| MAP-D05 | Medium — environmental zoning | Source depicts broad vegetation, cultivated land, infrastructure. Exact scattered positions are not approved source surveys. Preserve eligibility and exclusions; distinguish per-site test and zone membership. |
| MAP-D06 | High — route/visual evidence | Complete orthographic/roof-removed and every intended eye-level route not demonstrated by current screening. Separate camera, support and asset readiness; don't mark pass from SVG. |

Severity is a review requirement, not diagnosis that all noted features are defective. Engineering coordinate and collision corrections can be scoped only if independent of unresolved geography.
