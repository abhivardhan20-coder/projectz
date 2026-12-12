# Loading progress in Hillview

The only owner of session progress is `createLoadingPresentation`. The only owner of eligibility to play is the host. An operation can finish without making the session playable. Neither art decoding nor the title animation participates in readiness.

## Event lifecycle

`begin` acquires the generation, moves the existing status and progress elements, and locks the menu. `screen` changes layout within the same generation. `stage` accepts an operation, optional measurement and optional metadata. `settle` records the outcome and `finish` returns the semantic elements and focus ownership. The UI keeps one immutable latest event. Local QA with `envDiagnostics=1` can observe `hillview-loading` on window. This uses the existing restricted diagnostics path. No history is collected in the game.

| Field | Meaning |
| --- | --- |
| generation, serial | Unique session attempt and operation number within it |
| screen, phase | Current composition and work scope |
| operation, message | Operation key and player label. Atomic operations default to their label |
| status | pending, running, completed, skipped, failed or cancelled |
| completed, total, unit | Integer numerator, positive denominator and unit label, or null for unknown work |
| timestamp, resource, failure | Monotonic browser milliseconds and optional resource key or short failure reason |

The HTML progress element has no value for unknown work. Its moving highlight communicates activity only. Reduced motion freezes that highlight. Known work sets max and value directly. The status announces operation changes. Rapid numbers are visual and available through the native progress element, outside the status live region. Duplicate observations cannot add units. Invalid ranges throw, stale owners are ignored and failed or cancelled work cannot advance. A partial batch superseded by a different operation closes as skipped. Completion of an incomplete measured scope is rejected.

## Where the numbers come from

* Registry entries count after metadata checks and insertion into the unique map. The host publishes every 32 records and the final count. No promise of having decoded the whole library is made. Each shared template still validates its descriptor, geometry and images on demand. The count of future lazy requests is unknown.
* Ground tiles count after their geometry and mesh have been assembled. Road modules count after their transformed geometry, height triangles and vegetation records have been collected. Sector assembly is separate. Synchronous consumers drain the same generators. The host yields to the browser between construction steps when the current slice exceeds 14 ms. Time only decides when to repaint.
* A stream batch uses the actual unique candidates admitted by ChunkStream after applying membership, cache, in-flight and concurrency limits. A unit counts after successful publication in the current epoch. Sites include furnishing, collision checks and any saved state restoration. An aborted, evicted or rejected result adds nothing. Separate batches can each reach their own maximum. Only the spawn cell and its overlapping sites have to be traversable. Nearby preparation continues in play.
* Save inspection, revision comparison, state binding, GPU setup, water activation and first draw are atomic or have no reliable denominator. They remain indeterminate. No startup-wide percentage or ETA exists.

## Safety boundaries

Continue uses read-only inspection, positive health, compatibility validation, explicit recovery consent when needed and the observed-revision comparison. The same generation survives panel closure, renderer setup, saved state binding and streaming. Cancellation restores the menu or previous panel. New Game still inspects, confirms replacement and checks for a concurrent revision before leaving the old session. There is no save write in the loading controller. Recovered sessions require manual save.

Before handoff the host checks the current generation, required water, collision support including existing crouching and swimming rules, scene, perspective camera and the final prepared cell. It projects the real environment and submits the existing WebGL2 renderer. A lost context, noncompliant drawing buffer or empty draw statistics prevent handoff. This is a submission check, not a physical display scanout measurement. The HUD and simulation start only after success. On failure the session is cleaned up and the menu offers its normal retry route. A failed module graph offers reload. Missing plates and marks retain a dark background and readable text. Background tabs use a task yield and visibility changes abort pending animation-frame waits.

See [the r2 report](CINEMATIC_R2.md) and [the browser event trace](../qa/presentation/r2/held-operations.json).
