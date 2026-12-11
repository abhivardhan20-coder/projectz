#!/usr/bin/env python3
"""Extract native generators as text; neither donor HTML nor embedded runtime is executed."""
import argparse, base64, hashlib, json, os, re
from pathlib import Path

id_to_key={
 "8f2f0a9846f48191a206ed2cf1d244e7":"climbing-r02",
 "0c0c0978dd308191b9b6de2b9f916022":"climbing-r01",
 "13ec31021bc48191b463559a5390a09e":"woodland-r03",
 "0cc56cd3205c8191b32860443ac08744":"bamboo-r01",
 "ebf57cfa35848191a0547d83f282d1ee":"conifer-r02",
 "493330a12a348191b91d01c2066d211c":"shrubs-r02",
 "31ba68dae03c8191a84438e9b57f95f9":"grassland",
 "e85ebd7d49008191b91d3341faebe57d":"office-r01",
 "a2cf05fb60688191827f387b0dbd5a0b":"bedroom-realistic-r02",
 "10c7c955f8e48191a193f551a75d909a":"bedroom-lab",
 "1f2cc40fcb088191b33b2f981b3987d7":"bedroom-foundry-r02",
 "50193fdaecc88191ad4a7fcd9d25a15b":"clothing-r01",
 "0a9bbd87fc7081919fe7d0ef1ae241e9":"ground-clutter",
}

compact={
 'woodland-r03':('variants','createWoodlandStructure','buildWoodlandBuffers','createBlueprintWoodlandTree','selectWoodlandLOD','deriveWoodlandStump','sampleWoodlandPlacements','createWoodlandStaticBatch'),
 'bamboo-r01':('variants','createBambooStructure','buildBambooBuffers','createBambooAsset','cutCulm'),
 'climbing-r01':('VARIANTS','createClimbingStructure','buildClimbingBuffers','createClimbingAsset','createSplineModule','pruneClimbingStructure','serializeClimbingState','restoreClimbingState','selectClimbingLOD','defaultHost'),
 'climbing-r02':('VARIANTS','createClimbingStructure','buildClimbingBuffers','createClimbingAsset','createSplineModule','pruneClimbingStructure','serializeClimbingState','restoreClimbingState','selectClimbingLOD','defaultHost'),
 'clothing-r01':('FAMILIES','VARIANTS','JOINTS','generateGarment','generateMannequin','buildOutfit','createRig','createMaterialPool','createSkinnedAsset','serializeOutfit','restoreOutfit'),
}

bundled={
 'grassland':('Botany','Field','Runtime'),
 'conifer-r02':('Structure','Geometry','Textures','Impostor','Runtime'),
 'shrubs-r02':('Maths','Mesh','Structure','Geometry','Textures','Impostor','Runtime'),
 'ground-clutter':('Maths','Mesh','Registry','Geometry','Textures','Impostor','Runtime'),
 'office-r01':('Maths','Mesh','Registry','Materials','Geometry','OfficeMaterials','Assembly','OfficeFurniture','Electronics','Clutter','Office','Batching','Rooms'),
 'bedroom-foundry-r02':('Maths','Mesh','Registry','Materials','Geometry','Furniture','Rooms'),
}
entry={
 'grassland':'Botany.REGISTRY','conifer-r02':'Structure.REGISTRY','shrubs-r02':'Structure.REGISTRY','ground-clutter':'Registry.REGISTRY',
 'office-r01':'Registry.REGISTRY','bedroom-foundry-r02':'Registry.REGISTRY',
 'woodland-r03':'variants','bamboo-r01':'variants','climbing-r01':'VARIANTS','climbing-r02':'VARIANTS','clothing-r01':'VARIANTS'
}
def outdir(key):
 if key.startswith('clothing'):return 'characters/clothing'
 if key.startswith('office'):return 'interiors/office'
 if key.startswith('bedroom'):return 'interiors/bedroom'
 if key=='ground-clutter':return 'environment/natural-clutter'
 return 'environment/vegetation'
def write(path,text):
 path.parent.mkdir(parents=True,exist_ok=True)
 path.write_text(text.rstrip()+'\n')
def extract(root,src,key):
 body=re.findall(r'<script\s+type="module">(.*?)</script>',src,re.S)
 if len(body)!=1:raise ValueError(key+' expected one module')
 dest=root/'game/src/assets'/outdir(key)/key
 note='// Native authoring source recovered from the Hillview showcase. No showcase boot code.\n'
 if key in compact:
  raw,sep,ui=body[0].strip().partition('const $=id=>document.getElementById(id)')
  if not sep or not ui.strip():raise ValueError(key+' no viewer boundary')
  if key=='bamboo-r01':
   patch_file=root/'tools/extraction/bamboo-r01-runtime-patch.json'
   if patch_file.exists():
    for edit in json.loads(patch_file.read_text()):
     if raw.count(edit['from'])!=1:raise ValueError('Bamboo R01 runtime patch no longer matches donor')
     raw=raw.replace(edit['from'],edit['to'])
  if key=='woodland-r03':
   patch_file=root/'tools/extraction/woodland-r03-runtime-patch.json'
   if not patch_file.exists():raise ValueError('Woodland R03 runtime delta missing')
   for edit in json.loads(patch_file.read_text()):
    if raw.count(edit['from'])!=1:raise ValueError('Woodland R03 runtime delta no longer matches donor')
    raw=raw.replace(edit['from'],edit['to'])
  write(dest/'index.mjs',note+raw+'\nexport {'+','.join(compact[key])+'};\nexport const models='+entry[key]+';')
 elif key in bundled:
  raw=body[0].strip(); chunks=list(re.finditer(r'^const (\w+)=\(\(\)=>\{',raw,re.M))
  if tuple(x[1] for x in (chunks[0],chunks[-1]))!=('Three','Showcase'):raise ValueError(key+' no bundle boundary')
  sections={m[1]:raw[m.start():chunks[i+1].start()].strip() for i,m in enumerate(chunks[:-1])}
  if not set(bundled[key])<=sections.keys():raise ValueError(key+' missing source blocks')
  requested=bundled[key]
  rel=os.path.relpath(root/'game/src/vendor/three.mjs',dest)
  code='\n'.join(sections[k] for k in requested)
  imports=f'import * as Three from "{rel}";\n'
  if key=='grassland':
   patch_file=root/'tools/extraction/grassland-r01-runtime-patch.json'
   if not patch_file.exists():raise ValueError('Grassland R01 runtime delta missing')
   for edit in json.loads(patch_file.read_text()):
    if code.count(edit['from'])!=1:raise ValueError('Grassland R01 runtime delta no longer matches donor')
    code=code.replace(edit['from'],edit['to'])
   imports+='import {buildRuntimeGrassAtlas} from "./atlas-64.mjs";\n'
  write(dest/'index.mjs',note+imports+code+'\nexport {'+','.join(requested)+'};\nexport const models='+entry[key]+';')
  if 'Maths' in requested:
   shared=root/'game/src/assets/native/showcase-maths.mjs'
   shared_src=sections['Maths']+'\nexport {Maths};'
   if shared.exists() and shared.read_text().rstrip()!=shared_src.rstrip():raise ValueError('Maths candidate differs')
   write(shared,shared_src)
   idx=dest/'index.mjs'
   shared_rel=os.path.relpath(shared,dest)
   idx.write_text(idx.read_text().replace(sections['Maths'],f'import {{Maths}} from "{shared_rel}";',1))
 else:
  frames=re.findall(r'<script\s+type="importmap">(.*?)</script>',src,re.S)
  if len(frames)!=1:raise ValueError(key+' missing import map')
  imports=json.loads(frames[0])['imports']
  for name,url in imports.items():
   if not re.fullmatch(r'pz-bedroom/[a-z-]+\.mjs',name) or not url.startswith('data:text/javascript;base64,'):raise ValueError(name)
   inner=base64.b64decode(url.partition(',')[2],validate=True).decode('utf8')
   inner=inner.replace("'pz-bedroom/","'./").replace('"pz-bedroom/','"./')
   if name.endswith('/index.mjs'):inner+="\nexport {catalog as models} from './catalog.mjs';"
   write(dest/name.split('/')[-1],inner)
 return (dest/'index.mjs').relative_to(root).as_posix()
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('inputs',type=Path);a=p.parse_args()
 root=Path(__file__).resolve().parents[2];catalog=[]
 for identifier,path,_ in json.loads(a.inputs.read_text()):
  identifier=identifier.removeprefix('libfile_'); key=id_to_key[identifier]
  p=Path(path); data=p.read_bytes(); native=extract(root,data.decode('utf8'),key)
  catalog.append({'key':key,'sourceFile':p.name,'sourceSha256':hashlib.sha256(data).hexdigest(),'bytes':len(data),'module':native,
     'revisionStatus':'historical' if key in ('climbing-r01','bedroom-lab') else 'candidate'})
  if key=='bamboo-r01':
   archived=root/'authoring/environment-labs/bamboo/source/PZ_Bamboo_Vegetation_R01(3).html'
   if not archived.exists() or archived.read_bytes()!=data:raise ValueError('Bamboo R01 canonical archive differs')
   catalog[-1].update(sourceFile='PZ_Bamboo_Vegetation_R01(1).html',sourcePath=archived.relative_to(root).as_posix(),filenameAliases=['PZ_Bamboo_Vegetation_R01.html','PZ_Bamboo_Vegetation_R01(1).html','PZ_Bamboo_Vegetation_R01(3).html'])
  if key=='woodland-r03':
   archived=root/'authoring/environment-labs/woodland/source/PZ_Woodland_Assets_R03_Individual_Leaves(3).html'
   if not archived.exists() or archived.read_bytes()!=data:raise ValueError('Woodland R03 canonical archive differs')
   catalog[-1].update(sourceFile='PZ_Woodland_Assets_R03_Individual_Leaves(1).html',sourcePath=archived.relative_to(root).as_posix(),filenameAliases=["PZ_Woodland_Assets_R03_Individual_Leaves(1).html","PZ_Woodland_Assets_R03_Individual_Leaves(2).html","PZ_Woodland_Assets_R03_Individual_Leaves(3).html"])
  if key=='grassland':
   archived=root/'authoring/environment-labs/grassland/source/PZ_Grassland_Showcase(3).html'
   if not archived.exists() or archived.read_bytes()!=data:raise ValueError('Grassland R01 canonical archive differs')
   catalog[-1].update(sourceFile='PZ_Grassland_Showcase(1).html',sourcePath=archived.relative_to(root).as_posix(),filenameAliases=["PZ_Grassland_Showcase(1).html","PZ_Grassland_Showcase(3).html"],previewEngine='three.js r187',previewLicense='authoring/environment-labs/grassland/source/THREE-LICENSE.txt')
 if len(catalog)!=len(id_to_key) or len({a['key'] for a in catalog})!=len(id_to_key):raise ValueError('incomplete source wave')
 write(root/'game/data/assets/hillview-wave-02-sources.json',json.dumps({'schema':1,'packs':sorted(catalog,key=lambda d:d['key'])},indent=2))
