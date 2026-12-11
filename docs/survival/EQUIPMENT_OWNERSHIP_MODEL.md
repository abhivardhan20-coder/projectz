# Equipment ownership

Reuse [wearables](../../game/src/gameplay/wearable-state.mjs), [portable lighting](../../game/src/gameplay/portable-light-state.mjs) and [workshop](../../game/src/gameplay/workshop-state.mjs). Equipping changes presentation slots, not item definition or buyer/owner. Existing carried/placed and tool-drop states use stable records; preview models and attachments do not add capacity or mint an equipped item. Shared-hand rules and disposal stay with the existing channel. General worn storage nesting and per-instance stack operations need approval and proofs before use.
