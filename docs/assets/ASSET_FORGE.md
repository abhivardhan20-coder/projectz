# Project Z asset forge

This is the working record for the F28–N72 reconstruction brief, not a new
game or a replacement for the existing asset catalog. [Production tracker](../../game/data/assets/production-tracker.json)
keeps all 45 families and their requested deliverables. Existing source paths
are reuse leads, not claims that an asset meets the new brief.

## Authority and order

- Work targets `abhivardhan20-coder/projectz`. Legacy projects are read-only.
- The shipped layout is an authored 100 × 100 logical grid, mapped to 300 ×
  300 metres. Keep the existing plan, collisions, coordinate transforms, and
  save origin. A literal 100-metre physical map is a separate reconciliation,
  not an automatic rescale.
- M68–M70 and L66 establish shared geometry and shading references. F28
  establishes a reusable vehicle platform; other vehicle types follow it.
  Reuse the shipped native vegetation and other families rather than quietly
  adding competing factories, state authorities, or render loops.
- Generated images are visual references. Authoritative measurement comes
  from validated dimensions, authored spatial data, and measured mesh bounds.
- New standalone galleries live outside the public game payload. No Vercel
  deployment or change to the game's active placements from this checkpoint.

## Evidence rules

An artifact counts as implemented only when a native independent factory or
host system exists. A source path, asset count, screenshot, isolated unit test,
or reference sketch alone isn't acceptance. Test geometry and lifecycle,
interaction and persistence where relevant, visual comparison in a real browser,
and resource budgets before marking a family verified. Record runtime
integration separately from viewer-only model behavior. Software WebGL
measurements are not physical GPU results. Never propagate historical source
rights to a new asset without evidence.

Update the tracker in the same commit as each completed batch. Keep source
and measurements in metres, use Y-up, and preserve stable identity across
revisions. A recorded artifact hash is immutable; link remote commit URLs at
release instead of embedding a self-referential Git SHA in its own file.

## First batch

| ID | What is in this batch | Boundary |
|---|---|---|
| M68–M70 | Deterministic world map, native plan sections and scale checks | This is a runtime-derived survey, not approval to change the artwork layout |
| L66 | 24 shared native material presets, texture pools and comparison board | Opt in from new factories; the running world is unchanged |
| F28 | Articulated sedan R01, factory and standalone viewer | No driving or live vehicle placement |
| G33 | Eight native, instanced grass presets with three LODs and an interaction viewer | Preview disturbance is not a second live grass system |

Run the [world survey](forge-world-foundations.md), [materials board](forge-materials.md),
[sedan inspection](forge-sedan.md) or [grass validation](../../authoring/blueprints/forge/vegetation/G33-grass-r01-validation.md).
These authoring tools reuse the vendored engine and do not deploy anything.

## F29 vehicle continuation

The [SUV and pickup](forge-f29.md) share F28's vehicle axis/lifecycle conventions
but have independent shells, interiors, cargo access and saves. They live in the
authoring studio only. An offline export presents real renders by default, so the
models are still visible when local WebGL cannot initialize.

## F30 commercial vehicles

The [delivery van and utility truck](forge-f30.md) add genuine cargo apertures,
an independent freight/shelving kit, and a self-contained offline viewer.
They do not alter the running game.

## F31 vehicle condition variants

[The F31 SUV kit](forge-f31.md) adds reversible condition states to the F29
authoring model. The native parts are isolated for preview use; other vehicle
platforms and live Hillview remain unchanged.
