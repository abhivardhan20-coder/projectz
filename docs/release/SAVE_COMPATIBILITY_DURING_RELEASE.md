# SAVE COMPATIBILITY DURING RELEASE

Preserve the real browser origin and owned local saves. Preview and production profiles do not share IndexedDB automatically. Use disposable seeded checks before and after any authorized promotion or rollback; do not overwrite real saves.
