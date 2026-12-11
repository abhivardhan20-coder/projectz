# Food and hydration validation

[Survival fixtures](../../tests/survival-state.test.mjs) validate counted water/beans effect, exact quantity decrement and valid saves. [R03 fixtures](../../tests/hillview-food-equipment-r03.test.mjs) use actual successful host consumption for open/empty visual feedback and distinguish placed pantry/supermarket stock. Present implementations verified as counted effects, not an assertion that refill, spoilage, partial volumes or timed preparation are implemented.
