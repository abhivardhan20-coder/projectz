# D01 movement collision workload
Player movement now asks for nearby static supermarket colliders rather than
testing every fixture wall and shelf in the building. The XZ grid includes
the conservative rotated bounds and the full diagonal player radius. The
existing exact contact, vertical clearance and walkability rules still make
every decision. Door leaves and moving equipment remain live, and the full
collision export is unchanged for navigation, interaction and diagnostics.

Exhaustive comparison covered 4,590 authored walk-space samples with varied
player radii while the entry and a freezer were closed, opening and open.
The indexed path matched every answer and averaged 97 candidate bodies
instead of 309, about 69% fewer candidates passed to the exact test. This
counts collision work, not total frame time. The existing market route checks
cover aisles, service rooms, checkout, and both exits.
