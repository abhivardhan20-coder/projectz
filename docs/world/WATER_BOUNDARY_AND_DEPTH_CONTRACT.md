# Water boundary and depth contract

All `sample(x,z)` arguments are finite metres. [Water system](../../game/src/systems/water/water-system.mjs) compares configured mean surface with the shared civil terrain height inside the authored estuary envelope. Default mean surface is **0.04 m**, current magnitude **0.13 m/s**, direction **0°** (+Z). Outside enabled bodies, return dry with zero depth and flow; no wave impulse there. The current shallow edge uses the runtime wet threshold, not the district outline.

| Query field | Consumer rule |
|---|---|
| `ground`, `depth`, `wet`, `bodyId` | Ground comes from shared civil data; stable depth comes from mean level. Movement uses existing depth/grounding logic, not a rendered mesh or transient crest. |
| `meanSurface`, `surface`, `flow`, `verticalVelocity`, `foam` | Mean level is authoritative; local wave motion is bounded and visual/interaction-facing. Flow tapers toward the bank. |
| Flood domains | Opt-in separately registered domains; do not union unapproved drains, beds or water into default estuary geography. |
| Save and unload | Preserve mean water configuration via existing serialization; preparation/retirement of visual resources cannot move the spatial boundary. |

No new crossing or full hydraulic simulation is specified. See [fixture results](../qa/WATER_GEOGRAPHY_VALIDATION.md) and [map lock](MAP_LOCK_CONTRACT.md).
