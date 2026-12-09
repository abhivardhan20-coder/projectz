# Interactive bamboo

The original Interactive Bamboo V1 impulse and damped spring equations drive
the already-present Wave 02 per-culm shader. Contact uses each stand's closest
authored culm base and transforms the player from world to stand coordinates.
Motion changes feed a bounded response, then release and decay when the actor
leaves. Wind uses the game's shared strength and direction; gust onset uses
the asset's built-in gust response. Culm colliders and the placement of stands
at the estuary edge remain unchanged.

A single 16-particle visual pool uses the laboratory’s folded leaf quad and its
settling, tumbling and wind coefficients. Nearby stands only emit leaves on
normal and higher quality, and the game’s terrain stops falling leaves. Manual
cutting, breakage and persistent harvesting are not active gameplay systems.
