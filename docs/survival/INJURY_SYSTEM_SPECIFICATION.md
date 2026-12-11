# Fictional health and bleeding

Existing schema holds normalized health and aggregate bleeding (0–100); [shared damage](../../game/src/gameplay/player-vitals.mjs) clamps nonnegative finite hits. Bleeding adds bounded fixed-tick damage independently of deprivation; it has no saved lesion list or body-region timer. Do not infer an approved anatomical or animation model from aggregate state. A treatment input commits only through the current [medicine contract](MEDICAL_TREATMENT_CONTRACT.md).
