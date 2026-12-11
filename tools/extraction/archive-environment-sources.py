"""Copy known Hillview lab sources byte-for-byte, except uncleared video stills."""
import argparse
import hashlib
import json
import re
from pathlib import Path

NAMES = {
    'water': 'PROJECT_Z_PZ_SIM_001_Water_Physics_Laboratory_V100',
    'grassland': 'PZ_Interactive_Grassland_V3',
    'woodland': 'PZ_Interactive_Woodland_Trees_V1',
    'conifers': 'PZ_Interactive_Pine_V1',
    'bamboo': 'PZ_Interactive_Bamboo_V1',
}
FRAMES = {'woodland', 'conifers', 'bamboo'}
PIXEL = b'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('input_root', type=Path, help='Parent directory containing the five selected HTML files')
parser.add_argument('--repo', type=Path, default=Path.cwd())
parser.add_argument('--publish-reference-stills', action='store_true', help='Use only after verifying redistribution rights')
args = parser.parse_args()
base = args.repo / 'authoring/environment-labs'
records = []
for key, stem in NAMES.items():
    matches = [p for p in args.input_root.rglob(f'{stem}*.html') if re.fullmatch(re.escape(stem)+r'(?:\(\d+\))?\.html', p.name)]
    if len(matches) != 1:
        raise SystemExit(f'Expected exactly one selected file for {key}; found {len(matches)}')
    source = matches[0].read_bytes()
    public = source
    destination = base / key / 'source' / f'{stem}.html'
    if key in FRAMES and not args.publish_reference_stills:
        public, count = re.subn(rb'data:image/jpeg;base64,[A-Za-z0-9+/=]+', PIXEL, source)
        if count != 1:
            raise SystemExit(f'Unexpected embedded-still count: {key} {count}')
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_bytes(public)
    records.append({'category':key,'sourceFile':matches[0].name,'path':destination.relative_to(args.repo).as_posix(),
                    'sourceSha256':hashlib.sha256(source).hexdigest(),'archiveSha256':hashlib.sha256(public).hexdigest(),
                    'sourceBytes':len(source),'archiveBytes':len(public),'referenceStillRemoved':public != source})
# R01 is a separate source revision, not the interactive V1 laboratory.
# Retain the already verified canonical archive on laboratory regeneration.
manifest = base/'manifest.json'
r01_path = base/'bamboo/source/PZ_Bamboo_Vegetation_R01(3).html'
if r01_path.exists():
    if not manifest.exists():
        raise SystemExit('Bamboo R01 archive exists without its provenance manifest')
    existing = [r for r in json.loads(manifest.read_text())['sources'] if r['category'] == 'bamboo-r01']
    if len(existing) != 1:
        raise SystemExit('Missing or duplicate Bamboo R01 provenance')
    r = existing[0]
    digest = hashlib.sha256(r01_path.read_bytes()).hexdigest()
    if digest != 'c961c905f1874c43ed82cd89a66b77ecb1623866013a0521d7c55899ef871159' or digest != r['archiveSha256'] or digest != r['sourceSha256'] or r01_path.stat().st_size != 53808 or r['path'] != r01_path.relative_to(args.repo).as_posix():
        raise SystemExit('Bamboo R01 archive differs from its pinned provenance')
    records.append(r)
elif manifest.exists() and any(r['category']=='bamboo-r01' for r in json.loads(manifest.read_text())['sources']):
    raise SystemExit('Bamboo R01 archive missing')
# Woodland R03 is likewise a separate pinned source, not the interactive V1.
woodland_path = base/'woodland/source/PZ_Woodland_Assets_R03_Individual_Leaves(3).html'
if woodland_path.exists():
    if not manifest.exists():
        raise SystemExit('Woodland R03 archive exists without its provenance manifest')
    existing = [r for r in json.loads(manifest.read_text())['sources'] if r['category'] == 'woodland-r03']
    if len(existing) != 1:
        raise SystemExit('Missing or duplicate Woodland R03 provenance')
    r = existing[0]
    digest = hashlib.sha256(woodland_path.read_bytes()).hexdigest()
    if digest != '739a5eb73358d04c4ddc514059c0be1006c64492f615bb969006ee61ec6dc8db' or digest != r['archiveSha256'] or digest != r['sourceSha256'] or woodland_path.stat().st_size != 61929 or r['path'] != woodland_path.relative_to(args.repo).as_posix():
        raise SystemExit('Woodland R03 archive differs from pinned provenance')
    records.append(r)
elif manifest.exists() and any(r['category']=='woodland-r03' for r in json.loads(manifest.read_text())['sources']):
    raise SystemExit('Woodland R03 archive missing')
# Preserve the exact separately archived Grassland R01 preview, including
# its original embedded renderer. Never replace the interactive V3 reference.
grass_path = base/'grassland/source/PZ_Grassland_Showcase(3).html'
if grass_path.exists():
    if not manifest.exists():
        raise SystemExit('Grassland R01 archive exists without its provenance manifest')
    existing = [r for r in json.loads(manifest.read_text())['sources'] if r['category'] == 'grassland-r01']
    if len(existing) != 1:
        raise SystemExit('Missing or duplicate Grassland R01 provenance')
    r = existing[0]
    digest = hashlib.sha256(grass_path.read_bytes()).hexdigest()
    if digest != '179b26550013d241e689e575854bde366d9660f6a9fbe4e93efa337686d74fe5' or digest != r['archiveSha256'] or digest != r['sourceSha256'] or grass_path.stat().st_size != 691042 or r['path'] != grass_path.relative_to(args.repo).as_posix():
        raise SystemExit('Grassland R01 archive differs from pinned provenance')
    if not (args.repo/r['previewLicense']).is_file():
        raise SystemExit('Missing Grassland R01 preview license')
    records.append(r)
elif manifest.exists() and any(r['category']=='grassland-r01' for r in json.loads(manifest.read_text())['sources']):
    raise SystemExit('Grassland R01 archive missing')
manifest.write_text(json.dumps({'schema':1,'sources':records},indent=2)+'\n')
