# Furniture interaction contract

Declare closed pose, pivot, swept clearance, local interaction/socket, support and mounted bounds. Interactive hinges/drawers cannot join a static batch. Preserve IDs, stock and conditions through LOD/streaming; [native furnishing ownership](../../game/src/world/furnishing-ownership.mjs) manages leases, and [survival state](../../game/src/gameplay/survival-state.mjs) owns contents/capacity. A stale action fails without removing inventory or creating a second shelf. Do not infer an access or storage classification from geometry alone.
