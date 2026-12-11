"""Rebuild the clean PZ-UI-005 plate from the exact supplied PNG parts.
Authoring only: requires Pillow and OpenCV, never loaded by the game.
"""
from pathlib import Path
from io import BytesIO
from PIL import Image
import numpy as np
import cv2

def derive(original):
    image=np.array(Image.open(BytesIO(original)).convert('RGB'))
    assert image.shape==(1152,2048,3)
    mask=np.zeros(image.shape[:2],dtype=np.uint8)
    # Reconstruct only four original UI strips. Mask the full strips rather
    # than threshold individual glyphs, to avoid residual text shadows.
    for x0,y0,x1,y1 in [(82,78,362,182),(85,942,645,999),(85,1013,592,1048),(85,1065,807,1083)]:
        mask[y0:y1,x0:x1]=255
    plate=cv2.inpaint(image,mask,7,cv2.INPAINT_NS)
    assert np.array_equal(plate[mask==0],image[mask==0])
    return Image.fromarray(plate),mask

if __name__=='__main__':
    import sys
    folder=Path(__file__).resolve().parent
    original=b''.join((folder/f'PZ-UI-005.png.part-{i:02d}').read_bytes() for i in range(2))
    plate,mask=derive(original)
    plate.save(sys.argv[1],'WEBP',quality=100,method=6,exact=True)
