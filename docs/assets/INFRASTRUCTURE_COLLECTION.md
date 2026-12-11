# Infrastructure collection

[Native roads](../../game/src/world/modular-roads.mjs) and [infrastructure factories](../../game/src/assets/infrastructure) retain current metric corridor, junction ports, curb and pavement. Reuse [traffic R03](../environment/TRAFFIC_R03_INTEGRATION.md) for poles, signs and mounted control heads, [utility R02](../environment/UTILITY_R02_INTEGRATION.md) for existing equipment and realistic gate state, and [dumpster R05](../environment/DUMPSTER_R05_INTEGRATION.md) only where the width and lid travel fit an approved site. Grates/manholes/waste bins remain distinct from drainage/no-power simulation.

No exact-map relocation, source revision promotion or new fixture was made during this asset review. [Infrastructure validation](../qa/INFRASTRUCTURE_ASSET_VALIDATION.md) covers selected mounts.
