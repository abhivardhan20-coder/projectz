#!/usr/bin/env python3
"""Offline-only GLB conversion into PZ native typed buffers + explicit scene descriptors.
No GLB parser or GLB bytes are shipped to the native runtime. Strict unsupported-feature failures.
"""
import argparse, base64, collections, hashlib, io, json, pathlib, re, struct, zipfile
import numpy as np
ROOT=pathlib.Path(__file__).resolve().parents[2]
DEST=ROOT/'public/assets/native'
DT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
N={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT2':4,'MAT3':9,'MAT4':16}
TYPES={5120:'Int8Array',5121:'Uint8Array',5122:'Int16Array',5123:'Uint16Array',5125:'Uint32Array',5126:'Float32Array'}
SUPPORTED={'EXT_materials_bump','KHR_materials_transmission','KHR_materials_volume','KHR_materials_ior','KHR_texture_transform','KHR_materials_emissive_strength','KHR_materials_clearcoat','EXT_mesh_gpu_instancing','KHR_materials_unlit'}
sha=lambda b:hashlib.sha256(b).hexdigest()
def write_json(p,x):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(x,indent=2,ensure_ascii=False)+'\n')
def save_blob(data,ext):
 h=sha(data);name=h+ext;p=DEST/name
 if not p.exists():p.write_bytes(data)
 return name

def convert(raw,asset_id,source):
 magic,version,size=struct.unpack_from('<4sII',raw)
 if magic!=b'glTF' or version!=2 or size!=len(raw):raise ValueError('invalid GLB header')
 chunks={};p=12
 while p<len(raw):
  n,kind=struct.unpack_from('<I4s',raw,p);p+=8
  if p+n>len(raw):raise ValueError('truncated chunk')
  chunks[kind]=raw[p:p+n];p+=n
 j=json.loads(chunks[b'JSON']);binary=chunks.get(b'BIN\x00',b'')
 if set(j.get('extensionsUsed',[]))-SUPPORTED:raise ValueError('unsupported extension '+str(set(j.get('extensionsUsed',[]))-SUPPORTED))
 if len(j.get('buffers',[]))!=1 or j['buffers'][0].get('uri'):raise ValueError('external buffers unsupported')
 views=j.get('bufferViews',[]);pack=bytearray();arrays=[]
 def view_bytes(i):
  v=views[i];o=v.get('byteOffset',0);e=o+v['byteLength'];assert e<=len(binary);return binary[o:e]
 for a in j.get('accessors',[]):
  if 'sparse' in a or 'bufferView' not in a:raise ValueError('sparse or missing accessor storage')
  c=a['componentType'];dtype=np.dtype(DT[c]);k=N[a['type']];count=a['count'];v=views[a['bufferView']];start=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',dtype.itemsize*k)
  if count and start+(count-1)*stride+k*dtype.itemsize>v.get('byteOffset',0)+v['byteLength']:raise ValueError('accessor exceeds view')
  x=np.ndarray((count,k),dtype,buffer=binary,offset=start,strides=(stride,dtype.itemsize)).copy()
  if np.issubdtype(dtype,np.floating) and not np.isfinite(x).all():raise ValueError('nonfinite accessor')
  while len(pack)%4:pack.append(0)
  off=len(pack);pack.extend(x.tobytes());arrays.append({'offset':off,'count':count,'size':k,'type':TYPES[c],'normalized':a.get('normalized',False),'min':a.get('min'),'max':a.get('max')})
  assert bytes(pack[off:off+x.nbytes])==x.tobytes()
 images=[]
 for im in j.get('images',[]):
  if 'bufferView' not in im:raise ValueError('external image not supported')
  mime=im['mimeType'];ext={'image/png':'.png','image/jpeg':'.jpg','image/webp':'.webp'}.get(mime)
  if not ext:raise ValueError('unsupported image '+mime)
  data=view_bytes(im['bufferView']);images.append({'file':save_blob(data,ext),'mime':mime,'name':im.get('name','')})
 geometries=[];models=[];tris=0
 for m in j.get('meshes',[]):
  parts=[]
  for p in m['primitives']:
   if p.get('mode',4)!=4:raise ValueError('unsupported mesh topology')
   at=p['attributes'];pos=arrays[at['POSITION']];count=pos['count'];idx=p.get('indices');n=arrays[idx]['count'] if idx is not None else count
   if n%3:raise ValueError('nontriangle count')
   if idx is not None:
    d=arrays[idx];a=np.frombuffer(pack,dtype=np.dtype(DT[j['accessors'][idx]['componentType']]),count=d['count'],offset=d['offset']);assert not len(a) or int(a.max())<count
   for a in at.values():assert arrays[a]['count']==count
   tris+=n//3;parts.append(len(geometries));geometries.append({'attributes':at,'index':idx,'material':p.get('material'),'triangleCount':n//3,'morphs':p.get('targets',[]),'extras':p.get('extras',{})})
  models.append({'name':m.get('name',''),'parts':parts,'weights':m.get('weights',[]),'extras':m.get('extras',{})})
 nodes=[]
 for i,n in enumerate(j.get('nodes',[])):
  nodes.append({'name':n.get('name',f'node_{i}'),'children':n.get('children',[]),'model':n.get('mesh'),'skin':n.get('skin'),'weights':n.get('weights'),'matrix':n.get('matrix'),'position':n.get('translation',[0,0,0]),'quaternion':n.get('rotation',[0,0,0,1]),'scale':n.get('scale',[1,1,1]),'instances':n.get('extensions',{}).get('EXT_mesh_gpu_instancing',{}).get('attributes'),'extras':n.get('extras',{})})
 skins=[{'name':s.get('name',''),'joints':s['joints'],'inverseBindMatrices':s.get('inverseBindMatrices'),'skeleton':s.get('skeleton')} for s in j.get('skins',[])]
 clips=[]
 for a in j.get('animations',[]):
  tracks=[]
  for ch in a['channels']:
   s=a['samplers'][ch['sampler']];path=ch['target']['path'];interp=s.get('interpolation','LINEAR')
   if path not in {'translation','rotation','scale'} or interp not in {'LINEAR','STEP'}:raise ValueError('unsupported animation interpolation/path '+interp+'/'+path)
   tracks.append({'node':ch['target']['node'],'property':{'translation':'position','rotation':'quaternion','scale':'scale'}[path],'times':s['input'],'values':s['output'],'interpolation':interp})
  clips.append({'name':a.get('name',f'clip_{len(clips)}'),'tracks':tracks})
 meta={'format':'PZ-native-v1','id':asset_id,'source':source,'sourceSHA256':sha(raw),'geometryBuffer':save_blob(bytes(pack),'.bin'),'arrays':arrays,'geometries':geometries,'models':models,'nodes':nodes,'roots':j['scenes'][j.get('scene',0)]['nodes'],'skins':skins,'clips':clips,'materials':j.get('materials',[]),'textures':j.get('textures',[]),'samplers':j.get('samplers',[]),'images':images,'extras':j.get('extras',{}),'extensions':j.get('extensionsUsed',[]),'stats':{'triangles':tris,'nodes':len(nodes),'joints':sum(len(s['joints']) for s in skins),'clips':len(clips),'images':len(images)}}
 # Keep geometry format independent of GLB: only data descriptors and native buffer bytes.
 name=asset_id+'.json';write_json(DEST/name,meta)
 return {'id':asset_id,'manifest':name,'source':source,'sourceSHA256':sha(raw),'convertedSHA256':sha((DEST/name).read_bytes()),'stats':meta['stats'],'licenseStatus':'pending rights review; local conversion only'}

def main():
 p=argparse.ArgumentParser();p.add_argument('archive');args=p.parse_args();DEST.mkdir(parents=True,exist_ok=True)
 records=[];failures=[];packages=[];seen=set()
 with zipfile.ZipFile(args.archive) as z:
  for i in z.infolist():
   if i.is_dir():continue
   data=z.read(i);name=pathlib.PurePosixPath(i.filename).name;rec={'package':name,'bytes':len(data),'sha256':sha(data),'kind':'zip' if name.endswith('.zip') else 'html','nestedFiles':0,'glbResources':0,'sourceFiles':[],'licenseFiles':[]}
   candidates=[]
   if name.endswith('.zip'):
    with zipfile.ZipFile(io.BytesIO(data)) as nested:
     for f in nested.infolist():
      if f.is_dir():continue
      rec['nestedFiles']+=1
      if re.search(r'(LICENSE|NOTICE)',f.filename,re.I):rec['licenseFiles'].append(f.filename)
      if f.filename.endswith(('.mjs','.ts','.js')):rec['sourceFiles'].append(f.filename)
      if f.filename.endswith('.glb'):candidates.append((pathlib.PurePosixPath(f.filename).stem,nested.read(f),name+'!'+f.filename))
      if f.filename.endswith('.zip'):raise ValueError('unexpected deeper archive: '+f.filename)
   elif name.startswith('chicken-r08'):
    for n,s in enumerate(re.findall(rb'"(Z2xURg[A-Za-z0-9+/=]+)"',data)):candidates.append((f'CHICKEN_R08_LOD{n}',base64.b64decode(s),name+f'#LOD{n}'))
   rec['glbResources']=len(candidates);packages.append(rec)
   for id,b,source in candidates:
    if id in seen:raise ValueError('duplicate asset id '+id)
    seen.add(id)
    try:records.append(convert(b,id,source))
    except Exception as e:failures.append({'id':id,'source':source,'error':str(e) or type(e).__name__})
 write_json(ROOT/'game/data/native-assets.json',{'format':1,'packages':packages,'assets':records,'failures':failures})
 print(f'{len(packages)} packages; {len(records)} converted; {len(failures)} failures');print(json.dumps(failures,indent=2))
 if failures:raise SystemExit(1)
if __name__=='__main__':main()
