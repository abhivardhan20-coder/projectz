# Backup policy

Maintain one previous known-good committed payload by existing IndexedDB transaction. Retain unknown/corrupted bytes on read; never prove backup quality by replacing them silently.
