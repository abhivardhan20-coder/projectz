# Dynamic navigation updates

Local moves consume current shared collision on fixed decisions, at most three short candidates per move attempt. No async queues or stale navigation overlays are introduced for this scope. Invalid or blocked steps return the existing position. Long-range pathfinding and cached cross-floor navigation are not yet validated.
