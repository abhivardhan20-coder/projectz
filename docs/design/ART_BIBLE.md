# Hillview Art Bible (P01-005)

[Game design](GAME_DESIGN_DOCUMENT.md), [World Bible](HILLVIEW_WORLD_BIBLE.md), [visual acceptance](ASSET_VISUAL_STANDARDS.md), [UI](UI_DESIGN_SYSTEM.md), [audio](AUDIO_BIBLE.md). This document guides art production, not activation or approval of every sample. Exact accepted artifacts and current runtime coverage remain separately documented.

## Visual foundation

Grounded human-scale suburb, ordinary materials, threatening quiet. Prefer weather wear at edges, water exposure and touch points instead of uniform grunge or saturation. Furniture and ordinary household activity tell the story; asymmetry should not obstruct real routes. Treat close, playable silhouettes as essential. Use restrained late light and regional color without turning Hillview into a different geography. Avoid action-film spectacle, excessive gore, cartoon proportions, generic low-poly replacements, cloning obvious prop arrangements or rendering effects that obscure navigation.

| Area | Existing anchor and production intent |
|---|---|
| Built environment | [M69 homes](../../authoring/blueprints/forge/world/M69-houses.svg), [apartments](../../authoring/blueprints/forge/world/M69-apartments.svg), [civic spaces](../../authoring/blueprints/forge/world/M69-civic.svg). Real door/stair/ceiling/room scale, load-bearing appearance, honest modular seams, worn surfaces, doors where the navigation model actually permits them. |
| Infrastructure and street | [Road](../environment/MODULAR_ROAD_INTEGRATION.md), [traffic](../environment/TRAFFIC_R03_INTEGRATION.md), [utility](../environment/UTILITY_R02_INTEGRATION.md). Preserve aligned surface boundaries and function; believable dirt/weathering but readable crossing/edge cues. |
| Ecology | [woodland](../environment/INTERACTIVE_WOODLAND.md), [conifers](../environment/INTERACTIVE_CONIFERS.md), [bamboo](../environment/INTERACTIVE_BAMBOO.md), [grass](../environment/INTERACTIVE_GRASSLAND.md), [clutter](../environment/CLUTTER_R01_INTEGRATION.md). Keep owner-approved close individual-leaf and botanical source variants where available; release status is per revision, not blanket parity. Irregular crowns, authentic leaf distribution and age/flowering, rooted plants, sanctioned wet habitats, no drift onto access paths. Preserve growth/wind/material logic while reducing distant work. |
| Equipment and interiors | [Asset catalog](../assets/ASSET_CATALOG.md), [wearables](../asset-integration/wearable-r05-integration.md), [workshop](../environment/WORKSHOP_R03_INTEGRATION.md). Match scale and the actual used grip/swing/drawer envelope. Contained stock should look depleted when depleted; a photograph does not change quantities. |
| Characters/wildlife | [Infected](../environment/INFECTED_SURVIVAL_PASS.md), [estuary wildlife](../environment/ESTUARY_WILDLIFE_PASS.md), [scale survey](../../authoring/blueprints/forge/world/M70-scale-reference.svg). Grounded anatomy, plausible alert/attack/locomotion, fixed attachments stable in pose and cross-LOD. Clothing weight/fit and equipment should read at eye distance; verify binding before claiming a playable survivor. Readable damage states without redundant decals or gore. |

## Light, weather and world readability

- Day: physically believable solar direction and cool/warm balance, interior versus exterior values. Dawn/dusk: readable shapes and routes, restrained fog/haze. Night: allow true darkness but protect critical doorway, steps and interactable silhouettes; test real screen read, don't add gratuitous flood lights or bloom.
- Weather: rain should alter wetness, puddles and water interaction without uniform mirror finish. Storm/thunder and stronger atmospheric grading are proposals until tuned. Preserve approved material responses and assume reflections/shadows have explicit cost, cull distance and ownership.
- Match exposures and authoritative time/weather across reviews; compare low and high at the same true framebuffer. Viewports and adaptive LOD are not permission to blur normal motion or discard approved near geometry.

## Literature and approval

Use actual game scene captures ([capture harness](../../tools/qa/cinematic-capture.cjs)) for grounded environment references and approved UI manifest/authoring records for branding. [Asset rights](../assets/ASSET_LICENSE_STATUS.md) and original checksums travel with each asset. Uncommitted branches, stills and concept sets are candidate references, not art drop licenses. No art/assets were regenerated or replaced in this phase. Actual part geometry, exact palette application and audio direction are subject to scoped review, not approved by this Bible.
