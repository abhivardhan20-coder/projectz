# F30 R01 · Commercial vehicles

[Blueprint](../../authoring/blueprints/forge/vehicles/F30-commercial-r01.png) ·
[Modeling notes](../../authoring/blueprints/forge/vehicles/F30-modeling.md) ·
[Studio](../../asset-gallery/forge/f30.html) ·
[Browser evidence](../../authoring/blueprints/forge/vehicles/f30-evidence/browser-report.json)

- **PZ-VEH-DELIVERY-001:** 5.30 × 1.98 × 2.65 m nominal excluding mirrors
  (3.28 m wheelbase). The passenger-side cargo leaf clears the weather seal
  before sliding onto an external rail. Independent split rear leaves reveal
  the loading floor and driver-side shelving.
- **PZ-VEH-UTILITY-001:** 3.65 × 1.60 × 1.96 m nominal excluding mirrors
  (2.24 m wheelbase). Two-seat cab, separate drop-side tray, flat loading gates
  and a hollow transverse tool chest with lifting lid.
- Both platforms use real cubature, real door openings, geometry-based low
  LOD, rigid material batches, wheel steering and spin, visual lights and
  wipers. Stable IDs and separate save records prevent cross-type restores.
  `createCommercialCargo(THREE,type)` exposes the optional loads as a separate
  native group. On the van the shelf and parcels are removable as one assembly.

Run `node --test tests/forge-f30.test.mjs`. Serve the repo and open
`/asset-gallery/forge/f30.html`, or build one offline HTML with
`node tools/build/build-f30-offline.mjs Commercial-Vehicles.html /path/to/esbuild`.
The offline file embeds the vendored renderer and real mesh renders; photos
are immediately available even with JavaScript or WebGL disabled. Browser
QA is in `tools/qa/forge-f30.cjs`; set `PZ_F30_OFFLINE` to exercise the exact
downloadable file. Using standard vendored Three.js r170. No network dependency.

Reported performance is Chromium/SwiftShader for these two studios only.
No statement of target-hardware performance, photoreal fidelity, drivable
physics, physical cargo constraints, saved-game placement or deployment.

On the tested build at a fixed 1000 × 650 drawing buffer, the van rendered
46,142 / 33,702 / 11,320 triangles across LOD 0 / 1 / 2. The utility truck
rendered 31,976 / 26,208 / 8,496. The exact standalone file reproduced those
counts, ran the cargo controls, and retained the four embedded renders with
JavaScript or WebGL disabled. The HTML and interactive canvas also opened
at a 396 CSS-pixel viewport. See the [offline report](../../authoring/blueprints/forge/vehicles/f30-evidence/offline-report.json).
