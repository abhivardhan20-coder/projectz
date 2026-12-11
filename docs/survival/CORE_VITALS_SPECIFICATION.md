# Core vitals

The [v1 schema and fixed tick](../../game/src/gameplay/survival-state.mjs) keep finite normalized units 0–100: health, hunger reserve, thirst reserve and stamina begin at 100; fatigue and bleeding begin at zero. Higher hunger/thirst reserve means better-fed/better-hydrated; higher fatigue/bleeding is adverse. Health zero stops future vital advancement and ordinary active actions. A save keeps the actual values; the HUD observes them rather than applying rules.

Food and drink replenish the applicable reserve; an existing bandage consumes one validated unit, clamps health and decreases bleeding. Temperature, stress and illness are not core saved fields here. Time derives from fixed steps, never render FPS or time spent paused/hidden. No new healing, wetness, offline effects or fictional illness approved by this refactor.
