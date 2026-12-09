# Import and validate an asset
1. Retain the supplier/source, version, hash and original license evidence outside the runtime.
2. Audit ZIP paths with `python tools/inventory/audit_checkpoint.py CHECKPOINT.zip --output audit.json`; review the report before opening donor code.
3. Use the existing native format and conversion tools. Keep content-addressed resources and attach each variant to a stable catalog family. Do not ship the original GLB or ZIP.
4. Update the explicit SHA-linked rights record and public registry only after confirming scope. Then run `npm run validate:assets`, `npm test` and `npm run build:public`.
5. Serve this checkout over HTTP to use `/asset-gallery/`. The gallery isn't part of the shipped game. Its selector loads one preview at a time.
