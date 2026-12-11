# Asset work measurements

| Measured authoring view | Triangles | Draw calls | Live mesh material instances |
|---|---:|---:|---:|
| A01 house | 11,062 | 25 | 25 |
| Converted basin faucet, last registry variant | 444 | 8 | 2 |
| Chicken R08, last registry variant | 5,884 | 1 | 1 |

These are [actual gallery submissions](../qa/evidence/phase-04/gallery-inspection.jsonl), before guides, not rendered-frame times, VRAM or native gameplay work. Previous [nine district scenes](../qa/evidence/phase-03/district-browser.csv) used the 1920×1080 gameplay buffer on software WebGL2. For production compare the same asset settings, scenes, camera, activity, seed and actual reference GPU; record triangles/vertices, textures/material counts, prepare latency, frames P50/95/99 and memory/repeated disposal. No physical GPU certification.
