# P11-010 — Graphics recovery

Pause safely, offer existing native WebGL2 retry or return and preserve authoritative save/positions. Never swap to a 2D view or present unsupported hardware as gameplay. Native recovery evidence is distinct from the visual dialog.

## Bounded native recovery (2026-12-12)

A genuine context-loss event and an invalid live framebuffer/render exception are different incidents. A live context may never emit a restoration event. The host now attempts a validated same-context repair on its next visible frame. A real context loss freezes input and simulation; native restoration remains preferred. If no restoration arrives after 15 seconds, one fresh single-sample WebGL2 context may rebind the current scene without writing a save, resetting world state or discarding progress. Fresh attempts have a 60-second cooldown, so the renderer cannot spin in a context-allocation loop. Explicit save-and-retry and safe return remain available. Hidden tabs and active save operations defer automatic repair. Successful recovery requires a complete native 1920 × 1080 default framebuffer and nonempty scene submission. Auto detail restarts conservatively, without changing the user's setting, resolution or assets.

The specific cause of a player's driver reset cannot be established without their device diagnostics. Failed recovery remains visible and actionable. Restricted local diagnostics report incident kind, repair/replacement counts and last successful action. Real browser fault-injection tests cover a live canvas size fault, existing in-place/explicit save recovery and a lost context without a restoration event. Physical GPU validation remains outstanding.
