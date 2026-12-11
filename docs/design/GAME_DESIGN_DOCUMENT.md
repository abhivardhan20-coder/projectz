# Project Z — Hillview | Game design (P01-002)

[Verified baseline](PROJECT_BASELINE.md) · [Mechanic DTOs and acceptance](GAMEPLAY_SYSTEMS_SPECIFICATION.md) · [Decision register](DESIGN_DECISION_REGISTER.md). Authoring target is a first-person single-player browser survival game, not an assertion of release readiness. New creative, tuning and campaign ideas below are proposals unless the register records an explicit requirement.

## Identity and direction

**Project Z — Hillview**: grounded, atmospheric survival in a compact authored suburban town. Play the person trying to make an ordinary place survivable, not a hero clearing a map. Intended audience (proposed): desktop players who enjoy exploration, low-information threats and deliberate inventory choices. The differentiator is a small interconnected town that remembers what the player did, with handmade interiors, believable objects and routes worth learning.

1. **Read the place.** Geography and light provide information without constant markers. A locked or noisy approach matters more than an arbitrary level gate.
2. **Make scarce resources count.** Weight, time, condition and exposure compete; every transfer has a source and a destination.
3. **Leave a trace.** Doors, depleted shelves and placed inventory retain state across distance and reload; streaming is invisible to the story.
4. **Readable realism.** First-person eye-height, controlled motion, small contextual HUD, honest loading and native WebGL2. Believable consequences over medical or physics simulation for its own sake.

Single-player, local-origin persistence, keyboard and mouse as verified scope. A host-settings menu is not confirmation of mobile, controller, network or cloud-save support. Movement and interaction retain current bindings unless a later tested accessibility change is approved. Rendering detail cannot change authoritative threats or loot.

## Narrative and environmental storytelling

The verified setting is Hillview, a nine-district authored town with abandoned homes, interrupted services and infected. **Proposed lore:** collapse is recent enough that possessions look left rather than excavated; its cause remains unexplained in the slice. The survivor wakes in an ordinary residence with limited supplies and no institutional mission. Use small interrupted routines in object arrangements, electricity, damaged barriers and room occupancy. Ambiguous details can reward return visits; no mandatory cutscenes, lore collectibles or supernatural origin are in initial scope. Infected are physical threats with readable reactions, not exposition. Decide duration and spoiler boundary under DEC-02 before persistent narrative content.

## Core loop across time

| Horizon | Decisions and example | Consequences to preserve |
|---|---|---|
| Moment to moment | Explore → read exits, footing and threats → choose crouch, sprint, light, search or disengage. | Shorter approaches trade exposure for stamina/noise; a full pack cannot take another item. |
| One outing | Scavenge and harvest → choose high-value items → deal with injury/thirst → craft or retreat. | A missed pickup stays on its original ledger; damage and expenditure are real. |
| Daily routine | Return to known shelter → treat/rest, secure or organize stock → save → choose the next trip. | Use actual time and carried supplies; no unattended mandatory clock or unbounded refill. |
| Long term (proposed) | Progress from knowing routes to maintaining shelter, tools and supply independence. | Independence and resilience, not a new map, XP grind or scripted boss. Endgame success may be maintaining a safe repeatable routine; owner decides. |

## Player, world and presentation

Movement, water transitions, reach, targeting, injuries, equipment, thresholds and feedback are specified in the [mechanic specification](GAMEPLAY_SYSTEMS_SPECIFICATION.md). First-person hands/camera and donor animation evidence do not establish a whole-body rig. Prefer a deliberate one-action targeting path; retain separate walkable, interactable and loot eligibility. Inventory, lighting, crafting and pause remain over real game state, not static simulation placeholders. Title and pre-world artwork must be lightweight and based on approved sources; in-game render captures are preferred for new cinematic plates. Readability, focus management, reduced motion, noncolor cues and honest status take priority over cinematic duration. Sound direction is provisional, licensed only, and never the sole critical signal.

## Threat, progression and balance direction (proposed unless verified separately)

Infected should notice players through readable sight/noise, alert, pursue, lose the player, search and settle. Distance scheduling changes update frequency, not final ledger authority. Wildlife primarily establishes ecology and risk/reward: hens around farm, crocodile hazard in the estuary. Keep authored locations and exact legal resource roles; no arbitrary wildlife farm. Lead players from common household supplies toward higher trip costs and specialized facilities. Buildings supply shelter, storage and useful navigation choices; barricades, construction, water capture and farm loops are later scope unless slice owners explicitly approve a reduced behavior.

Difficulty can change scarcity, detection pressure, injury and recovery parameters, not map dimensions, rendering, right-to-save or hidden respawns. Store named parameters in one versioned balance model and compare equivalent routes/seeds; preserve existing shipped constants until a measured design change. No final pressure multipliers or progression rates are authorized here.

## Stage boundaries

| Stage | Proposed scope |
|---|---|
| Vertical Slice V1.0 | One complete native survival outing from the A01 area through resources and an infected encounter, into woodland/waterfront and back for rest, save and fresh-browser Continue. Clothing/backpack acceptance requires actual supported interaction. |
| Public alpha | Repeatable routes across A–I, representative furnished interiors, coherent survival/loot/UI/save, docked scope for unfinished simulation, audio/accessibility baseline and verified native performance. |
| Beta | Broader supported hardware/routes, robust balance, deeper validated survival, ecological and shelter systems, migration and soak. |
| Version 1.0 | Polished authored Hillview and accepted resource independence; no implied map expansion or multiplayer. |
| Future | Vehicles as gameplay, expanded maps, multiplayer, NPC factions, elaborate procedural quests and any systems without owner authorization. Preserve existing donor work; do not activate it merely because it exists. |
