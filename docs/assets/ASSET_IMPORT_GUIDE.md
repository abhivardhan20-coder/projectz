# Import and validate an asset
1. Retain the supplier/source, version, hash and original license evidence outside the runtime.
2. Audit ZIP paths with `python tools/inventory/audit_checkpoint.py CHECKPOINT.zip --output audit.json`; review the report before opening donor code.
3. Use the existing native format and conversion tools. Keep content-addressed resources and attach each variant to a stable catalog family. Do not ship the original GLB or ZIP.
4. Update the explicit SHA-linked rights record and public registry only after confirming scope. Then run `npm run validate:assets`, `npm test` and `npm run build:public`.
5. Serve this checkout over HTTP to use `/asset-gallery/`. The gallery isn't part of the shipped game. Its selector loads one preview at a time.

## Standard production record and inspection

Use the [production schema](asset-production.schema.json) and retain null/pending values for unmeasured fields. A record with approved art can still be legally or technically blocked. Keep a reusable native module or permitted native binary+descriptor, not a new registry or standalone runtime renderer.

Author offline: inspect donor geometry, normals, indices, UVs, materials and authored transforms; compare animation track targets, inverse binds, weights, morphs and clips when applicable. If conversion loses required data, label the candidate blocked and keep the original authoring package. Do not change gameplay to hide the loss.

Use the [existing gallery](../../asset-gallery/index.html) for orthographic/perspective inspection, studio/overcast lighting, metric grid, runtime collider boxes when available, pivot, wireframe, registered variants/clips and approximate draw/material metrics. A missing collider view means no supported box descriptor for the selected adapter, not an absence of gameplay collision. For deforming/interactive sources keep the superior existing donor or family-specific lab; confirm exact interactive states in-engine.
