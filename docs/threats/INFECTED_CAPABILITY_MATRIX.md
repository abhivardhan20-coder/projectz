# Infected capability matrix at baseline

“Verified” denotes an executable fixture, not full production sign-off.

| Capability | Status | Current implementation and evidence |
|---|---|---|
| Native model, animation, LOD | Partial | Existing clothing kit fitting body and native 19-joint procedural pose bridge. Independent rigs and multiple outfits tested; no final source/close-range sign-off. |
| Registry, spawning, population | Verified subset | Fixed 24 road IDs; canonical asphalt targets and bounded mounted sampling tested. No district encounter director. |
| State machine | Partial | Idle, walk, chase, strike, stagger and dead are executable; alert, investigating and searching not represented separately. |
| Sight/hearing and environment | Partial | Continuous oriented barrier checks and prepared-cell sampling tested. Noise changes sight radius; no independent hearing memory or environmental modifier proven. |
| Target memory and search | Missing | Chase falls back to road patrol on loss; no authored last-known target state. |
| Navigation, barriers, doors | Partial | Shared collision and terrain resolution; actual A01 door traversal fixture tests player collision, not infected door operation. No approved infected door-opening policy or multi-floor path. |
| Player and infected combat | Partial | Immediate accepted Q action, stamina/cooldown, timed NPC strike; executable blockers/facing/death test. No player windup or integrated action ownership proven. |
| Hit, damage, injury, death | Partial | Actor health/stagger/death and player vitals damage/bleeding are fixture-verified. No advanced injury taxonomy. |
| Stealth and noise | Partial | Motion mode supplies an immediate scalar; directional/noise-event propagation and concealment not verified. |
| Save and tiers | Partial | Stable v1 records and original anchors tested. Four local mounted actors; no autonomous far-tier scheduling. |
| Integrated performance | Untested in this baseline | Requires playable encounter evidence and physical-GPU reference sets; earlier phase metrics are not infected acceptance. |
