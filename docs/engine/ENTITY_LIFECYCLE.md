# Entity lifecycle

Authored record → validate initial restore → prepare terrain and site → attach one native representation → activate eligible collision/interactions → capture site state → deactivate/cache or retire/release → later recreate same ID with that state. The [world stream](../../game/src/world/world-stream.mjs) owns one parcel across all intersected cells. Render UUID, sorting index and LOD are never persisted identities. Actors derive positions/modes from their deterministic domain ledger; streaming does not recreate loot or replace modified state.

P02-008 corrects late preflight mutation: initial site state is locked when the first world update is queued, before any geometry has to exist. An initial snapshot is cloned fully before replacement, so failed cloning cannot change earlier IDs. Existing host supplies that snapshot before first update. Tests reproduce both old defects and preserve stable identity through eviction/re-entry. No save schema or IDs change.
