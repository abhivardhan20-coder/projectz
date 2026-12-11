# Native Full HD rendering policy

Phase 1 allocates the main scene at exactly 1920 x 1080 (2,073,600 pixels) for every existing graphics preset: Low, Auto, High. This is a real default WebGL2 drawing buffer, not an upscaled render target or CSS declaration. Device pixel ratio is not multiplied into this allocation. Higher-resolution selection, Medium and Ultra are intentionally not advertised yet.

The 16:9 perspective camera matches the scene buffer. The canvas uses object-fit: contain in the CSS viewport; other aspect ratios receive bars rather than stretch. A fixed Full HD ceiling is the initial bounded allocation budget, so even small, zoomed, high-DPI, portrait and ultrawide windows use the same internal scene resolution without needless framebuffer reallocations. A large display may present this Full HD image larger than its native pixel dimensions; that is not a claim of native 1440p or 4K.

GPU MAX_TEXTURE_SIZE, MAX_RENDERBUFFER_SIZE and both MAX_VIEWPORT_DIMS are validated before allocation. The actual drawingBufferWidth and drawingBufferHeight, default render target, depth bits and completeness are checked. Unknown/insufficient capabilities or driver undersizing fail closed. Auto/Low prefer single-sample contexts to reduce allocation cost; High retains multisampling profiles and may retry without MSAA. Recovery uses non-multisampled WebGL2 only, at the same Full HD minimum.

Adaptive detail uses sustained EMA frame intervals, P95/P99, separate degradation/restoration thresholds and cooldown. It does not change resolution. Fixed-timestep simulation and save schemas are not changed. No hidden lower-resolution emergency preset.

Next acceptance work: independently selectable higher resolutions with hardware-qualified budgets; Medium and Ultra scene-complexity policies; actual CPU/GPU profiling; physical monitor/fullscreen/zoom transitions; full-frame startup/recovery checks and hardware performance tiers.
