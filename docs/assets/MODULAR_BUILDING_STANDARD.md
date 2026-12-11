# Modular building standard

Record local metres (+Y), footprint, floor and threshold levels, frame openings, wall thickness, pivots, mechanical travel and collision envelopes. Use [one building transform](../world/ARCHITECTURAL_FOOTPRINT_CONTRACT.md) for shell, furniture, supports, interaction and navigation. Validate stair risers, headroom, approach, and open and closed component states at actual mounted scale. Differentiate mechanical articulation from live lock/damage semantics.

Maintain the structural/component IDs and native fixture ownership. Roof-off inspection is a presentation state; do not duplicate the building or change its physical state. LOD, resource sharing and streaming must preserve access/collision and original placement. Do not move or stretch the original footprint to fit a model.
