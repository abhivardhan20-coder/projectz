# Infected AI benchmarks

The audited playable street fixture produced 79 draw calls and 27,926 rendered triangles on both baseline and candidate. Candidate Chromium software-render samples: 37 frames, p95 316.6 ms. Not an FPS claim, native GPU run, matched speedup, or dense-scene threshold certification.

The matched deterministic impact probe cut clear-path obstruction samples from 24 to 12, with identical health, bleeding and commit outcomes. The blocked path stayed at 12 samples and dealt zero damage. Reproduce with `node tools/qa/infected-decision-probe.mjs`; [before](../qa/evidence/phase-09/combat-probes-before.json) and [after](../qa/evidence/phase-09/combat-probes-after.json).
