# Canonical counted item definitions

The [survival item table](../../game/src/gameplay/survival-state.mjs) combines existing material and workshop definitions plus base food, supplies and utilities. It now freezes each merged definition as well as the table so names, kg and vital effects cannot be changed accidentally by a runtime caller. Existing native [visual aliases](../../game/src/gameplay/food-equipment-r03.mjs) resolve to canonical item codes rather than minting separate ones. The [production asset catalog](../assets/ASSET_CATALOG.md) is not a second inventory database.

Current rows use stable ID, name, kg, optional unit/native asset/home and consumable effects. Approved icons, per-item stack/volume, body layers, complete grip fit and condition for every category are not covered and should not be invented or migrated implicitly.
