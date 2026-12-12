# PROJECT Z — HILLVIEW ALPHA

Repository initialized for the 100 × 100 logical-grid survival game. No production build is accepted yet. Development is main-only. Every main push runs release evaluation; passing CI permits evaluation, not automatic production deployment. See the [release engineering audit](docs/qa/release-readiness.md) for current gates and open blockers.

Legacy donor: https://github.com/abhivardhan20-coder/PZ (read-only).

Manual Vercel release only; no production URL is claimed.

## Asset library

Browse the [catalog](docs/assets/ASSET_CATALOG.md), [import guide](docs/assets/ASSET_IMPORT_GUIDE.md) and [checkpoint audit](docs/migration/ARCHIVE_INVENTORY.md). The developer gallery lives under `asset-gallery/` and is not bundled into normal gameplay.

## Experimental ThreeRT native compatibility target

See [native/threert](native/threert/README.md) for the pinned native build and A01 hardware path-tracing asset probe. This is not a playable native edition or a certified GPU result; the browser build is unchanged.
