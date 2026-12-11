# P10-005 — Food action boundary

The canonical consumption preflight is read-only, validates a whole owned serving, and uses the existing vital and item definitions. Actual consumption revalidates and commits once. This is not a cooked-food pipeline; no unsupported meal or preparation action is enabled.
