# P12-002 — Canonical v1 schema

The existing top-level player/world record stays JSON-shaped, guarded by bounded plain-data validation. Game time is finite, nonnegative, and within JavaScript safe precision; legal fractional simulation seconds remain valid. Mutable world counts stay canonical.
