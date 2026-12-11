# P11-001 — Presentation baseline

Audited after P10-014. Existing HTML/CSS title, menu, loading, overlays, HUD and map are interactive. The public build renders native Three.js WebGL2; only UI overlays are DOM/SVG. No reference imagery is promoted in the intake. Prior long-term gameplay gates remain open.

Native software baseline passed title (eight captures), main menu (ten viewports) and New Game confirmation; the loading probe then incorrectly watched Canvas2D and failed to observe the real first frame. Fix the probe before claiming integrated presentation success.
