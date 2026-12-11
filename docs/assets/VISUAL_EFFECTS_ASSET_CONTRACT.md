# Visual effects asset contract

[Existing water surface and pooled effects](../../game/src/systems/water) own ripples/splash/foam and use the same authoritative terrain/depth queries. Session time and cleanup remain host-owned. Bound live particles by deterministic caps and prepare/dispose native geometry/material through existing ownership. No headless FPS claims. Unsupported dust/smoke/fire/ember needs exact approval and shareable lifecycle tests, not autonomous effects or a parallel physics clock.
