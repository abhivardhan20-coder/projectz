# Existing crafting

[Survival coordinator](../../game/src/gameplay/survival-state.mjs) owns both existing instant recipes. One pure internal plan backs preview and commit; preview returns availability/reason, never mutable inventory. Commit rebuilds against current ingredients, stock and weight then replaces inventory once. This does not introduce a timed scheduler or station registry.
