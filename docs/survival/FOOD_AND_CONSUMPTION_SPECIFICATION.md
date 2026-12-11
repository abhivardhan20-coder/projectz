# Food and consumable transactions

Main's [counted consumables](../../game/src/gameplay/survival-state.mjs) apply bounded food/drink/recovery and decrement one owned unit immediately. [R03 native feedback](../../game/src/gameplay/food-equipment-r03.mjs) binds approved reusable visuals to existing aliases; finished consumed-states are representations, not leftover pickups or independent servings. Current main does not promise partially allotted contents for all foods, timed eating, spoilage or new fictional condition effects.
