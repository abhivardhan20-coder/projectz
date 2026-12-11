# Source laboratories and runtime links

[Full hashes, byte sizes and original tracked paths](../qa/evidence/phase-08/lab-source-checksums.tsv). Original version/name aliases and checksum anchors remain in [environment-labs manifest](../../authoring/environment-labs/manifest.json); [provenance policy](../assets/ASSET_PROVENANCE_REGISTER.md) remains authoritative. Existing tracked sources and native bindings are not blanket approval of every lab effect or commercial use. No archives renamed, modified or shipped as runtime HTML.

| Lab/source | Actual source mechanism retained or evaluated | Production owner and status |
|---|---|---|
| Interactive Woodland V1 + Woodland Individual-Leaf R03 | Branch-aware shader deformation and spring constants separate from the detailed individual-leaf asset | [Woodland integration](INTERACTIVE_WOODLAND.md), [shared kernels](../../game/src/systems/vegetation/laboratory-kernels.mjs) |
| Interactive Pine V1 + conifer R03 archive | Needle/crown deformation, thickness/flex and push responses; archive naming distinct from runtime adapter identifiers | [Conifer integration](INTERACTIVE_CONIFERS.md), existing native registry |
| Interactive Bamboo V1 + Bamboo R01 | Anchored culm segments, damped response and bounded leaf geometry | [Bamboo integration](INTERACTIVE_BAMBOO.md) |
| Interactive Grassland V3 + Grassland R01 | Trail field instance shader with bounded update, native blade placement remains separate from lab preview engine | [Grassland integration](INTERACTIVE_GRASSLAND.md) |
| Shrub R02 and climbing R01/R02 | Authored support geometry, cut/retained state and instance variants | [Existing placement rules](../world/VEGETATION_PLACEMENT_CONTRACT.md); distinct saved ledgers |
| Water Physics V100 | Finite shallow disturbance grid, flow and foam; separate experimental flood and buoyancy demonstrations | [Water extraction](../physics/WATER_SIMULATION.md), no wholesale lab renderer |
| Chicken R08 / estuary crocodile | R08 native converted animations and placed flock; separate crocodile motion and model sources | [Farm extension](DISTRICT_EXTENSIONS.md), [estuary wildlife](ESTUARY_WILDLIFE_PASS.md); do not infer source-wide distribution rights |
