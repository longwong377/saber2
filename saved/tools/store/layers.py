import numpy as np, cv2; from PIL import Image; from scipy.ndimage import binary_fill_holes, label
K='kit/'; rd=lambda n: cv2.imread(K+n+'.jpg').astype(np.float32); A,B,C=rd('load'),rd('load_b'),rd('load_c'); H,W=A.shape[:2]; print(A.shape,B.shape,C.shape)
def dif(x,y): d=np.abs(cv2.GaussianBlur(x,(0,0),1.2)-cv2.GaussianBlur(y,(0,0),1.2)).max(2); return d
def matte(d,lo,hi,minarea,fill=True):
    m=d>hi; m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)); n,l,st,_=cv2.connectedComponentsWithStats(m,8); k=np.zeros_like(m)
    for i in range(1,n):
        if st[i,4]>=minarea: k[l==i]=1
    if fill: k=binary_fill_holes(k).astype(np.uint8)
    return k
dg=dif(A,B); dh=dif(B,C)
cv2.imwrite('dg.png',np.clip(dg*3,0,255)); cv2.imwrite('dh.png',np.clip(dh*3,0,255))
o=np.hstack([cv2.resize(x,(747,420)) for x in (B,C)]); o2=np.hstack([cv2.cvtColor(cv2.resize(np.clip(x*3,0,255),(747,420)).astype(np.uint8),cv2.COLOR_GRAY2BGR) for x in (dg,dh)]); cv2.imwrite('plates.png',np.vstack([o,o2]))
# --- the two of them (with the sword), the giant, and what lies behind
yy,xx=np.mgrid[0:H,0:W]
dh2=np.where((xx>W*.535)&(xx<W*.625)&(yy>H*.70),0,dh); dh2=np.where((yy>H*.55)&(yy<H*.66)&(xx<W*.41)&(dh<70),0,dh2); hw=matte(dh2,0,24,2500); hw[int(H*.90):]=0; hw[:,:int(W*.33)]=0; hw[:,int(W*.70):]=0
hw[(yy>H*.80)&((xx<W*.405)|((xx>W*.53)&(xx<W*.625))|(xx>W*.695))]=0
dg2=np.where(hw>0,0,dg); dg2=np.where((yy<H*.43)&(dg<np.where(xx>W*.50,74,46)),0,dg2); dg2=np.where((yy>H*.648)&(xx>W*.375),0,dg2); gi=matte(dg2,0,30,9000); gi[int(H*.765):]=0; gi[:,:int(W*.235)]=0; gi[:,int(W*.665):]=0; gi[:int(H*.24)]=0
n,l,st,_=cv2.connectedComponentsWithStats(gi,8); gi=(l==1+np.argmax(st[1:,4])).astype(np.uint8) if n>1 else gi
from scipy.ndimage import distance_transform_edt as edt
def soft(m,s=1.1): return np.clip((cv2.GaussianBlur(m.astype(np.float32),(0,0),s)-.35)/.45,0,1)
# the giant runs on a little behind the two of them, so that nothing gapes when the layers slide
near=edt(gi==0); under=((near<26)&(hw>0)).astype(np.uint8); g2=np.maximum(gi,under); ix=edt(gi==0,return_distances=False,return_indices=True); GC=A[ix[0],ix[1]]; GC=np.where(under[...,None]>0,cv2.GaussianBlur(GC,(0,0),4),GC)
ga=soft(g2); ha=soft(hw)*np.clip((H*.895-yy)/(H*.10),0,1); ix=edt(hw==0,return_distances=False,return_indices=True); HC=A[ix[0],ix[1]]
def out(rgb,a,n,q,w=1920):
    k=w/W; im=np.dstack([rgb[...,::-1],a*255]) if a is not None else rgb[...,::-1]; im=Image.fromarray(np.clip(im,0,255).astype(np.uint8)); im=im.resize((w,round(H*k)),Image.LANCZOS)
    if a is not None:
        bb=im.split()[3].point(lambda v:255 if v>6 else 0).getbbox(); x0,y0,x1,y1=bb; x0-=x0%2; y0-=y0%2; im=im.crop((x0,y0,x1,y1)); print(n,'left %.3f%% top %.3f%% width %.3f%%'%(x0/w*100,y0/round(H*k)*100,(x1-x0)/w*100))
    im.save(n,'WEBP',quality=q,method=6,alpha_quality=80); import os; print(n,im.size,os.path.getsize(n)//1024,'KB')
bg=C.copy(); 
D='/home/user/saber2/.claude/worktrees/wip/assets/menu/'
out(bg,None,D+'wolfnote-dusk.webp',76); out(GC,ga,D+'wolfnote-giant.webp',82); out(HC,ha,D+'wolfnote-two.webp',82)
t=Image.open(K+'loadtall.jpg').convert('RGB'); t=t.resize((900,1500),Image.LANCZOS); t.save(D+'wolfnote-tall.webp','WEBP',quality=78,method=6)
z=np.zeros_like(A)+A.mean((0,1))*0+90; p=z*(1-ga[...,None])+GC*ga[...,None]; p=p*(1-ha[...,None])+HC*ha[...,None]; cv2.imwrite('mat.jpg',cv2.resize(np.clip(p,0,255).astype(np.uint8),(1120,630)))
