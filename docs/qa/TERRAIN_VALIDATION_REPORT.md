# P03-003 terrain validation

**Result: fixture-verified technical terrain; not full map-parity acceptance.** Inspected `d386089`, 2026-12-11 UTC.

```sh
node --test tests/civil-mesh.test.mjs tests/hillview-terrain-foundry.test.mjs
```

- The civil check generated all 100 sectors: **36,156 triangles**, **90,000 m²** of projected coverage, positive projected triangle areas, finite attributes and matching shared vertex heights and normals.
- The Foundry check compares 65 exact samples on each of 180 adjacent heightfield edges; also checks terrain type/surface profiles, grading, authored roads, positive coarse triangle area and neighbouring detail boundary samples.
- All 14 parcel pads were checked at four corners and centre against authored grade; continuous grading sampled immediately outside. This is **not** a screen/mesh inspection of all 14 assembled foundations.
- Paving and terrain share the civil base; the road test exercises actual collision support on a WR–MR curb separately. A complete streamed traversal across all terrain classes and original-source elevation tolerances remain open.
- Use the [registered map screen](evidence/phase-03/junction-screening.csv) for horizontal registration only. It is not a height overlay. Eye-level evidence is a separate presentation check, not topographic validation; no physical GPU conclusion from fixture tests.

No verified terrain runtime defect or new authorized contours were found within these fixtures; no terrain edits.
