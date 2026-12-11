# Engine event contract — P02-008

Use existing direct calls and DOM/WebGL/worker events, not a second event bus. Owners are in the [state matrix](STATE_OWNERSHIP_MATRIX.md).

| Signal | Origin and ordering |
|---|---|
| Start/end, pause/resume | Host accepts one generation and state; real native frame before started/input. Invalidate generation and stop applying input before ending. Paused states are not separate sessions. |
| Entity create/move/remove | Domain ledger receives a stable logical ID and validated intent; world/actors then synchronize disposable view/collider. No per-render event flood or Object3D UUID as key. |
| Chunk activation/unload | Serialized stream result turns collision-ready only with owners prepared; on retirement capture once before resource disposal. Queued close cannot activate. |
| Asset prepared/failed | Registry/template promise settles once; stale generation cannot bind a result; release ownership and retain actual error if applicable. |
| Interaction / world change | Input → current eligible target → atomic domain mutation → collision/visual update → persistence snapshot. Commands blocked in wrong session/paused state where applicable. |
| Save success/fail | IndexedDB commit or error, then HUD and autosave eligibility. Retain existing last good save if failure. |
| Graphics lost/restored | Current-canvas listeners only; block input/steps and preserve world; eligible recovery after actual 3D frame. Retired listeners detached. |
| Worker result | Bounded serializable outputs, no live scene objects; owner checks lifetime before attaching resources. |

Deduplicate where command/state actually changes; observers must not mutate a stale session. Synchronous rules stay synchronous; async IO is generation/transaction guarded, not globally broadcast.
