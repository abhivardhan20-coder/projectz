# P12-011 — Migration boundaries

Retain current v1 compatibility and existing source-specific migrations. Native view changes must not require updating an intact save. Work on isolated copies and avoid revision rewrites during read.
