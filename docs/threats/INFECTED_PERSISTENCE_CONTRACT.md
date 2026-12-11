# P09-012 — Infected persistence

Persist the existing stable v1 actor records and optional bounded memory; render, warning timers and local membership are derived. Committed hits and terminal state survive save/load without replaying damage or restoring resources. Existing saves without target memory remain valid; renderer failures are not saved as actor death or a changed variant.
