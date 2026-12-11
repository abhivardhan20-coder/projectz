# AI decision work bounds

At the current roster size, one local decision examines at most 24 distances, advances at most four actors, allocates at most one skinned actor, and tests at most three straight/shared-collision local alternatives per movement attempt. The decision clock is 10 Hz; local transforms interpolate on render. These are source-backed operation caps, not physical GPU frame-rate data.
