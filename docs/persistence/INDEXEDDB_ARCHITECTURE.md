# P12-003 — IndexedDB authority

One existing version-1 database and store, with current, previous and revision records. Session operations share the existing db connection and transaction helpers. A retired open request cannot replace a newer connection.
