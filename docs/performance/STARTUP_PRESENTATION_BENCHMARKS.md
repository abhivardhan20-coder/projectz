# Startup presentation measurement

The Playwright registry/artwork fixture deliberately holds real requests to capture states. Its elapsed times are not unbiased startup timings. It observes the first native 1920×1080 draw, rejecting decoration and Canvas2D as proof; real-device timings remain separate.
