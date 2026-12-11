# Presentation rendering

Baseline/candidate use native 1920×1080 and separate overlay viewport measurements. The static map cache draws authored terrain once instead of repeating 10,000 terrain cell paints every open; current marker still refreshes. This is operation-count evidence, not hardware FPS.
