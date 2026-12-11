# Hillview blueprint parity report (P03-010)

**Open.** The [pinned original](../world/CANONICAL_BLUEPRINT_REGISTER.md) and the [native-derived world survey](../../authoring/blueprints/forge/world/M68-hillview-world.svg) are distinct evidence. Register the source's map frame, not the whole labelled page. The [screening CSV](evidence/phase-03/junction-screening.csv) measures five selected source-to-runtime junction residuals. The actual affine overlay combines cyan road centrelines, purple districts, orange *parcels* (not roofs), pink technical shoreline grading reference and gold source picks. No owner-approved warp or relocation was assumed.

Reproduce the comparison with Pillow installed:

```sh
python3 tools/qa/hillview-registration-screening.py /path/to/pinned-blueprint.png \
  authoring/blueprints/forge/world/M68-hillview-world.json /tmp/hillview-screen
```

This verifies the raster SHA and dimensions and reproduces the CSV and overlay; input source remains unmodified. The JPG district view sheet and original-raster screening PNG were prepared as separate review files, not placed in runtime. The existing M69 [housing](../../authoring/blueprints/forge/world/M69-houses.svg), [apartment](../../authoring/blueprints/forge/world/M69-apartments.svg) and [civic](../../authoring/blueprints/forge/world/M69-civic.svg) drawings are structural floor/roof-omission exports. They do not prove an equivalent roof-removed game-camera view, pixel-exact footprint comparison or end-to-end walk. Authoritative tolerance and whether to recalibrate or choose legacy anchors remain owner decisions.
