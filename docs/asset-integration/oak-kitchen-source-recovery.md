# Pack 07 — exact Oak native source recovery

The original oak-kitchen-showcase(1).html matches the registered 5,206,369-byte source (SHA-256 3e7a649a3e658f457ef4e2c95c36292ee77458d5de9d8aa230384f2f0e9dd04e). Its eleven ordered byte-preserving chunks are under authoring/oak-kitchen/source; each Git blob was matched to the local original before committing. Reconstruct the exact original with:

    node tools/extraction/extract-oak-kitchen.mjs --restore /tmp/oak-kitchen-showcase.html

The 79,038-byte native core and generated module were verified byte-for-byte against the recovered candidate. Seven source mappings and 31 Three.js aliases are recorded in provenance.json. The extraction excludes the bundled engine, preview UI, room, renderer and exporters. It exposes the 45 native catalog IDs, host-injected Three.js, reusable context leases, native pivots, sockets and storage. No GLB imports.

    node tools/extraction/extract-oak-kitchen.mjs --check
    node --test tests/oak-kitchen-extraction.test.mjs

The earlier candidate passed isolated donor tests and historical r170 compatibility checks. The new test exercises actual checkout Three.js, donor geometry, all LODs, materials, textures, articulation restoration, storage and genuine worktop apertures; await the actual workflow result before certifying it.

**Release gate remains open.** This commit restores source and native factory only. No world placements, collider/interaction ownership, loot IDs, apartment kitchens or road/roof geometry are changed. The public build excludes the pending Oak directory; only after native room placement, navigation, collision, stable save IDs, rights clearance and browser/performance acceptance should it be included. Existing fixtures remain unchanged to avoid double ownership or broken saves. Source archive is authoring-only. This is not release approval.

## 2026-12-11 update

Owner authorship/rights attested; native residential integration candidate, exact catalog and acceptance evidence are tracked in [Native asset readiness](../qa/native-asset-integration.md). The ordinary public build still excludes Oak.
