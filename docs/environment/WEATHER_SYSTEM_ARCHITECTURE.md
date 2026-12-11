# Shared weather

[Weather profiles](../../game/src/systems/environment/weather.mjs) map saved absolute world seconds to one deterministic analytic front/gust system. The host feeds samples to sky/light, water and vegetation. No separate camera-owned RNG, timer, midnight reset or persistence table. Automatic rain ramps continuously; diagnostic overrides are not a production climate chooser.
