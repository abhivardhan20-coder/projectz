# Graphics context recovery
When a browser loses its WebGL2 context, the current session switches to its
existing Canvas 2D renderer. The main menu stays usable if the player already
returned there, and an open inventory or other panel stays open. The fallback
stops WebGL-only lighting and atmosphere updates; movement, door state and the
save format are unchanged. Reopen the page to retry WebGL.

Use a fresh browser profile. The release harness simulates a real graphics
context loss with the browser's `WEBGL_lose_context` extension:
- `PZ_TEST_CONTEXT_LOSS=menu node tools/qa/release-browser.cjs candidate`
  verifies that Continue is accessible from the main menu after loss.
- `PZ_TEST_CONTEXT_LOSS=inventory node tools/qa/release-browser.cjs candidate`
  verifies that the inventory is not replaced by the pause overlay.

Both routes check actual 2D canvas pixels, movement, the open starting door,
inventory, and a saved position loaded again on the same page. Use
`production` in place of `candidate` to exercise the public deployment with
a disposable save, never the player's own data.
