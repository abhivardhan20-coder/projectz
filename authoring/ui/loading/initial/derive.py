"""Rebuild the clean PZ-UI-004 plate from the exact supplied PNG parts.
Requires Pillow and OpenCV only for authoring; never used in the runtime.
"""
from pathlib import Path
from io import BytesIO
from PIL import Image
import numpy as np
import cv2

def derive(original):
    image = np.array(Image.open(BytesIO(original)).convert('RGB'))
    assert image.shape == (1152,2048,3)
    mask = np.zeros(image.shape[:2],dtype=np.uint8)
    # Only the locked source's two UI regions. The dark background in
    # these rectangles is retained unless a bright glyph is present.
    for x0,y0,x1,y1 in [(53,48,445,207),(53,949,690,1094)]:
        mask[y0:y1,x0:x1] = (image[y0:y1,x0:x1].max(axis=2)>37).astype(np.uint8)*255
    mask=cv2.dilate(mask,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)))
    # Reconstruct only pixels obscured by UI. Outside the mask the input
    # remains byte-identical. The covered pixels are an estimate, not a
    # recovery of the original pre-composite photographic source.
    plate=cv2.inpaint(image,mask,5,cv2.INPAINT_TELEA)
    assert np.array_equal(plate[mask==0],image[mask==0])
    return Image.fromarray(plate),mask

if __name__=='__main__':
    import sys
    folder=Path(__file__).resolve().parent
    original=b''.join((folder/f'PZ-UI-004.png.part-{i:02d}').read_bytes() for i in range(2))
    out,mask=derive(original)
    target=Path(sys.argv[1]);out.save(target,'WEBP',quality=100,method=6,exact=True)
