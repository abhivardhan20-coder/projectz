# Native water rendering

Preserved [V100 source](LABORATORY_INTEGRATION_REGISTER.md). The [runtime surface](../../game/src/systems/water/water-surface.mjs) uses the existing scene/render pass, native bounded geometry, depth/color and shared displacement/foam queries. No imported HTML lab, renderer, independent weather timer, extra water body or geometry change. Mean physical water, water access and shader presentation remain different layers.
