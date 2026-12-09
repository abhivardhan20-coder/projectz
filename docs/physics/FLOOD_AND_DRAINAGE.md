# Flood and drainage adapters

Hillview has an authored estuary bed, but no published hydraulic link or
drain-inlet coordinates that justify flooding the existing town. Ordinary
gameplay enables the estuary and wet-weather ripples, not synthetic flooding
over roads or houses.

A developer may register bounded 32 m dry-land zones with `floodZones` when
constructing the environment's water system. Each descriptor identifies a
stable zone id, centre in physical metres, optional surveyed inlet positions,
foundation mask and permeable surfaces. The adapter binds V100's original
65×65 conservative face-discharge solver and donor limiter to the actual civil
elevation, applies rainfall and infiltration only to exposed cells, and
blocks masked foundations. It is lazy until explicit activation or rain
near the local zone, runs at a lower cadence, and preserves depth, discharge
and sediment fields in a separate versioned schema. The actual gameplay map
does not enable arbitrary drains, weirs, sluices, dam structures or systemic
map-wide floods. Overlapping zones are rejected; connected multi-grid flux
and behavior at a domain's outer boundary require separate authored work.
The flood adapter currently exposes hydraulic queries and state, not
visible flood-water meshes in the town.

The unchanged donor module retains the tested lab river/flood scenarios,
weir/gate logic, sections, illustrative sediment, mass balance and batch
checkpoints. Its coefficients are not calibrated hydrological predictions.
The developer tests exercise rainfall, injection, outflow, infiltration,
nonnegative depth and mass balance without changing the map.
