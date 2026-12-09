# Hillview environmental laboratories

This directory preserves the five owner-approved donor HTML files byte for byte.
The [manifest](manifest.json) records their source and archive SHA-256 digests.
These are standalone inspection references, not production entry points. The
public game build excludes this directory.

- [Water V100](water/source/PROJECT_Z_PZ_SIM_001_Water_Physics_Laboratory_V100.html)
  includes its original MIT-licensed Three.js r170 bundle and notices.
- [Grassland V3](grassland/source/PZ_Interactive_Grassland_V3.html) retains
  original CDN and external Soldier model references for source fidelity; no
  Soldier model is redistributed or requested by the game.
- [Woodland V1](woodland/source/PZ_Interactive_Woodland_Trees_V1.html),
  [Pine V1](conifers/source/PZ_Interactive_Pine_V1.html), and
  [Bamboo V1](bamboo/source/PZ_Interactive_Bamboo_V1.html) keep their
  approved reference stills and original import maps. None is loaded by Hillview.

The native production modules share the game engine; they do not start these
demonstrations, their canvases, input controls or animation loops.
