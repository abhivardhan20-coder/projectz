# Vegetation LOD standard

Retain high-detail species silhouette, leaf/needle volumes and characteristic branches at gameplay distance. Medium may simplify foliage; far proxy uses a well-matched native representation, not a replacement close asset. Add hysteresis as supported; reuse pooled geometry/materials and validate no decoration duplication. Anchor, collider and stable instance/resource IDs are independent of representation. Test matched cameras, animation settings, draws and disposal; do not shrink the 1080p gameplay buffer.
