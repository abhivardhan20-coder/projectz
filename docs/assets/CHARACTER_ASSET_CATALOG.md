# Character assets

[Clothing R01](../../game/src/assets/characters/clothing/clothing-r01/index.mjs) provides native garment geometry and a demonstrator; it does not certify a complete playable body rig or garment fit in every game pose. Existing player state/camera remains unchanged. [Infected rendering](../../game/src/world/infected-view.mjs) uses native character variants with separately controlled look/animation. Preserve independent entity identity, grounded proportions and outfits; don't rebuild a working rig based on a cosmetic name. No new humanoid variant or AI was introduced.

## Adventurer R02

[Native development adapter](../../game/src/assets/characters/adventurer-r02/index.mjs) preserves the supplied 50,792 triangles, 5 skin definitions, 62 joint identities and 24 source clips. [Source archive](../../authoring/characters/adventurer-r02/) and [integration status](../asset-integration/adventurer-r02-integration.md). The local first-person QA path is opt-in and excludes unvalidated upper-body geometry. Not yet a certified public survivor or replacement for the infected rig.
