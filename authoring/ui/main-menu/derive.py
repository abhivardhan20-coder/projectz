"""Reproduce PZ-UI-002 derivatives from the original locked reference.
Authoring only: Pillow 12.3.0/libwebp 1.6.0 and NumPy are not runtime deps.
Usage: python authoring/ui/main-menu/derive.py OUTPUT_DIRECTORY
"""
from pathlib import Path
from PIL import Image
import numpy as np
import argparse,hashlib,io
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('output',type=Path);args=parser.parse_args()
folder=Path(__file__).parent;output=args.output;output.mkdir(parents=True,exist_ok=True)
original=b''.join((folder/f'main-menu.png.part-{i:02d}').read_bytes() for i in range(2))
assert len(original)==4213054 and hashlib.sha256(original).hexdigest()=='98166df34f13b857b0bd03f5a017116cb6b102bf9ebd4fe91706140c34f9a2ef'
restored=output/'main menu.png'
if restored.exists() and restored.read_bytes()!=original:raise ValueError('Refusing to overwrite different source artwork')
restored.write_bytes(original)
a=np.array(Image.open(io.BytesIO(original)).convert('RGB')); h,w=a.shape[:2]
assert (w,h)==(2048,1152)
# The rectangles are deliberately confined to the original left UI, not the street.
rects=[(76,205,584,352),(164,360,491,392),(77,495,424,553),(120,591,426,634),(120,675,590,721),(79,984,645,994),(78,1010,400,1042),(78,1052,553,1078)]
# Reconstruct the intentionally near-black text zones from neighboring
# original scanlines, with a feathered boundary outside the glyph extents.
# This removes low-luminance antialiasing remnants that threshold inpainting
# would leave as readable ghost letters. No changes outside the UI rectangles.
mask=np.zeros((h,w),np.uint8);clean=a.copy()
regions=[(65,194,600,402),(65,482,445,566),(108,578,440,648),(108,662,608,735),(66,972,657,1004),(65,1004,416,1047),(65,1047,570,1090)]
for x0,y0,x1,y1 in regions:
 top=a[y0-6:y0,x0:x1].mean(axis=0);bottom=a[y1:y1+6,x0:x1].mean(axis=0)
 t=np.linspace(0,1,y1-y0)[:,None,None];fill=top[None,:,:]*(1-t)+bottom[None,:,:]*t
 # Feather only the 8-pixel margin; all typography lies strictly inside.
 yy,xx=np.mgrid[0:y1-y0,0:x1-x0];d=np.minimum.reduce([xx,yy,x1-x0-1-xx,y1-y0-1-yy]);blend=np.clip(d/8,0,1)[:,:,None]
 clean[y0:y1,x0:x1]=np.round(fill*blend+a[y0:y1,x0:x1]*(1-blend)).astype(np.uint8)
 mask[y0:y1,x0:x1]=(blend[:,:,0]>0).astype(np.uint8)*255
assert np.array_equal(clean[:,660:],a[:,660:])
# Wordmark alpha matte: preserve actual glyph contours and weathering, including fracture.
# Derive alpha from bright lettering relative to its reconstructed dark plate.
x0,y0,x1,y1=80,210,580,392
crop=a[y0:y1,x0:x1].astype(float);bg=clean[y0:y1,x0:x1].astype(float)
# Select connected glyph pixels, including antialiasing edges. Interior is opaque.
bright=crop.max(axis=2);b=bg.max(axis=2);alpha=np.clip((bright-b)/np.maximum(1,185-b),0,1);alpha[alpha<.025]=0
# Keep the bright RGB edge clean instead of leaving black halos.
fg=np.clip((crop-bg*(1-alpha[:,:,None]))/np.maximum(alpha[:,:,None],1e-6),0,255)
rgba=np.concatenate([fg,np.round(alpha[:,:,None]*255)],axis=2).astype(np.uint8); rgba[rgba[:,:,3]==0,:3]=0
# Explicitly constrain matte to approved brand rectangles.
brandmask=np.zeros((y1-y0,x1-x0),np.uint8)
for rx0,ry0,rx1,ry1 in rects[:2]:brandmask[max(0,ry0-y0):min(y1-y0,ry1-y0),max(0,rx0-x0):min(x1-x0,rx1-x0)]=1
rgba[brandmask==0]=0
ui=output;ui.mkdir(parents=True,exist_ok=True)
# Lossless brand transparency; near-max quality plate, original dimensions.
Image.fromarray(clean).save(ui/'main-menu-background.webp','WEBP',quality=96,method=6,exact=True)
Image.fromarray(rgba).save(ui/'project-z-wordmark.webp','WEBP',lossless=True,method=6,exact=True)
for p in sorted(output.glob('*.webp')):print(p.name,p.stat().st_size,hashlib.sha256(p.read_bytes()).hexdigest())
