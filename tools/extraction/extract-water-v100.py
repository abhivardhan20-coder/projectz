#!/usr/bin/env python3
"""Extract the unmodified V100 numerical routines without executing the demo."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

ap = ArgumentParser(description=__doc__)
ap.add_argument("donor", type=Path)
ap.add_argument("--out", type=Path, default=Path("game/src/systems/water/donor-v100.mjs"))
args = ap.parse_args()
raw = args.donor.read_bytes()
source = raw.decode("utf-8")
start = source.index("const DEFAULT_SETTINGS=Object.freeze(")
end = source.index("function batchWorkerSource()", start)
body = "\n".join(line.rstrip() for line in source[start:end].splitlines()).strip()
out = f"""/* Project Z — Water Physics Laboratory V100, authored numerical routines.
 * Source SHA-256: {sha256(raw).hexdigest()}
 * Generated with tools/extraction/extract-water-v100.py.
 * No standalone renderer, UI, vehicle/character rig, or worker is included.
 */
{body}

export {{DEFAULT_SETTINGS,createPhysicsCore,runBatchExperiment}};
"""
args.out.parent.mkdir(parents=True, exist_ok=True)
args.out.write_text(out, encoding="utf-8")
