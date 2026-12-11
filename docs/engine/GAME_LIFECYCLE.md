# Game lifecycle — P02-003

Baseline 069819c. [Host](../../game/src/host/game.mjs), [session activation](../../game/src/host/session-activation.mjs). Do not introduce a second state machine alongside the current phase guards.

| Logical state | Existing authority and legal next transitions |
|---|---|
| Boot/title → menu | Title waits for installed menu semantics. Menu availability read is not authoritative restore. |
| Initializing/loading | Existing loading/readingSave/saveJob and generation gate claim one New/Continue/retry; assets/context/native world staging and actual first frame → running, or release and actionable error/menu. |
| Running → paused | One host rAF; keyboard/pointer/simulation subject to existing pause/hidden/save/recovery conditions. Menus and blur clear movement where applicable. |
| Saving | Transaction stabilizes snapshot; existing guards block duplicate actions, native world serialization and IndexedDB commit; reset clock on completion. Return only on successful requested save. |
| Graphics recovery | Clear input, suspend and hold session; explicit native retry or validated original restore, no progress accrued while unavailable. |
| Disposing → disposed | Invalidate generation, stop loop, remove session ownership before disposal; drain entered async work, reject queued world starts, retire views/resource owners. Document-scoped handlers intentionally live once. |

Keep generation tests at async handoffs. Preexisting stable same-document menu/new/reload paths remain; this change centralizes time only, not a rewrite of host transitions.
