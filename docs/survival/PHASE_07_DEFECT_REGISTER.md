# P07-001 defect and decision register

| Priority | Finding | Status |
|---|---|---|
| P2 verified | Holding Shift while still counted as sprinting for hunger, thirst and fatigue; host also produced sprint activity cues with no movement input. | Fix: require movement intent for sprint in host and survival inputs. Regression checks bounded idle and genuine sprint. Existing swimming and base rates unchanged. |
| P1 gate | Current identity is a hybrid of bulk stacks and unique channel records. | Complete transaction audit and prove no dupes/loss by deterministic sequences before generalizing the schema. Existing v1 IDs preserved. |
| P1 gate | Full timed action and complete earlier player/world acceptance do not exist in this baseline. | Reuse existing atomic instant commits first; detailed station, clothing and treatment work depends on verified P05/P06 acceptance. |
| P2 proposed | General wound, infection, temperature, stress, sleep/bed, water quality/refill and timed recipe design. | No speculative final costs, lore, real-world guidance or added mechanics. Decide approved data and tested activation before implementation. |

Historical [readiness report](../qa/survival-gameplay-readiness.md) includes older canvas observations; use current scoped native evidence rather than treating past defects as current.
