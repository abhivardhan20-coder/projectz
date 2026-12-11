# Character assets

[Clothing R01](../../game/src/assets/characters/clothing/clothing-r01/index.mjs) provides native garment geometry and a demonstrator; it does not certify a complete playable body rig or garment fit in every game pose. Existing player state/camera remains unchanged. [Infected rendering](../../game/src/world/infected-view.mjs) uses native character variants with separately controlled look/animation. Preserve independent entity identity, grounded proportions and outfits; don't rebuild a working rig based on a cosmetic name. No new humanoid variant or AI was introduced.
