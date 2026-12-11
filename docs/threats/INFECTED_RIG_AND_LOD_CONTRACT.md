# Infected rig and visual LOD

Use the existing metre/Y-up PZ-legacy19 hierarchy and canonical inverse bind origins. Skin influences are validated by the shared native clothing factory. Each instance owns its rig and geometry; immutable materials are leased from the wearable material pool. Current outfit generation uses LOD2; there is no demonstrated adaptive close/mid/distant visual ladder. Preserve the local mount budget and roll back failed mounts. No runtime GLB/GLTF or independent animation clock.
