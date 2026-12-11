# Resource depletion

An authorized transfer commits stock and player counts together after capacity. At zero, the ledger stays initialized; unloading, weathering and graphics restoration never refill it. [Resource revision bridge](../../game/src/gameplay/resource-stock.mjs) adds only explicit new stock under its existing one-time marker, not depleted legacy entries. Do not dequeue inaccessible or overweight yields, silently lose outputs, or invent passive replenishment.
