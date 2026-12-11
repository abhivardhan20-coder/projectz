# MEMORY LIFECYCLE ARCHITECTURE

Each session retires views, queues and leases before allowing new game ownership. Pending requests are guarded by same-generation checks.
