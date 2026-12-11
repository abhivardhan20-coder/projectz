"""Read-only comparison: existing M68 technical survey vs exact source raster."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from hashlib import sha256
import argparse,csv,json,math
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path, help='exact pinned Hillview blueprint PNG')
parser.add_argument('runtime', type=Path, help='M68 technical survey JSON')
parser.add_argument('target', type=Path, help='evidence output directory')
args = parser.parse_args()
source, runtime, target = args.source, args.runtime, args.target
target.mkdir(parents=True, exist_ok=True)
w=json.loads(runtime.read_text())
assert sha256(source.read_bytes()).hexdigest()==w['blueprintSource']['imageSHA256']
raw=Image.open(source).convert('RGB')
assert list(raw.size)==w['blueprintSource']['raster']
frame=w['blueprintSource']['mapFrame']
x0,z0,x1,z1=frame
img=raw.crop(frame)
s=2; img=img.resize((img.width*s,img.height*s))
def project(x,z): return ((x/300)*(x1-x0)*s,(z/300)*(z1-z0)*s)
def world(px,pz):return ((px-x0)*300/(x1-x0),(pz-z0)*300/(z1-z0))
overlay=Image.new('RGBA',img.size);d=ImageDraw.Draw(overlay)
nodes={p['id']:(p['world'][0],p['world'][2]) for p in w['roadNodes']}
for r in w['roads']:
    d.line([project(*nodes[r['from']]),project(*nodes[r['to']])],fill=(70,255,255,225),width=4)
for q in w['districts']:
    a,b,c,e=q['boundsM']
    d.rectangle([project(a,b),project(c,e)],outline=(190,140,255,192),width=3)
for q in w['parcels']:
    a,b,c,e=q['boundsM']
    d.rectangle([project(a,b),project(c,e)],outline=(255,188,65,225),width=3)
d.line([project(x,z) for x,z in w['shorelineM']],fill=(255,110,180,240),width=3)
# Manually picked visible axial junction centers from the exact raster
# at 1140 px wide, converted to raw pixels. Screening only (+/-5 raw px).
anchors={'NT':(358,111),'WM':(143,341),'MID':(357,341),'EM':(561,341),'ST':(358,502)}
factor=raw.width/1140
rows=[]
for k,(a,b) in anchors.items():
    px,pz=a*factor,b*factor
    ax,az=world(px,pz);nx,nz=nodes[k];ex,ez=nx-ax,nz-az
    rows.append((k,round(px,2),round(pz,2),round(ax,2),round(az,2),nx,nz,round(ex,2),round(ez,2),round(math.hypot(ex,ez),2)))
    u,v=project(ax,az); tx,ty=project(nx,nz)
    d.line([(u,v),(tx,ty)],fill=(255,242,115),width=3)
    d.ellipse([u-5,v-5,u+5,v+5],fill=(255,242,115))
    d.text((u+8,v-10),k,fill='white',stroke_width=1,stroke_fill='black')
with (target/'junction-screening.csv').open('w', newline='') as f:
    wr=csv.writer(f, lineterminator='\n');wr.writerow(['id','source_px','source_py','projected_x_m','projected_z_m','runtime_x_m','runtime_z_m','delta_x_m','delta_z_m','offset_m']);wr.writerows(rows)
try:
    font=ImageFont.truetype('DejaVuSans.ttf',28)
except OSError:
    font=ImageFont.load_default()
caption=Image.new('RGB',(img.width,img.height+90),'#151b1d')
caption.paste(Image.alpha_composite(img.convert('RGBA'),overlay).convert('RGB'))
q=ImageDraw.Draw(caption)
q.text((16,img.height+5),'Hillview screening: existing frame, no corrected alignment or approved relocations',font=font,fill='#f1f4f5')
q.text((16,img.height+47),'Cyan road centers • Orange parcels (not roofs) • Violet districts • Pink shoreline • Gold picked junctions',font=font,fill='#d6e8eb')
caption.save(target/'Hillview-junction-registration-screening.png',optimize=True)
