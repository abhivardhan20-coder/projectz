"""Reproduce the two approved loading backgrounds; no runtime dependency.
Run from any directory with the recorded OpenCV/Pillow/libwebp versions.
The covered source pixels are estimates, not recovered original art.
"""
from pathlib import Path
from PIL import Image, features
from io import BytesIO
import cv2, numpy as np, hashlib, json
root=Path(__file__).resolve().parents[2]
for folder,threshold in [('world-streaming',110),('continue',76)]:
    manifest=json.loads((root/'authoring/ui/loading'/folder/'provenance.json').read_text())
    e=manifest['encoding']; assert cv2.__version__==e['opencv'] and features.version('webp')==e['webp'], 'Use recorded versions'
    parts=[]
    for part in manifest['source']['parts']:
        data=(root/part['path']).read_bytes()
        assert len(data)==part['bytes'] and hashlib.sha256(data).hexdigest()==part['sha256']
        parts.append(data)
    raw=b''.join(parts); assert hashlib.sha256(raw).hexdigest()==manifest['source']['sha256']
    arr=np.asarray(Image.open(BytesIO(raw)).convert('RGB')); mask=np.zeros(arr.shape[:2],np.uint8)
    for x,y,x1,y1 in e['rectangles']:
        gray=cv2.cvtColor(arr[y:y1,x:x1],cv2.COLOR_RGB2GRAY)
        local=cv2.dilate(np.where(gray>threshold,255,0).astype(np.uint8),np.ones((13,13),np.uint8))
        if folder=='world-streaming' and y==476: local[:]=255
        mask[y:y1,x:x1]=local
    clean=cv2.inpaint(arr,mask,9,cv2.INPAINT_TELEA)
    if folder=='continue':
        smooth=cv2.GaussianBlur(clean,(0,0),6); region=(mask>0)&(np.indices(mask.shape)[1]<1100); clean[region]=smooth[region]
    assert np.array_equal(clean[mask==0],arr[mask==0])
    output=BytesIO(); Image.fromarray(clean).save(output,format='WEBP',quality=e['quality'],method=6,exact=True)
    data=output.getvalue(); assert hashlib.sha256(data).hexdigest()==manifest['runtime']['sha256'], 'Derivative mismatch; no output replaced'
    target=root/manifest['runtime']['path']; target.parent.mkdir(parents=True,exist_ok=True); target.write_bytes(data)
    print(manifest['id'],len(data),manifest['runtime']['sha256'])
