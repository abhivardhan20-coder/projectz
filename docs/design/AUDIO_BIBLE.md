# Audio Bible (proposal; P01-005)

[Baseline matrix](SYSTEM_STATUS_MATRIX.md) does not identify a live project-level audio owner. This specifies an intended atmosphere, not an audio feature or license grant.

| Layer | Proposed sound identity and game dependence |
|---|---|
| Ambience | Quiet wind, structure creaks, vegetation rustle and distant neighborhood space; leave room for silence. Crossfade district beds conservatively across spatial boundaries. |
| Wildlife/infected | Localized sparse species-appropriate cues, readable variation by state and distance. A threat cue is not the AI authority; model hearing logically even if sound is muted. |
| Footsteps/weather | Material/stance-specific cadence grounded in movement, running and water states. Rain/wind layered outside with optional low-pass shelter transition, never hard mute caused by chunk teardown. |
| Interiors and equipment | Differentiated doors/storage/workbench/flashlight actions; ground or aperture occlusion simplified and profiled. No unapproved horror stingers or invisible action loops. |
| Music | Sparse optional cues or quiet exploration; avoid constant looping. Proposed separate accessible controls for overall audio, effects, ambience and music only when implemented. |

## Architecture and proof

Start after a browser user gesture; no surprise autoplay. One proposed spatial mixer receives semantic gameplay events and read-only listener state, not a second animation/simulation clock. Prefer bounded voice pooling, priority/virtualization and quiet fades; test resume, mute, tab/visibility, refresh and missing files without affecting movement or saves. Start with a small approved matrix of representative sounds and non-audio equivalents for critical cues. Record rights holder, exact file/subset hashes, license/credit, permitted modification/distribution and source per cue. Never import unlicensed clips, rip another game or claim approval by placeholder.
