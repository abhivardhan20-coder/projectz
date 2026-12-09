#!/usr/bin/env python3
"""Extract explicit native factory boundaries from supplied authoring showcases.
The archived viewer app, bootstrap, controls, standalone renderers and CDN imports are not copied.
"""
import sys, pathlib, zipfile, re, json, hashlib, io
R=pathlib.Path(__file__).resolve().parents[2]; out=R/'game/src/assets/factories';out.mkdir(parents=True,exist_ok=True)
z=zipfile.ZipFile(sys.argv[1]); report=[]
sha=lambda x:hashlib.sha256(x).hexdigest()
def html(n):return z.read('PZ-Alpha/'+n).decode('utf8')
def scripts(n):return re.findall(r'<script\b([^>]*)>(.*?)</script>',html(n),re.S|re.I)
def module(n):return scripts(n)[-1][1]
def emit(n,name,source,kind='native-factory'):
 p=out/(name+'.mjs');p.write_text('/* Original supplied factory: '+n+'; rights review pending before public redistribution. */\n'+source.strip()+'\n');report.append({'source':n,'module':str(p.relative_to(R)),'sha256':sha(p.read_bytes()),'kind':kind})
def extract(n,name,start,end,exports,prefix=''):
 b=module(n);a=b.index(start) if start else 0; e=b.index(end,a);emit(n,name,prefix+b[a:e]+'\nexport { '+exports+' };')
T="import * as THREE from '../../vendor/three.mjs';\n"
for n,name in [('Project_Z_Electrical_Utility_Infrastructure_Kit.html','electrical'),('Project_Z_Environmental_Clutter_Kit.html','clutter'),('Project_Z_Street_Furniture_Kit_R03.html','street'),('Project_Z_ThreeJS_Viewer_R03.html','food-equipment'),('Project_Z_Wearable_Storage_Viewer_R05.html','wearable')]:
 emit(n,name,next(b for a,b in scripts(n) if 'id="asset-source"' in a))
extract('modular_suburban_house_shell_kit_R02.html','house',None,'// native.mjs','SuburbanHouseFactory,createRecipe,validateRecipe,HouseModel,createHouseModel,VARIANTS')
b=module('estuary_crocodile_R04.html');a=b.index('const PI=');e=b.index('window.EstuaryCrocodile=');emit('estuary_crocodile_R04.html','crocodile',b[a:e]+'\nexport {build,pose,createThree,createThreeClips,CLIPS,B};')
b=scripts('modular_road_system_aaa.html');core=b[0][1].split("if(typeof module")[0];renderer=b[-1][1];a=renderer.index('const {clamp,mix,noise,hash,rng,PI,TAU}=RK;');e=renderer.index('// Viewer, chunk batching',a);emit('modular_road_system_aaa.html','roads',T+core+'\n'+renderer[a:e]+'\nexport {RK,MaterialLibrary,RoadAssetFactory};')
b=module('modular_terrain_tile_kit.html');a=b.index('// END PURE CORE');c=b.index('// ---- Geometry helpers ----');e=b.index('// ---- Showcase state and renderer ----');emit('modular_terrain_tile_kit.html','terrain',T+b[:a]+b[c:e]+'\nexport {TerrainEngine,TerrainMapBuilder,TerrainHeightGenerator,TerrainCollisionSystem,TerrainTileFactory,makeConfig,defaultWorld,TYPES};')
extract('small_utility_structures_r02.html','utility',None,'const M_viewer =','M_UtilityStructuresFactory,M_AssetRegistry')
extract('Project_Z_HVR09_Medical_Props_R04.html','medical',None,'window.ProjectZMedicalR04=','createMedicalAssetKit,createClinicPrefab,CATALOG,FAMILIES,buildModel,metadataFor')
extract('Project_Z_HVR10_Portable_Lighting_R01.html','portable-lighting',None,'const $=id=>','MODEL,STATE,ADAPTER')
for n,name,adapter,exp in [('Project_Z_HVR14_Urban_Dumpster_R05.html','dumpster','function createUrbanDumpsterLibrary','createUrbanDumpsterLibrary,createUrbanDumpster,CATALOG,createRawInstance'),('Project_Z_Modular_Boundary_Construction_Kit.html','boundary','function createBoundaryConstructionKit','createBoundaryConstructionKit,CATALOG,createRawInstance,createRawNetwork'),('Project_Z_Resource_Assets.html','resources','function createResourceAssetKit','createResourceAssetKit,CAT,createRawInstance,createPreviewLedger'),('Project_Z_Traffic_Infrastructure_Kit.html','traffic','function createTrafficInfrastructureKit','createTrafficInfrastructureKit,CAT,createRawInstance,createIntersectionController'),('Project_Z_Urban_Drainage_Network_Kit_R04_Optimized.html','drainage','function createUrbanDrainageKit','createUrbanDrainageKit,CATALOG,createRawInstance,createDrainageNetwork')]:
 b=module(n);e=b.index('function offlineRenderer');a=b.index(adapter);stop=b.index('function threeRenderer',a);emit(n,name,b[:e]+b[a:stop]+'\nexport {'+exp+'};')
b=module('Project_Z_Workshop_Tools_R03.html');emit('Project_Z_Workshop_Tools_R03.html','workshop',b[:b.index('window.ProjectZWorkshop=')]+'\nexport {W,createWorkshopToolKit,createInstance};')
b=module('residential_apartment_building_aaa_v1.6.html');a=b.index("const VERSION='1.6.0'");e=b.index('window.ApartmentBuildingFactory=');emit('residential_apartment_building_aaa_v1.6.html','apartment',T+b[a:e]+'\nexport {ApartmentBuildingFactory,CATALOG,DEFAULT,Model,assetModel};')
b=module('small_town_supermarket_equipment_v5.html');a=b.index('const CATALOG=');e=b.index('window.SupermarketAssetFactory=');emit('small_town_supermarket_equipment_v5.html','market',T+b[a:e]+'\nexport {SupermarketAssetFactory,CATALOG,DEFAULT,MarketModel,assetModel};')
b=module('retail_shelving_system_aaa.html');a=b.index('const T=THREE');e=b.index('window.RetailShelvingFactory=');emit('retail_shelving_system_aaa.html','shelving',T+b[a:e]+'\nexport {RetailShelvingFactory,RetailShelf,ASSETS};')
# Checkout pack stores two real source modules as JSON string literals.
b=module('supermarket_interior_asset_pack_checkout_R02_1.html');
for var,name in [('retailSource','checkout-shelving'),('smiSource','checkout')]:
 m=re.search(r'\b'+var+r'\s*=\s*("(?:[^"\\]|\\.)*")',b)
 if m:
  s=json.loads(m.group(1)).replace("from 'three'","from '../../vendor/three.mjs'").replace("from './retail_shelving_factory.mjs'","from './checkout-shelving.mjs'");emit('supermarket_interior_asset_pack_checkout_R02_1.html',name,s)
# TS authoring sources are retained as sources, not falsely marked compiled.
for package in ['laundry-utility-kit.zip','living-room-kit.zip','project-z-groceries-source.zip','Project_Z_Preserved_Food_R01.zip']:
 with zipfile.ZipFile(io.BytesIO(z.read('PZ-Alpha/'+package))) as a:
  for f in a.infolist():
   if f.is_dir():continue
   n=f.filename
   if '/src/kit/' in n and n.endswith('.ts') or n.endswith('/src/kit.ts') or '/preserved-food/' in n and n.endswith(('.mjs','.json')) and n.startswith('game/'):
    sub=pathlib.PurePosixPath(n);name=package.removesuffix('.zip');rel=pathlib.PurePosixPath(*sub.parts[sub.parts.index('kit')+1:]) if 'kit' in sub.parts else pathlib.PurePosixPath(sub.name);p=R/'authoring'/name/rel;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(a.read(f));report.append({'source':package+'!'+n,'module':str(p.relative_to(R)),'sha256':sha(p.read_bytes()),'kind':'authoring-source'})
(R/'game/data/factory-sources.json').write_text(json.dumps(report,indent=2)+'\n');print(len(report),'source modules extracted')
