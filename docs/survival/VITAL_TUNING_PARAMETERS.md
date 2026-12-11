# Existing development tuning, not final balance

Single [vital tuning object](../../game/src/gameplay/player-vitals.mjs); units per **simulation second** unless noted. No numerical rebalance.

| Parameter | Existing rate |
|---|---|
| Stamina | Idle/walk recovery 6, rest recovery 13, sprint drain 11, swim drain 8 |
| Hunger reserve | Idle .015, exertion .035 |
| Thirst reserve | Idle .025, exertion .09 |
| Fatigue | Nonexertion .015, exertion .06, resting recovery .2 |
| Health | Deprivation .4 once, plus bleeding × .01 |
| Clock | 48 game seconds per active simulation second |
| Sprint eligibility | Requires stamina above 1 and the existing host movement checks |

These are prototype values already present, not skin temperature, calorie units, actual hydration prescriptions, or verified enjoyable difficulty.
