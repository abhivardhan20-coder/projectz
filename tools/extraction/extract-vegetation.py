#!/usr/bin/env python3
"""Extract the reviewed simulation slices; do not execute standalone HTML."""
import argparse
import hashlib
import json
import re
from pathlib import Path


def between(source, start, end):
    assert source.count(start) == 1, start
    return source.split(start, 1)[1].split(end, 1)[0]


def spring(source, marker):
    tail = source.split(marker, 1)[1]
    return [float(n) for n in re.match(r"(-?[\d.]+)\)\.addScaledVector\(\w+,(-?[\d.]+)\)", tail).groups()]


p = argparse.ArgumentParser(description=__doc__)
for name in ("grass", "woodland", "pine", "bamboo"):
    p.add_argument(name, type=Path)
p.add_argument("--output", type=Path, default=Path("game/src/systems/vegetation/laboratory-kernels.mjs"))
a = p.parse_args()
sources = {name: getattr(a, name).read_text() for name in ("grass", "woodland", "pine", "bamboo")}
trail = "class TrailField{" + between(sources["grass"], "class TrailField{", "\nconst trail=")
trail = trail.replace("extent=FIELD", "extent=300")
tree = between(sources["woodland"], "const glsl=" + chr(96) + "uniform float uTime,uStrength,uGust,uHeight,uStiffness", chr(96) + ";")
tree = "uniform float uTime,uStrength,uGust,uHeight,uStiffness" + tree
pine = between(sources["pine"], "const shader=" + chr(96) + "uniform float uClock,uPower,uGust", chr(96) + ";")
pine = "uniform float uClock,uPower,uGust" + pine
wood_k, wood_c = spring(sources["woodland"], "target.clone().sub(push).multiplyScalar(")
pine_k, pine_c = spring(sources["pine"], "target.clone().sub(push).multiplyScalar(")
bamboo_k, bamboo_c = spring(sources["bamboo"], "push.clone().multiplyScalar(")
assert (wood_k, wood_c, pine_k, pine_c, bamboo_k, bamboo_c) == (27, -6.3, 29, -6.8, -12, -3.5)
# Guard the browser/runtime boundary: only reviewed material equations and TrailField.
for snippet in (tree, pine, trail):
    assert not re.search(r"\b(window|document|fetch|import|eval|require)\b|https?://", snippet)
header = "// Generated reviewed slices of the interactive vegetation laboratories.\n"
header += "".join("// " + name + " SHA-256 " + hashlib.sha256(getattr(a,name).read_bytes()).hexdigest() + "\n" for name in sources)
body = """import * as THREE from '../../vendor/three.mjs';
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
"""
body += trail + "\nexport {TrailField};\n"
leaf_positions = between(sources["bamboo"], "pg.setAttribute('position',new THREE.Float32BufferAttribute(", ",3));pg.setIndex")
leaf_indices = between(sources["bamboo"], "pg.setIndex(", ");")
positions, indices = [[float(n) if "." in n else int(n) for n in m.strip("[]").split(",")] for m in (leaf_positions,leaf_indices)]
body += f"export const bambooLeaf=Object.freeze({{positions:Object.freeze({json.dumps(positions)}),index:Object.freeze({json.dumps(indices)})}});\n"
body += f"export const woodlandShader={json.dumps(tree)};\n"
body += f"export const pineShader={json.dumps(pine)};\n"
body += (
    "export const springCoefficients=Object.freeze({"
    f"woodland:Object.freeze([{wood_k},{wood_c}]),pine:Object.freeze([{pine_k},{pine_c}]),"
    f"bamboo:Object.freeze([{bamboo_k},{bamboo_c}])"
    "});\n"
)
a.output.write_text(header + body)
