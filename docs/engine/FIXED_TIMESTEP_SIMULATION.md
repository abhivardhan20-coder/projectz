# Authoritative fixed timestep

[Pure clock](../../game/src/core/fixed-timestep.mjs) accepts monotonic millisecond stamps and emits 60 Hz steps. Host alone drives it; renderer/interpolation have no simulation clock. Max elapsed per frame 100 ms, max 6 steps, carry lawful fractional remainder, sample alpha from remainder. Nonfinite or out-of-order timestamps cannot move the reference backward. The old loop overwrote previous with a regressive stamp: 100→110→90→120 treated the last interval as 30 ms rather than 10 ms. The pure test confirms exactly one 60 Hz tick for the 20 ms lawful interval.

Overload policy is explicit slow-down, not elapsed-world catch-up: at 10 s elapsed only 0.1 s is accepted (6 steps) and 9.9 s is tracked as dropped in memory. Pausing/hidden/save/recovery clears fractional carry and rebases; paused wall time is not legitimate game time. 30 and 144 Hz controlled callbacks with identical tick inputs produce identical 60 ticks and survival state. This does not promise identical results for differently sampled asynchronous input or unrealistically stalled frames.

Focused Node 23 passed (including clock, lifecycle, frame/render separation and survival). Actual hardware pacing and sustained suspension fixtures remain separate; no wall-time FPS claim.
