# P09-008 — Combat architecture

The browser key handler now queues at most one melee intent. The host consumes it on the existing simulation step after movement, AI and cooldown update. The canonical melee function still owns stamina, facing, collision, range, tool metadata and damage. The infected strike retains its authoritative preparation, impact, recovery and hit latch.
