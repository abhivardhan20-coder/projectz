# L66 technical reconstruction brief · revision 01

Accepted **palette reference**: [PZ-L66-blueprint.png](PZ-L66-blueprint.png).
A human-readable palette guide, not channel data, baseline reflectance measurements or dimensional authority.
The rendered title contains the cosmetic spelling “HHILLVIEW”; production identifiers do not.
Use all 24 panels in order. Do not derive normals or roughness from the lit pixels, bake the text into
a texture, or interpret the beveled slabs as full asset shape specifications.

| Panels | Reference cues | Native design direction |
|---|---|---|
| 01–06 | Gray-black asphalt aggregate, pitted gray concrete, offset red brick mortar, pale ivory plaster, and near-white drywall; glazed warm square tiles | Flat periodic macro/fine noise over palette; scattered angular asphalt chips, sparse rounded concrete pits, six staggered brick courses per vertical tile, contrasting mortar and bevel risers, smooth drywall, recessed low-gloss tile grout |
| 07–12 | Horizontal grain and knot in honey oak; lighter plywood; crystalline galvanized steel; chipped green steel; oxide and gray substrate; stippled charcoal rubber | Periodic directional grain with warp and local knot, separate plain plywood grain, Voronoi spangle, suspended paint wear, warm oxide patches on a gray palette, restrained microtexture on mostly matte rubber |
| 13–18 | Clear and frosted glass are different; crumbly soil, damp mud, gravel pebbles and deeply striated bark | Transparent local tint and two distinct roughness/opacity levels, directional lows for darker wet mud, ordered cell profiles for clods and gravel, directional ridges with bark valleys |
| 19–24 | Short dull grass, cracked brown leather, diagonal indigo denim, light canvas, two polymer colors | Grass tile supplements geometry and is never a replacement for grass instances. Keep leather relief shallow, twill distinct from crossed canvas, and plastic grains on separate off-white and charcoal palettes |

Use native Three.js r170 MeshStandardMaterial with sRGB albedo, non-color tangent normal,
and non-color roughness packed in G; pack optional AO in R but don't assume UV1 exists.
Scalar metalness can differ by surface category. Glass opacity and lack of transmission
are deliberate low-cost baseline behavior, not a measured optical simulation.
Wetness must darken porous substrates, produce a smoother lobe and leave the dry lease
unchanged. Wear should softly age color without a unique shader program per prop.
Use repeatable, seeded patterns rather than photographed or externally hosted images.

Use one complete tile with the module's tileMetres width and height. Keep geometry local
and meter-based, Y up for asset hosts; UV scale belongs to the geometry/caller so other
pooled leases never change. A material has no mover pivot, collision or save authority.
Batch state into five nominal steps of wetness and wear from 0 to 1. Full enables albedo,
roughness and normal; reduced drops normal use; flat uses constants. One shader family can
render repeated meshes sharing the same pooled material. Bound idle leases; ensure the
last material using a shared map can free it and repeated release is harmless.

The review tool must isolate one material on a flat specimen and a curved form, or show
all 24 on one board. It must offer fixed render resolution, rotate/zoom, two lenses,
profile and detail switching, wireframe, counters, and screenshot capture.
Validate deterministic texels, upload colorspace, dry/wet sharing, cleanup and repeated
creation. Compare actual rendering with the reference by color family, motif and roughness
hierarchy; exact reproduction of photographic microcracks, edge wear, caustics or
decorative decals is reserved for dedicated asset paths and not an L66 material claim.
