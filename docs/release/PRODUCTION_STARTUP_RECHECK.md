# Production startup recheck

Source: `8bd02e2f46540c89b573ec9c8bb25c5f8950c9cf` on `main`. This change only affects QA tools and tests; the shipped WebGL renderer, game logic, layouts and assets are unchanged.

- Before: the startup check could spend its deadline waiting on software-rendered pointer input or compositor capture. A keyboard retry exposed a separate reload race: the title screen could consume Enter while the visible menu was still inert.
- After: QA waits for a visible, enabled, non-inert control and verifies focus before sending a real keyboard event. The graphics check grabs the actual paused gameplay camera at 1920 × 1080 and rejects blank images. The public entry test still requires a composited screenshot and now independently asserts the WebGL drawing-buffer size.
- Validation: Node 22.24.0, Playwright 1.56.1, Chrome for Testing headless 141.0.7390.37, Linux ANGLE/SwiftShader. The full existing Node suite (669 tests) and both new QA helper tests passed. The keyboard activation was also verified in a real Chromium page with an inert-to-interactive transition.
- Public smoke passed native 1080p startup, A01 door interaction, walking through the entrance, IndexedDB save/Continue, the module worker under the packaged CSP, and a composited screenshot. It used packaged files and the Vercel header policy on a disposable test origin, not the actual production deployment.
- Asset validation covered 29 packages, 53 entries and 87 native IDs. All 28 source provenance checks passed. World regeneration verified the existing ten artifacts. The dependency audit reported zero advisories. The public build remained 429 files / 31,291,969 bytes, with unchanged manifest SHA-256 `778a83a04f34dd49b5e9ce54ee9dc2b5646d179cd33a25af0909164af8b73141`; no budget increase.

**No production promotion.** These are software-rendered checks, not hardware FPS or soak certification. The [mandatory gates](../qa/FINAL_RELEASE_ACCEPTANCE_MATRIX.md) are not all met. No exact release candidate or approval exists, and the Vercel public alias still serves `cfb7f6b`.

## Startup and live playtest results

- The pinned graphics startup check passed all three cases: transient WebGL2 failure and retry, deliberate denial followed by explicit recovery, and the legacy `renderer=2d` URL. The candidate never requested a 2D gameplay context. Each case verified movement and door interaction, saved and reloaded the original position, and captured a nonblank native frame. Actual buffer size stayed 1920 × 1080 at the five specified viewport checks. Same-document restart also passed in the denial and legacy-URL cases.
- A separate interactive playtest of the existing public alias opened a new session in the cloud browser without writing a save. Its HUD explicitly displayed **2D compatibility mode**. The starter door toggled, movement cleared the door prompt, and inventory opened, but the live build does **not** satisfy the no-2D requirement. This observation applies to the already-live older deployment, not the packaged candidate.
- This report does not certify the nine-scene workload, hosted Actions, a physical GPU, overall progression, blueprint/access acceptance, production audio or distribution rights. Keep the current provider alias unchanged until an exact release candidate meets its acceptance policy.
