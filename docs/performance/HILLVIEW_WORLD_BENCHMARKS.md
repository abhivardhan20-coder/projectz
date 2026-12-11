# Hillview work measurements

P03-009 structural measurements on the Phase 02 frozen runtime: civil fixtures **36,156 triangles, 100 sectors, 90,000 m²**; native road fixture **111,706 triangles, 282 draws, 22 sectors** (not necessarily all visible). See [terrain](../qa/TERRAIN_VALIDATION_REPORT.md) and [roads](../qa/ROAD_NETWORK_PARITY_REPORT.md).

These are not FPS, VRAM, peak memory, or memory soak data. [Phase 02](PHASE_02_PERFORMANCE_SUMMARY.md) separates SwiftShader evidence from physical certification. The Phase 03 district presentation run is low-preset native 1920×1080 viewpoints, not a matched stress comparison or uninterrupted traversal. For acceptance compare P50/P95/P99, active chunks and peak queue, activation stalls and process/GPU memory across repeated traversal with identical settings, seed, gameplay density, browser and hardware. Do not shrink the drawing buffer or delete approved content.
