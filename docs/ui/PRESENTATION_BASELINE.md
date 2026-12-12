# P11-001 — Presentation baseline

Audited after P10-014. Existing HTML/CSS title, menu, loading, overlays, HUD and map are interactive. The public build renders native Three.js WebGL2; only UI overlays are DOM/SVG. No reference imagery is promoted in the intake. Prior long-term gameplay gates remain open.

Native software baseline passed title (eight captures), main menu (ten viewports) and New Game confirmation; the loading probe then incorrectly watched Canvas2D and failed to observe the real first frame. Fix the probe before claiming integrated presentation success.

## Revision 2 update, 12 December 2026

The historical baseline above is superseded for the title, menu and four loading layouts by [the cinematic r2 report](CINEMATIC_R2.md). The public browser test observed an actual WebGL2 draw with the HUD hidden, then verified the first-frame handoff. Prior release blockers still apply.
