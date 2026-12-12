# Adventurer R02 source archive

Exact uploaded viewer, including embedded model and procedural PBR shaders. Authoring only; do not serve this HTML or embedded GLB in the public gameplay build. Source hash and provenance are in `provenance.json`.

Upstream candidate: Quaternius Ultimate Modular Men Pack (February 2022), whose official pack page identifies CC0. Identification is supported by the original attribution, modular character and 24 animation names; the original unmodified input has not been byte-matched. The owner explicitly requested archival of this supplied reconstruction. Public runtime approval is separate and remains pending verification of the reconstruction rights, native payload, visual fidelity, release budget and tests. No gameplay or save behavior is changed by this archive.

## Native conversion and local gameplay

Run `node tools/conversion/extract-adventurer-r02.mjs` to generate the deterministic native descriptor, geometry buffer, rig manifest, animation manifest and conversion report in `qa-artifacts/adventurer-r02/native/`. Run `npm run build:dev -- --adventurer` after `npm ci` to create `dist-adventurer-qa/` using the approved public world baseline. This is a separate local-only artifact, not the production `dist/` directory. Run `node tools/qa/adventurer-r02-browser.cjs` with Chromium installed to exercise the local character. The first acceptance job verified the native conversion, four focused tests and the public artifact audit; it stopped before browser launch because the former development path required an untracked generated registry. The isolated builder addresses that prerequisite without changing the public release budget or approval list. Browser and physical hardware acceptance remain pending.
