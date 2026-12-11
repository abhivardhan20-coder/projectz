# Tree deformation contract

[Native motion](../../game/src/systems/vegetation/interactive-vegetation.mjs) installs donor shader deformation on compatible attributes and bounds host-driven contact spring updates to local relevant trees. Shader offsets are presentation only; preserve trunk-base contact, static obstruction and stable owner. Use the common wind vector in asset coordinates; don't integrate every leaf as an authoritative body. Release per-instance materials at eviction without prematurely disposing shared geometry.
