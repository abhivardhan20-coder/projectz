# Hillview world assembly

P03-009 audit of `2d926f3`, 2026-12-11 UTC. [Host](../../game/src/host/game.mjs) creates one live session and [native world assembly](../../game/src/world/native-world.mjs). Order: load canonical layout and civil sources → create shared materials/road adapters → prepare terrain, models and required collision → restore saved state → activate ready sectors → queue bounded dressing. Nearby water uses the same civil surface. Render objects do not own persistent identity.

[Streaming](../../game/src/world/world-stream.mjs) keeps one instance per multi-cell parcel. Eviction snapshots before release; active views retire before asynchronous disposal. Prepared state is reused, and pending work retires via the existing session lifecycle. No alternate world, render-gated collision or guessed relocation to avoid load costs. No runtime optimization was justified by fixture counts or a different software-rendered scene.
