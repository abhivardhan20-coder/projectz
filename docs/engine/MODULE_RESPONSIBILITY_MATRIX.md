# Core engine responsibility matrix

Evidence: [P02-001 baseline](CORE_ENGINE_BASELINE.md). Shared calls below act on the same authoritative records, not duplicate engines.

| Domain | Owner / contract |
|---|---|
| Initialization, sessions, fixed-step clock | [host/game](../../game/src/host/game.mjs) composes and publishes one active session, owns render scheduling, input routing, pause and guard generations. No view/subsystem starts a second gameplay clock. |
| Renderer / context | [renderer startup](../../game/src/host/renderer-startup.mjs) selects bounded WebGL2 profile; [render budget](../../game/src/host/render-budget.mjs) enforces actual native default buffer; host owns installed canvas, runtime scene and eye camera. |
| Input, camera, player | Host collects DOM intent and settings; [navigation](../../game/src/player/navigation.mjs) resolves support and occupancy; [presentation](../../game/src/host/smooth-presentation.mjs) samples eye transform without owning collision/state. |
| World build and collision | [layout](../../game/src/world/layout.mjs) and [civil mesh](../../game/src/world/civil-mesh.mjs) establish physical map. [Native world](../../game/src/world/native-world.mjs) attaches native terrain/sites with authoritative collision descriptors. |
| Streaming | [World stream](../../game/src/world/world-stream.mjs) serializes terrain/sites and captures state; [chunk stream](../../game/src/core/chunk-stream.mjs) schedules bounded loads/caches/retirement. Cached geometry is not authority for an inactive site. |
| Identity and game rules | [Survival](../../game/src/gameplay/survival-state.mjs) owns serialized player/world; equipment, stock, actors and site controls mutate scoped records. Damage is the dependency-free [vitals operation](../../game/src/gameplay/player-vitals.mjs). |
| Native assets | [Registry](../../game/data/public-native-registry.json) governs exact converted IDs; [asset modules](../../game/src/assets) own factories, leases and shared GPU resources. Authoring/gallery factories may render offline, not own a second runtime. |
| Environment | [Systems](../../game/src/systems) implement water, weather and vegetation; actor ledgers remain gameplay-owned; render detail and worker output cannot create authoritative entities. |
| UI and audio | Shell/HUD/dialogs paint existing state and issue commands. Active game audio service not found; vendor audio symbols do not imply a wired engine. |
| Persistence | [Save store](../../game/src/persistence/save-store.mjs) is same-origin transactional authority, checks current/previous/revision. Save request captures world once; renderer or UI must not commit independently. |
| Diagnostics | Host diagnostics are local/guarded; [QA tools](../../tools/qa) own disposable evaluation, not live game state. |
