# Phase 04 runtime integration report

The [native library](../../game/src/assets/native/native-library.mjs) and [public registry](../../game/data/public-native-registry.json) own converted representation IDs; site, environment and item factories remain their existing native APIs. The [manifest](ASSET_PRODUCTION_MANIFEST.json) is authoring metadata; do not install another runtime resolver. The [intake audit](PHASE_04_ASSET_BASELINE.md) matches 87 registry descriptors to their exact live bytes; negative regression rejects duplicate IDs, absent paths and altered hash.

Verified current representations were reused, not added to the registry a second time. No asset-package conversion or new geometry promoted by this review. Existing unchecked production requirements remain blockers, not silently exposed through a fallback. See [native compliance evidence](../qa/NATIVE_ASSET_COMPLIANCE_REPORT.md).
