# Concurrent persistence

Read then compare raw payload and revision, atomically write or reject. Explicit session verification must not refresh an older observation silently. Recovery/teardown uses the exact pinned snapshot rather than the latest unrelated raw write.
