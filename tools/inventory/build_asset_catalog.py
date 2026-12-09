#!/usr/bin/env python3
"""Generate catalog metadata, never grant rights or copy binary assets."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re

ROOT=Path(__file__).resolve().parents[2]
TARGET=ROOT/'game/data/assets'
KITS={
 'Project_Z_Preserved_Food_R01.zip':'equipment/preserved-food',
 'laundry-utility-kit.zip':'interiors/laundry',
 'living-room-kit.zip':'interiors/living-room',
 'project-z-groceries-source.zip':'equipment/groceries',
 'bath-atelier-assets.zip':'interiors/bathroom',
 'chicken-r08-three.html':'animals/poultry',
 'oak-kitchen-showcase.html':'interiors/kitchen',
 'Project_Z_HVR09_Medical_Props_R04.html':'equipment/medical',
 'Project_Z_ThreeJS_Viewer_R03.html':'equipment/food-and-props',
}
def write(name,data):
    (TARGET/name).write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
def slug(s):
    s=re.sub(r'(?<=[a-z0-9])(?=[A-Z])','-',s)
    return re.sub(r'[^a-z0-9]+','-',s.lower()).strip('-')
def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('audit',type=Path)
    d=json.loads(ap.parse_args().audit.read_text())
    if d['dependencyErrors']:
        raise ValueError('Do not index a failed donor audit')
    mappings=json.loads((TARGET/'factory-categories.json').read_text())
    rights=json.loads((TARGET/'public-rights.json').read_text()) if (TARGET/'public-rights.json').exists() else {}
    rows={}; aliases={}; deps={}
    package_modules={p['package']:[] for p in d['packages']}
    categories=dict(KITS)
    for f in d['factories']:
        src,package=f['module'],f['source'].split('!')[0]
        key=Path(src).stem
        if src.startswith('authoring/'):
            assert (ROOT/src).is_file()
            package_modules[package].append({'path':src,'role':'authoring','checkpointSha256':f['sha256']})
            continue
        group=mappings.get(key)
        if group is None and f'game/src/assets/equipment/{key}.mjs' in rights.get('embeddedFactories',{}):
            group='equipment'
        if group is None:
            package_modules[package].append({'path':None,'role':'held-embedded-factory','checkpointSha256':f['sha256']})
            continue
        categories[package]=group
        path=f'game/src/assets/{group}/{key}.mjs'
        assert (ROOT/path).is_file()
        asset_id=f'{group}.{key}.factory'
        rows[asset_id]={'id':asset_id,'name':f'{key.replace("-"," ").title()} factory','category':group,'kind':'procedural-factory',
                        'sourcePackage':package,'module':path,'legacyModule':src,
                        'rightsStatus':'owner-confirmed' if path in rights.get('embeddedFactories',{}) else 'already-in-public-repository','integrationStatus':'published-source','validationStatus':'catalogued-not-individually-rendered'}
        current_hash=sha256((ROOT/path).read_bytes()).hexdigest()
        package_modules[package].append({'path':path,'role':'procedural-factory','checkpointSha256':f['sha256'],'chosenSha256':current_hash,
            'checkpointComparison':'same-bytes' if current_hash==f['sha256'] else 'retained-current-runtime; checkpoint remains in Library'})
        deps[asset_id]={'module':path,'representation':'native-threejs'}
    for a in d['assets']:
        raw=a['id']; package=a['source'].split('!')[0].split('#')[0]
        group=categories[package]
        family=re.sub(r'(?i)_LOD\d+$|_open$','',raw)
        assert '_' in family
        part=slug(family.split('_',1)[1]) if not family.startswith('CHICKEN') else 'chicken-r08'
        asset_id=f'{group.replace("/",".")}.{part}'
        row=rows.setdefault(asset_id,{'id':asset_id,'name':part.replace('-',' ').title(),'category':group,'kind':'native-conversion-family',
            'sourcePackage':package,'rightsStatus':'owner-confirmed' if rights.get('nativeDescriptors',{}).get(raw)==a['sha256'] else 'pending-review','integrationStatus':'published-resource-not-necessarily-placed' if rights.get('nativeDescriptors',{}).get(raw)==a['sha256'] else 'checkpoint-only','validationStatus':'descriptors-and-hashes-checked','representations':[]})
        match=re.search(r'_LOD(\d+)$',raw)
        aliases[raw]={'assetId':asset_id,'representation':raw}
        row['representations'].append({'id':raw,'lod':int(match[1]) if match else None,'variant':'open' if raw.endswith('_open') else 'default'})
        deps[raw]={'descriptor':a['descriptor'],'descriptorSha256':a['sha256'],'geometry':a['geometry'],'images':a['images'],
                   'materials':a['materials'],'skins':a['skinCount'],'clips':a['animationClips'],'storedIn':'public/assets/native' if rights.get('nativeDescriptors',{}).get(raw)==a['sha256'] else 'checkpoint-only'}
    packages=[]
    for p in d['packages']:
        k=p['package']
        packages.append({'name':k,'category':categories[k],'sha256':p['sha256'],'bytes':p['bytes'],
            'nestedFiles':p['nestedFiles'],'nativeConversions':p['glbResources'],'noticePaths':p['licenseFiles'],
            'sources':package_modules[k],'status':'extraction-incomplete' if k=='oak-kitchen-showcase.html'
               else 'held-embedded-factory' if any(m['role']=='held-embedded-factory' for m in package_modules[k])
               else 'catalogued'})
    write('registry.json',{'schema':1,'readOnlyCatalog':True,'assets':sorted(rows.values(),key=lambda a:a['id']),'packages':packages})
    write('aliases.json',{'schema':1,'native':aliases,'modules':{a['legacyModule']:a['module'] for a in rows.values() if 'module' in a}})
    write('dependencies.json',{'schema':1,'resources':deps})
    write('categories.json',{'schema':1,'categories':sorted(set(categories.values()))})
    print(f"{len(packages)} packages, {len(rows)} catalog entries, {len(aliases)} historical native representations")
if __name__=='__main__':
    main()
