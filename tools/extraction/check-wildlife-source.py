#!/usr/bin/env python3
"""Read archived source offline; verify every authored R08 accessor and R04 factory."""
import base64, hashlib, json, pathlib, struct
root = pathlib.Path(__file__).resolve().parents[2]
source = root / "authoring/wildlife"
dest = root / "public/assets/native"
sha = lambda b: hashlib.sha256(b).hexdigest()
croc = (source/"crocodile-r04/source/estuary_crocodile_R04(2).html").read_bytes()
assert sha(croc) == "ba138cab1e778ffc05c753fc3dcc687178bdc27f2f3617487fd5b75009f2b046"
core = croc[croc.index(b"const PI=Math.PI"):croc.index(b"window.EstuaryCrocodile=")]
native = (root/"game/src/assets/animals/crocodile.mjs").read_bytes()
assert core == native[native.index(b"const PI=Math.PI"):native.index(b"\nexport ")]
print("R04 factory:", len(core), sha(core))
hen = (source/"chicken-r08/source/chicken-r08-three(1).html").read_bytes()
assert sha(hen) == "26ae070094ae8b319a1c5f64af8c291cda09116203a4296fb6b6613e7c9d7950"
s=hen.decode("utf-8"); payloads,_=json.JSONDecoder().raw_decode(s[s.index("[",s.index("const data=")):]);assert len(payloads)==3
types = {5120:("Int8Array",1),5121:("Uint8Array",1),5122:("Int16Array",2),5123:("Uint16Array",2),5125:("Uint32Array",4),5126:("Float32Array",4)}
sizes = {"SCALAR":1,"VEC2":2,"VEC3":3,"VEC4":4,"MAT4":16}
paths = {"rotation":"quaternion","translation":"position","scale":"scale","weights":"morphTargetInfluences"}
for i,payload in enumerate(payloads):
    b=base64.b64decode(payload,validate=True);assert struct.unpack_from("<4sII",b)==(b"glTF",2,len(b))
    n=struct.unpack_from("<I",b,12)[0];assert b[16:20]==b"JSON" and b[24+n:28+n]==b"BIN\0"
    j=json.loads(b[20:20+n]);binary=b[28+n:];m=json.loads((dest/f"CHICKEN_R08_LOD{i}.json").read_text())
    assert sha(b)==m["sourceSHA256"]
    packed=bytearray()
    for k,a in enumerate(j["accessors"]):
        assert "sparse" not in a
        v=j["bufferViews"][a["bufferView"]];name,width=types[a["componentType"]];size=sizes[a["type"]];stride=v.get("byteStride",width*size);start=v.get("byteOffset",0)+a.get("byteOffset",0)
        packed.extend(b"\0"*(-len(packed)%4));offset=len(packed)
        for row in range(a["count"]):
            pos=start+row*stride;packed.extend(binary[pos:pos+width*size])
        assert m["arrays"][k]==dict(offset=offset,count=a["count"],size=size,type=name,normalized=a.get("normalized",False),min=a.get("min"),max=a.get("max"))
    assert len(j["accessors"])==len(m["arrays"]);assert sha(packed)+".bin"==m["geometryBuffer"];assert (dest/m["geometryBuffer"]).read_bytes()==packed
    for a,c in zip(j["images"],m["images"],strict=True):
        v=j["bufferViews"][a["bufferView"]];start=v.get("byteOffset",0);data=binary[start:start+v["byteLength"]];assert (dest/c["file"]).read_bytes()==data
        assert c["mime"]==a["mimeType"]
    for key in ("materials","textures","samplers"):assert m[key]==j.get(key,[])
    assert m["roots"]==j["scenes"][j.get("scene",0)]["nodes"]
    for a,c in zip(j["nodes"],m["nodes"],strict=True):
        assert c["name"]==a["name"] and c["children"]==a.get("children",[]) and c["model"]==a.get("mesh") and c["skin"]==a.get("skin")
        assert c["position"]==a.get("translation",[0,0,0]) and c["quaternion"]==a.get("rotation",[0,0,0,1]) and c["scale"]==a.get("scale",[1,1,1])
    for a,c in zip(j["skins"],m["skins"],strict=True):assert a==c
    for a,c in zip(j["animations"],m["clips"],strict=True):
        assert c["name"]==a["name"]
        for ch,t in zip(a["channels"],c["tracks"],strict=True):
            sampler=a["samplers"][ch["sampler"]]
            assert t==dict(node=ch["target"]["node"],property=paths[ch["target"]["path"]],times=sampler["input"],values=sampler["output"],interpolation=sampler.get("interpolation","LINEAR"))
    for a,c in zip(j["meshes"][0]["primitives"],m["geometries"],strict=True):
        assert a["attributes"]==c["attributes"] and a["indices"]==c["index"] and a["material"]==c["material"]
    print("R08 LOD",i, "verified",len(m["arrays"]),"accessors;",m["stats"])
