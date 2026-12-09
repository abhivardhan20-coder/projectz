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
(base/'manifest.json').write_text(json.dumps({'schema':1,'sources':records},indent=2)+'\n')
