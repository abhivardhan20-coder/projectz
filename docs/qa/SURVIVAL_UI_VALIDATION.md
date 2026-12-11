# Survival UI checks

The current browser lifecycle harness covers opening the inventory, clicking Craft for the unavailable bandage, requiring the exact missing-ingredient message and verifying the untouched inventory after save. Its existing death lock, P07 rest and D01 stock cases measure actual gameplay in disposable browser sessions. [Pure craft checks](../../tests/crafting-transaction.test.mjs) independently validate reasons and no-op plans. Full layout/accessibility matrix and physical GPU timing remain out of scope.
