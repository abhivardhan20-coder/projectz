# Survival capability evidence

| Capability | Current implementation | Status and remaining decision |
|---|---|---|
| Health, hunger, thirst and bleeding | Shared bounded damage and fixed time progression; consumables, deprivation and bleeding affect existing normalized meters | Verified subset; no separate wound/anatomical model. |
| Stamina and fatigue | Fixed-step movement activity and rest; two distinct meters; currently a simple sprint threshold | Partial: no approved exhaustion hysteresis, phase-complete rig or full behavior across conditions. |
| Illness, infection, temperature, stress | Current systems don't establish these as saved player vitals | Deferred/proposed [GP-08–10](../design/GAMEPLAY_SYSTEMS_SPECIFICATION.md). No real-world health or pathogen model. |
| Inventory, stacks, equipment | Count inventory, stable container IDs, kg cap; independent portable/wearable/tool channels | Verified subset; not a universal instance/volume/stack reservation system. |
| Clothing/backpacks | Approved visual sources and existing wearable transactions | Partial: garment closure with player rig, layer fit and full contents semantics unresolved. |
| Loot and resources | Authored per-site initial contents, existing resource families and persisted depletion | Verified subset; unapproved generation/replenishment or untimed harvesting not assumed finished. |
| Crafting | Two instant data recipes; validate inputs/outputs/capacity before assignment | Verified subset; station timing, reservation, alternate ingredients not established. |
| Food/water, medicine | Current food/drink/bandage transaction; medical R04 fixture state separate | Verified subset; no general timed treatment, refills or spoilage system. |
| Rest, death, HUD | In-world hold-to-rest, existing HUD, dead state and explicit restart | Verified subset; no universal bed/sleep model or hands-on one-day signoff. |
| Save and recover | Existing v1 schema/async store, stable container snapshots and safeguards | Verified subset; no new schema, suspended offline progression or owner-approved release in this work. |
