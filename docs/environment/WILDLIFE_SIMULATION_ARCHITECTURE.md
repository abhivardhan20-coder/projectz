# Native wildlife authority

Existing G01 flock and estuary-specific behavior modules share the host step, actor/save ledger and native view lifecycle, not a universal animal controller. View selection, rig qualification and bounding LOD are read-only. Estuary render and diagnostics now read actors without initializing one after loss/replacement of a ledger entry. An invalid existing actor fails closed rather than silently spawning a replacement. Only the existing simulation initialization policy may create an absent ID. No new combat, populations or species.
