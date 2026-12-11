# TEST RELIABILITY REPORT

The actual startup fixture moved 0.26 m but timed out at 12 seconds under concurrent software rendering. A retry preserves the same movement threshold, graphics quality and assertion; it allows the existing managed software runner sufficient wall time. This does not relax physical timing targets.
