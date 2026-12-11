# P09-005 — Infected navigation

Patrol goals use canonical Hillview roads. The existing shared player navigation module applies the infected collider to every resolved step, including local detours. A blocked forward move may try two bounded offsets in a deterministic variant-dependent order; the first safe step that measurably approaches the same goal wins. No independent world graph or multi-storey route claim.
