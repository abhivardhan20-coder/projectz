#!/usr/bin/env python3
"""Inventory a trusted-by-location, unexecuted ZIP and validate native dependencies."""
import argparse
from collections import Counter, defaultdict
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path, PurePosixPath
import stat
from zipfile import ZipFile

MAX_MEMBER = 64 * 1024**2
MAX_TOTAL = 512 * 1024**2
MAX_DEPTH = 4
MAX_FILES = 10000

def safe_name(name):
    p = PurePosixPath(name)
    if p.is_absolute() or not name or any(c in name for c in ('\\', '\x00', ':')) or any(x in ('', '.', '..') for x in name.rstrip('/').split('/')):
        raise ValueError(f'Unsafe archive path: {name!r}')

def digest(b):
    return sha256(b).hexdigest()

def audit(path):
    files, exact, aliases, dependency_use = [], defaultdict(list), {}, defaultdict(list)
    tally = 0
    def visit(blob, parents=(), depth=0):
        nonlocal tally
        if depth > MAX_DEPTH:
            raise ValueError('Nested ZIP depth limit exceeded')
        with ZipFile(BytesIO(blob)) as z:
            seen = set()
            for i in z.infolist():
                safe_name(i.filename)
                mode = stat.S_IFMT((i.external_attr >> 16) & 0xffff)
                if mode not in (0, stat.S_IFREG, stat.S_IFDIR) or i.flag_bits & 1:
                    raise ValueError(f'Unsupported member: {i.filename}')
                if i.is_dir():
                    continue
                key = i.filename.casefold()
                if key in seen:
                    raise ValueError(f'Duplicate or case-colliding path: {i.filename}')
                seen.add(key)
                tally += i.file_size
                if len(files) >= MAX_FILES or i.file_size > MAX_MEMBER or tally > MAX_TOTAL:
                    raise ValueError('Archive expansion limits exceeded')
                data = z.read(i)
                name = '!'.join((*parents, i.filename))
                sha = digest(data)
                files.append({'path': name, 'bytes': len(data), 'sha256': sha})
                exact[sha].append(name)
                if i.filename.lower().endswith('.zip'):
                    visit(data, (*parents, i.filename), depth+1)
    if path.stat().st_size > MAX_MEMBER:
        raise ValueError('Archive size exceeds limit')
    outer = path.read_bytes()
    visit(outer)
    direct = [f for f in files if '!' not in f['path']]
    roots = {f['path'].split('/')[0] for f in direct}
    if len(roots) != 1:
        raise ValueError('Expected exactly one checkpoint root')
    root = roots.pop() + '/'
    native_dir = root+'public/assets/native/'
    dep_errors, assets = [], []
    with ZipFile(BytesIO(outer)) as z:
        inventory = json.loads(z.read(root+'game/data/native-assets.json'))
        factories = json.loads(z.read(root+'game/data/factory-sources.json'))
        payloads = {f['path'][len(native_dir):]:f for f in direct if f['path'].startswith(native_dir)}
        for k,p in payloads.items():
            if k.rsplit('.',1)[0].isascii() and len(k.rsplit('.',1)[0]) == 64 and k.rsplit('.',1)[0] != p['sha256']:
                dep_errors.append(f'Content-addressed filename mismatch: {k}')
        for a in inventory['assets']:
            source_id=a['id']
            if source_id in aliases:
                dep_errors.append(f'Duplicate native ID: {source_id}')
            aliases[source_id]=a['manifest']
            ref=a['manifest']
            if ref not in payloads:
                dep_errors.append(f'Missing descriptor: {ref}')
                continue
            if a['convertedSHA256'] != payloads[ref]['sha256']:
                dep_errors.append(f'Descriptor hash differs: {ref}')
            d=json.loads(z.read(native_dir+ref))
            refs=[d.get('geometryBuffer'),*[x['file'] for x in d.get('images',[])]]
            for name in [ref, *refs]:
                if name not in payloads:
                    dep_errors.append(f'{source_id}: missing {name}')
                else:
                    dependency_use[name].append(source_id)
            assets.append({'id':source_id,'source':a['source'],'descriptor':ref,'sha256':payloads[ref]['sha256'],'geometry':refs[0],'images':refs[1:],
                'licenseStatus':a.get('licenseStatus','unknown'),'materials':len(d.get('materials',[])),'skinCount':len(d.get('skins',[])),
                'animationClips':[c.get('name') for c in d.get('clips',[])],'stats':a.get('stats',{})})
    packages=[]
    nested=root+'references/PZ-Alpha.zip!'
    for p in inventory['packages']:
        matches=[f for f in files if f['path'].startswith(nested) and '!' not in f['path'][len(nested):]
                 and f['path'].rsplit('/',1)[-1] == p['package']]
        if len(matches)!=1 or matches[0]['sha256']!=p['sha256']:
            dep_errors.append(f'Source package identity mismatch: {p["package"]}')
        packages.append(p)
    return {'archive':path.name,'bytes':len(outer),'sha256':digest(outer),'files':files,
            'counts':{'outer':len(direct),'allIncludingNested':len(files),'sourcePackages':len(packages),'factoryAndAuthoringRecords':len(factories),
                 'nativeRecords':len(assets),'nativeFiles':len(payloads),'textures':sum(k.lower().endswith(('.png','.jpg','.jpeg','.webp')) for k in payloads),
                 'geometryBuffers':sum(k.endswith('.bin') for k in payloads),'exactDuplicateGroupsAllLayers':sum(len(v)>1 for v in exact.values()),
                 'exactDuplicateGroupsRuntime':sum(n>1 for n in Counter(f['sha256'] for f in payloads.values()).values()),
                 'pendingRightsConversionRecords':sum('pending' in a['licenseStatus'] for a in assets)},
            'packages':packages,'factories':factories,'assets':assets,'payloads':payloads,'unreferencedPayloads':sorted(set(payloads)-set(dependency_use)),
            'exactDuplicates':{k:v for k,v in exact.items() if len(v)>1},'dependencyErrors':dep_errors}

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive',type=Path)
    parser.add_argument('--output',required=True,type=Path)
    args=parser.parse_args()
    report=audit(args.archive)
    args.output.write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
    print(json.dumps(report['counts'],indent=2))
    if report['dependencyErrors']:
        raise SystemExit('\n'.join(report['dependencyErrors']))
