# Atomic save commit

The complete current/previous/revision update is synchronous inside the readwrite callback and only succeeds after the IndexedDB commit. Errors roll back the whole write. No extra interval or database.
