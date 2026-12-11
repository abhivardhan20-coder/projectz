# Hardware and browser support — proposed qualification

[Performance budgets](PERFORMANCE_BUDGET.md) · [Profile protocol](ENGINE_PROFILE_PROTOCOL.md). No physical tier is certified by this phase. A device must prove WebGL2 and complete native Full HD, behave through context recovery, and pass its agreed pacing target. Unsupported devices receive clear retry/error rather than automatic 2D or bogus 1080p.

| Tier | Candidate configuration (not measured) | Qualification |
|---|---|---|
| Historical comparison | RTX 2050 / 4 GB, 16 GB RAM, 1080p; historical 60 normal / 45 demanding aim, not an accepted result. | Reproduce older visual target as separate route on actual hardware; owner decides whether this is binding. |
| Proposed entry | Laptop Iris Xe-class device, 16 GB dual channel, 1080p. | Run controlled full-HD Low and Auto. Possible minimum only if measured and accepted; not a blanket iGPU support claim. |
| Proposed recommended | Ryzen 5 5600 / RTX 3060 12 GB / 16 GB RAM, 1080p. | Compare Auto with fixed-quality control, p95/p99, native resolution, repeatable 60-min soak. |

First validation candidates: maintained desktop Chromium builds on Windows and one secondary desktop OS, with exact versions, driver and physical GPU recorded. Firefox/Safari, mobile, touch and controller are not promised from Chromium fixtures. Test browser zoom, DPR, fullscreen, alt-tab/context loss, native-depth probe, same-origin persistence and safe denial. Record warm/cold cache, viewport, drawing buffer, preset, actual renderer, machine and browsing policy. Owner must decide browser versions and min/recommended hardware after the evidence, not from labels.
