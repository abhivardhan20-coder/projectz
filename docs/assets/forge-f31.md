# F31 R01 · Abandoned SUV condition kit

[Blueprint](../../authoring/blueprints/forge/vehicles/F31-suv-conditions-r01.png) ·
[Modeling notes](../../authoring/blueprints/forge/vehicles/F31-modeling.md) ·
[Studio](../../asset-gallery/forge/f31.html) ·
[Browser evidence](../../authoring/blueprints/forge/vehicles/f31-evidence/browser-report.json)

The studio compares the intact F29 SUV, an aged intact body, and a damaged
overgrown variant. Independent toggles cover faded paint/dirt/rust, branching
cracks or a real hole in the windshield, deformed left fender, detached
lower fascia, ajar driver door, and flat or missing left wheels. A missing
wheel reveals the rotor and studs; a flat places the widened tread footprint
at grade with the rim still visible. Wheel deformation and bumper debris are
static visual conditions; there is no crash solver or detached-body physics.

`createAbandonedSUV(THREE)` owns and disposes its native donor. For tooling that
owns the donor, `createVehicleConditionKit(THREE, createSUV(THREE,
{conditionParts:true}))` attaches only per-instance overlays and restores the
donor on disposal. This kit currently expects the documented F29 SUV topology,
not arbitrary vehicles. Its versioned visual record is separate from the
existing F29 record and must not be written into a live save. The standard
SUV factory and published gallery remain unchanged without the explicit opt-in.

Run `node --test tests/forge-f31.test.mjs`. Build the single-file viewer with
`node tools/build/build-f31-offline.mjs Project-Z-F31-Abandoned-SUV.html /path/to/esbuild`.
`tools/qa/forge-f31.cjs` exercises presets, glazing and LOD toggles, orbit, and the
`PZ_F31_OFFLINE` file:// path. The four rendered photos are visible without
JavaScript or WebGL. The interactive path is the vendored Three.js r170 build,
not a network service.

Limit: no sedan, pickup, van or utility-truck adapters; stylized visual QA on
Chromium software WebGL only, with no target-GPU, collision, live-game or
deployment claims.
