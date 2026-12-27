"""Joins tiles taken at true size. join-tiles.py name W H x,y,suffix ...  Each tile is nudged by up to 3 dots to fit what is already there."""
import sys, glob, numpy as np
from PIL import Image
import os
R=os.environ['TILES']+'/mcp-Claude_Browser-blob-'  # the session's tool-results folder, where the browser saves its zoomed pictures
name,W,H=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); out=np.zeros((H,W,3),np.float32); have=np.zeros((H,W),bool); log=[]
for a in sys.argv[4:]:
    x,y,s=a.split(','); x,y=int(x),int(y); p=np.asarray(Image.open(glob.glob(R+'*-'+s+'.png')[0]).convert('RGB'),np.float32)[:-2,:-2]; best=(0,0,0)
    def spot(dx,dy):
        X,Y=x+dx,y+dy; sx,sy=max(0,-X),max(0,-Y); w=min(p.shape[1],W-X); h=min(p.shape[0],H-Y); return p[sy:h,sx:w],slice(Y+sy,Y+h),slice(X+sx,X+w)
    if have.any():
        t=[]
        for dy in range(-3,4):
            for dx in range(-3,4):
                q,ys,xs=spot(dx,dy); m=have[ys,xs][::3,::3]; t.append((float(np.abs(q[::3,::3]-out[ys,xs][::3,::3])[m].mean()),dx,dy))
        best=min(t)
    q,ys,xs=spot(best[1],best[2]); m=~have[ys,xs]; out[ys,xs][m]=q[m]; have[ys,xs]=True; log.append(tuple(round(v,1) for v in best))
print(name,log,'missing',int((~have).sum()))
if not have.all():
    from scipy.ndimage import distance_transform_edt as d
    yy,xx=d(~have,return_distances=False,return_indices=True); out=out[yy,xx]
Image.fromarray(out.clip(0,255).astype(np.uint8)).save(f'{name}.png')
