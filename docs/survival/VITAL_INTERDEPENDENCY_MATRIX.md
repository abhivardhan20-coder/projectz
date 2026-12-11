# Vital precedence

| Input | Coupling |
|---|---|
| Sprint activity/swimming status | Existing metabolism rates; stamina drains only when moving in current exertion. |
| Rest and inactivity | Existing stamina regeneration; rest also lowers fatigue. Rest continues time and hunger/thirst depletion. |
| Hunger and/or thirst at zero | One deprivation damage contribution, not duplicated when both are depleted. |
| Bleeding | Separate bounded health damage in the same fixed tick; no chain reaction or automatic healing. |
| Health at zero | Host transitions to death; future survival ticks do not advance. |
| UI/animation/persistence | Observe/reconstruct state; never independent clocks or cost calculations. |

Order: stamina, reserve expenditure, fatigue, deprivation, bleeding, authoritative game-clock advancement. Simultaneous effects combine only where already coded. Real-world medical advice is out of scope.
