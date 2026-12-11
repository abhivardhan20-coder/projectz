# Transfer invariants

Check live player, stable known container/item, positive safe integer count and direction, sufficient source, destination stock/weight cap, and special fixture restrictions before mutation. A successful transfer changes both owners; a rejected request leaves exactly the previous state. V1 serialization/checks revalidate nonnegative integral ownership. Legal repeated transfers are distinct moves with existing source stock, not a retry token for a timed action; any future reservations and retry IDs need an explicit commit policy.
