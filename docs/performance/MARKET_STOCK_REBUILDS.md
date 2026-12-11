# D01 supermarket stock rebuilds
The supermarket's rendered stock rows now belong to their visual sectors as
well as the existing stock ledger. A dirty sector no longer filters all
supermarket rows to find its own. Loot reach checks also look up the relevant
fixtures directly. The original row order, stack IDs, visibility masks,
interaction distances, detail transitions and saved inventory are unchanged.

An authored D01 fixture has 5,807 stock rows across 14 sectors. Rebuilding
the sector containing the first aisle endcap now visits its 1,671 rows
instead of all 5,807 (71% fewer row visits for this sector). This is a
work-count measurement, not a frame-time or FPS claim.

Set `PZ_TEST_MARKET=1` on `tools/qa/release-browser.cjs` to seed only the
player position in a disposable browser profile. Then use the actual game
controls to take three items, save, reload, and check that the endcap stays
empty and the items remain in the player's inventory. The `upgrade` mode
reopens the previous live save using the candidate at the same origin.
