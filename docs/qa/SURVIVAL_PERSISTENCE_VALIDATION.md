# Survival persistence validation

Existing v1 [save store](../../game/src/persistence/save-store.mjs) and [survival validation](../../game/src/gameplay/survival-state.mjs) remain in place: no migration or production user-save operation. Disposable WebGL2 scenarios show D01 shelf take and depletion survives Continue, and death/restart preserves the last living-save policy. Unit assertions cover damaged state, ownership, rest inputs and schema-valid round trips. No full thermal/illness effect, pending timed action or platform-wide restart certification.
