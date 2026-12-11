# P11-009 — Field map

The existing 2D map is a read-only overlay, never a gameplay renderer. Cache authored terrain, site marks and roads per document; each open draws only a fresh composite and player marker. Preserve exact canonical geography.
