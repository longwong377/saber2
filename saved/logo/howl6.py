import sys, numpy as np, cv2
cv2.setNumThreads(2)
rng=np.random.default_rng(7)
def P(s):
    t=s.replace(',',' ').split(); i=0; pts=[]; c=None
    while i<len(t):
        if t[i].isalpha(): c=t[i]; i+=1
        if c=='Z': break
        n={'M':2,'L':2,'Q':4,'C':6}[c]; v=np.array(list(map(float,t[i:i+n]))).reshape(-1,2); i+=n
        if c in 'ML': pts.append(v[0]); continue
        a=pts[-1]; u=np.linspace(0,1,19)[1:,None]
        if c=='Q': q=(1-u)**2*a+2*u*(1-u)*v[0]+u*u*v[1]
        else: q=(1-u)**3*a+3*u*(1-u)**2*v[0]+3*u*u*(1-u)*v[1]+u**3*v[2]
        pts.extend(q)
    return np.array(pts)
def stem(c,h,y0=0,y1=100,tl=7,tr=7,bl=8,br=8):
    m=(y0+y1)/2
    return P(f"M {c-h-tl} {y0-.8} Q {c} {y0+2.4 if tr else y0+1} {c+h+tr} {y0-.8 if tr else y0+.3} C {c+h+tr*.3} {y0+3.5} {c+h} {y0+11} {c+h*.86} {m} C {c+h} {y1-13} {c+h+br*.3} {y1-3.5} {c+h+br} {y1+.8 if br else y1-.3} Q {c} {y1-2.4 if br else y1-1} {c-h-bl} {y1+.8} C {c-h-bl*.3} {y1-3.5} {c-h} {y1-13} {c-h*.86} {m} C {c-h} {y0+11} {c-h-tl*.3} {y0+3.5} {c-h-tl} {y0-.8} Z")
def arm(x0,x1,th,dr,flip=0,y=0):
    p=P(f"M {x0} .8 L {x0+16} 0 L {x1-10} 0 C {x1-5} 0 {x1-1} -.8 {x1+1.5} -2.6 C {x1+1} 4 {x1+2} {th+dr*.5} {x1+4} {th+dr} C {x1-2} {th+dr*.3} {x1-9} {th} {x1-20} {th} L {x0} {th*.95} Z")
    if flip: p[:,1]=100-p[:,1]
    return p
def mid(x0,x1,ym,th):
    h=th/2
    return P(f"M {x0} {ym-h} L {x1-11} {ym-h} C {x1-5} {ym-h} {x1-1} {ym-h-3} {x1+1} {ym-h-7.5} C {x1+.5} {ym-2} {x1+.5} {ym+2} {x1+1} {ym+h+7.5} C {x1-1} {ym+h+3} {x1-5} {ym+h} {x1-11} {ym+h} L {x0} {ym+h} Z")
W=[P("M 0 -.8 Q 20 2.4 40 -.8 C 34.5 3 32.5 7 34 13 L 60 89 L 55.5 107 L 49 101 L 11 13 C 9 7 6 3 0 -.8 Z"),
   P("M 46 92 L 55.5 107 L 62 92 L 89 12 L 76 6 Z"),
   P("M 61 -.8 Q 80 2.4 101 -.8 C 95.5 3 93.5 7 95 13 L 120 89 L 115.5 107 L 109 101 L 72 13 C 70 7 67 3 61 -.8 Z"),
   P("M 106 92 L 115.5 107 L 122 92 L 146 14 C 148 8 151 3 158 -.8 Q 142 2.4 126 -.8 C 132 3 134.5 8 133 14 Z")]
N=[stem(15,7.0,0,100,7,0,8,8),P("M -1 -.8 L 28 0 L 92.6 79 L 92.6 108 L 84 101 L 9 13 C 7 6 4 2 -1 -.8 Z"),
   P("M 71 -.8 Q 86 2.4 101 -.8 C 95 3.5 92.6 9 92.6 17 L 92.6 108 L 80 93 L 80 17 C 80 9 77 3.5 71 -.8 Z")]
T=[stem(42,11.6,3,100,0,0,9,9),P("M 1 -3 C 9 .6 20 0 42 0 C 64 0 75 .6 83 -3 C 82.5 6 84 15 87 25 C 80 15 74 12 63 12 L 21 12 C 10 12 4 15 -3 25 C 0 15 1.5 6 1 -3 Z")]
E=[stem(18,11.6,0,100,8,0,8,0),arm(18,57,12.4,11),mid(18,47,49,10.5),arm(18,62,12.4,14,1)]
F=[stem(18,11.6,0,100,8,0,8,9),arm(18,57,12.4,12),mid(18,47,51,10.5)]
L=[stem(18,11.6,0,100,8,8,8,0),arm(18,60,12.4,17,1)]
def ell(cx,cy,a,b,deg,n=160):
    t=np.linspace(0,2*np.pi,n,endpoint=False); r=np.radians(deg)
    x,y=a*np.cos(t),b*np.sin(t); return np.stack([cx+x*np.cos(r)-y*np.sin(r),cy+x*np.sin(r)+y*np.cos(r)],1)
Oo=ell(54,50,56,51,-24); Oi=ell(54,50,38,26,-38)
def crom(p,n=9):
    p=np.array(p,float); q=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]); o=[]
    for i in range(1,len(q)-2):
        u=np.linspace(0,1,n,endpoint=False)[:,None]; a,b,c,d=q[i-1:i+3]
        o.append(.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u**3))
    return np.vstack(o+[p[-1:]])
def H(x,y,k=1.15): return (126+k*(x*.53+y*.848),52+k*(-x*.848+y*.53))
body=np.vstack([crom([H(-12,-6),H(-18,-15),H(-25,-24)]),crom([H(-25,-24),H(-13,-21),H(-3,-13)]),
  crom([H(-4,-13),H(5,-11.5),H(13,-7),H(22,-4.6),H(33,-4.4),H(39,-3),H(41.5,.5),H(39,4)]),
  crom([H(39,4),H(30,5),H(20,6),H(12,8)]),crom([H(12,8),H(22,12),H(32,16)]),
  crom([H(32,16),H(29,19),H(18,18.5),H(8,17.5),(143,64),(142,78),(140,93),(134,109),(126,122),(121,136),(118.5,151),(118,165),(122,173),(129,177),(128,181)]),
  crom([(107,181),(109,172),(107,160),(105,147),(99,134),(88,130),(74,126),(63,125),(59,134),(52,146),(49,156),(50,168),(56,174),(60,178),(59,181)]),
  crom([(38,181),(40,172),(37,163),(30,153),(31,142),(29,130),(28,118),(32,106),(42,98.5),(58,95.5),(74,92),(86,84),(95,74),(103,64),H(-12,-6)])])
tail=np.vstack([crom([(40,99),(25,106),(14,122),(8,142),(1,163)]),crom([(1,163),(15,154),(26,139),(32,124),(42,112)])])
legF=crom([(118,116),(131,112),(138,130),(137,150),(135,166),(139,174),(146,178),(145,181),(127,181),(127,166),(125,146),(116,128)])
legH=crom([(52,124),(68,126),(72,140),(66,154),(68,168),(74,175),(77,181),(58,181),(59,168),(54,152),(50,140)])
def blade(p,a,l,w,c):
    u=np.linspace(0,1,9); an=a+c*u; d=np.stack([np.cos(an),np.sin(an)],1)*l/8; q=np.array(p)+np.cumsum(d,0)-d[0]
    nn=np.stack([-np.sin(an),np.cos(an)],1); ww=(w*np.sin(np.pi*np.clip(u*.8+.2,0,1))**.8*(1-u*.2))[:,None]
    return np.vstack([q+nn*ww/2,(q-nn*ww/2)[::-1]])
def tf(p,x,y,k=1): return np.asarray(p)*k+np.array([x,y])
def hexc(h): return np.array([int(h[i:i+2],16) for i in (0,2,4)],np.float32)/255
def ramp(t,cols):
    xs=np.linspace(0,1,len(cols)); C=np.array([hexc(c) for c in cols]); return np.stack([np.interp(t,xs,C[:,i]) for i in range(3)],-1).astype(np.float32)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
GOLD=['30101a','74331a','bd6d22','eba63a','ffdc80','fff7d6']
BONE=['4a2d58','8f6272','cda586','f2dab0','fff3d8','fffef6']
class Cv:
    def __init__(s,x0,y0,x1,y1,S):
        s.o=np.array([x0,y0]); s.S=S; s.w=int((x1-x0)*S); s.h=int((y1-y0)*S)
        s.rgb=np.zeros((s.h,s.w,3),np.float32); s.a=np.zeros((s.h,s.w),np.float32)
        yy,xx=np.mgrid[0:s.h,0:s.w].astype(np.float32); s.X=xx/S+x0; s.Y=yy/S+y0
    def mask(s,polys,holes=(),m=None):
        m=np.zeros((s.h,s.w),np.uint8) if m is None else m
        for ps,v in ((polys,255),(holes,0)):
            for p in ps: cv2.fillPoly(m,[np.round((np.asarray(p)-s.o)*s.S*16).astype(np.int32)],v,cv2.LINE_AA,4)
        return m
    def noise(s,cell,seed,ax=1,ay=1):
        r=np.random.default_rng(seed); g=r.random((int(s.h/s.S/(cell*ay))+4,int(s.w/s.S/(cell*ax))+4)).astype(np.float32)
        return cv2.resize(g,(s.w,s.h),interpolation=cv2.INTER_CUBIC)
    def over(s,c,a):
        a=np.clip(a,0,1).astype(np.float32); ys=np.flatnonzero(a.max(1)>0)
        if not len(ys): return
        xs=np.flatnonzero(a.max(0)>0); sl=(slice(ys[0],ys[-1]+1),slice(xs[0],xs[-1]+1)); c=np.asarray(c,np.float32); c=c[sl] if c.ndim==3 else c
        A=a[sl]; s.rgb[sl]=s.rgb[sl]*(1-A[...,None])+c*A[...,None]; s.a[sl]=s.a[sl]*(1-A)+A
    def dist(s,m): return cv2.GaussianBlur(cv2.distanceTransform((m>127).astype(np.uint8),cv2.DIST_L2,5),(0,0),max(.8,.22*s.S))/s.S
    def blur(s,m,u):
        k=max(1,int(u*s.S/6)); q=cv2.resize(m,(s.w//k+1,s.h//k+1),interpolation=cv2.INTER_AREA); q=cv2.GaussianBlur(q,(0,0),u*s.S/k); return cv2.resize(q,(s.w,s.h))
    def light(s,h):
        gy,gx=np.gradient(h*s.S); n=1/np.sqrt(gx*gx+gy*gy+1); return (gx*.56+gy*.62+.55)*n,(-gx*.6-gy*.6+.1)*n
    def ink(s,m,w=1.9,col='130817',seed=5,off=(1.0,1.5)):
        f=m.astype(np.float32); M=np.float32([[1,0,off[0]*s.S],[0,1,off[1]*s.S]]); u=np.maximum(m,cv2.warpAffine(m,M,(s.w,s.h)))
        d=cv2.distanceTransform((u<128).astype(np.uint8),cv2.DIST_L2,5)/s.S
        ww=w*(.35+.75*s.noise(15,seed)+.35*s.noise(4,seed+1)); s.over(hexc(col),ss(-.35,.35,ww-d))
    def carve(s,m,rim=3.0,gr=.9,mode='bone',k=1):
        d=s.dist(m); a=m.astype(np.float32)/255; n1=s.noise(2.6,11); n2=s.noise(9,12); n3=s.noise(1.1,13,3,.6)
        rim=rim+.5*(n2-.5)
        h=np.where(d<rim*.72,d*1.25,rim*.9-(d-rim*.72)*1.7); g=rim+gr
        bone=rim*.35+np.minimum(d-g,7.2)*.78
        h=np.where(d>g,bone,np.maximum(h,rim*.35*0+h.min() if 0 else h)); h=cv2.GaussianBlur(h.astype(np.float32),(0,0),.2*s.S)+(n1-.5)*.24+(n3-.5)*.12
        l,b=s.light(h); t=np.clip(.10+l*.86,0,1)
        gold=ramp(np.clip(t**1.15+.10*(n2-.5),0,1),GOLD)+np.clip(b,0,1)[...,None]*hexc('6a3aa0')*.35
        if mode=='gold': c=gold
        else:
            tb=np.clip(.23+.86*l+.12*(n2-.5),0,1); q=np.round(tb*7)/7; tb=tb*.6+q*.4; bn=ramp(tb,BONE)
            v=ss(20,104,s.Yl); en=ramp(np.clip(v*.9+.25*(n2-.5),0,1),['35246e','4c2672','7c2f58','cf6a30'])*(.45+.8*np.clip(l,0,1))[...,None]
            e=ss(-.5,.7,g+.5+3.9*v*n2+1.5*(n1-.5)-d)
            c=bn*(1-e[...,None])+en*e[...,None]
            e2=ss(rim-.35,rim+.05,d)*ss(g+.45,g-.1,d); c=c*(1-.62*e2[...,None])+hexc('1c0a20')*.62*e2[...,None]
            f=ss(rim+.15,rim-.25,d)[...,None]; c=gold*f+c*(1-f)
        s.over(np.clip(c,0,1),a)
        return d
def build(cv,parts,moon,note,wk=1):
    """parts: list of (polys,holes) in place"""
    S=cv.S; mc,mr=moon
    lm=np.zeros((cv.h,cv.w),np.uint8)
    for p in parts: cv.mask(p,m=lm)
    ox,oy,ok,sf=note
    ring=cv.mask([tf(Oo,ox,oy,ok)],[tf(Oi,ox,oy,ok)])
    sfm=cv.mask([tf(p,ox,oy,ok) for p in sf])
    mm=cv.mask([ell(mc[0],mc[1],mr,mr,0,400)])
    gy=mc[1]+mr*.745
    bar=cv.mask([P(f"M {mc[0]-mr*1.20} {gy+3.2} C {mc[0]-mr*.8} {gy-.4} {mc[0]-mr*.5} {gy} {mc[0]} {gy} C {mc[0]+mr*.5} {gy} {mc[0]+mr*.8} {gy-.4} {mc[0]+mr*1.14} {gy+3.2} C {mc[0]+mr*.7} {gy+7} {mc[0]+mr*.4} {gy+8} {mc[0]} {gy+8} C {mc[0]-mr*.4} {gy+8} {mc[0]-mr*.7} {gy+7} {mc[0]-mr*1.20} {gy+3.2} Z")])
    al=np.maximum.reduce([lm,ring,sfm,mm,bar])
    f=al.astype(np.float32)/255
    cv.over(hexc('0d0518'),np.clip(cv.blur(f,6)*.95,0,1)*.62); cv.over(hexc('0d0518'),cv.blur(f,2.2)*.55)
    # moon
    cv.ink(mm,2.3,seed=21)
    r=np.hypot(cv.X-mc[0],cv.Y-mc[1])/mr; lx=((cv.X-mc[0])*.6+(cv.Y-mc[1])*.8)/mr
    n=cv.noise(34,31)*22+cv.noise(16,32)*9; an=np.arctan2(cv.Y-mc[1]+6,cv.X-mc[0]-10)
    sw=np.sin(r*9+an*1.0+n*.33)*.5+.5; q=np.round(sw*4)/4*.6+sw*.4
    t=np.clip(.76-.34*lx-.34*q-.14*ss(.70,1,r)+.10*(cv.noise(3,33,3,1)-.5),0,1)
    c=ramp(t,['5a3d80','9c7aa6','dcb49c','f3d9ae','fdf0d2','fffcef'])
    cv.over(c,mm/255.)
    d=cv.dist(mm); w=3.4; hh=np.where(d<w*.55,d*1.2,w*.66-(d-w*.55)*1.2)+(cv.noise(2.6,11)-.5)*.3
    l,b=cv.light(cv2.GaussianBlur(hh.astype(np.float32),(0,0),.2*S)); g=ramp(np.clip(.1+.9*l,0,1),GOLD)+np.clip(b,0,1)[...,None]*hexc('6a3aa0')*.35
    cv.over(hexc('2a1030'),ss(w+1.0+1.2*cv.noise(9,41),w+.2,d)*(mm/255.)*.85); cv.over(np.clip(g,0,1),ss(w+.2,w-.2,d)*(mm/255.))
    inner=ss(w-.2,w+.4,d)*(mm/255.)
    # ground + wolf
    k=mr*.0087; fx=mc[0]-84*k; fy=gy-181*k+1.5; wt=lambda p:tf(p,fx,fy,k)
    rr=np.random.default_rng(3); gr=[]
    hill=P(f"M {mc[0]-mr} {gy+2} C {mc[0]-mr*.5} {gy-3} {mc[0]+mr*.4} {gy-2} {mc[0]+mr} {gy+2} L {mc[0]+mr} {gy+mr} L {mc[0]-mr} {gy+mr} Z")
    for i in range(70): gr.append(blade((mc[0]+rr.uniform(-.66,.66)*mr,gy+3),-1.57+rr.uniform(-.45,.6),rr.uniform(5,13),1.5,rr.uniform(-.5,.7)))
    cv.over(hexc('1b0c26'),cv.mask([hill]+gr)/255.*inner)
    far=cv.mask([wt(legF),wt(legH)])
    tufts=[]; lit=[]
    def row(pts,n,a0,a1,l0,l1,w,cu,store,j=2.5):
        q=crom(pts,30); 
        for i in range(n):
            u=(i+rr.uniform(-.3,.3))/max(1,n-1); u=min(max(u,0),1); p=q[int(u*(len(q)-1))]+rr.normal(0,j,2)
            store.append(wt(blade(p,a0+(a1-a0)*u+rr.normal(0,.10),(l0+(l1-l0)*u)*rr.uniform(.75,1.2),w*rr.uniform(.7,1.2),cu+rr.normal(0,.12))))
    row([(112,58),(104,68),(95,78),(84,88),(70,95),(54,98)],22,2.62,3.05,22,13,5.5,-.35,tufts,1.0)
    row([(141,70),(140,84),(137,98),(131,112),(124,122)],14,1.05,1.75,15,13,5,.45,tufts,1.0)
    row([(62,124),(76,126),(90,129),(102,133)],9,2.2,2.0,8,9,4,.2,tufts,.8)
    row([(38,101),(26,110),(17,124),(11,140)],10,2.5,2.0,14,15,5,-.2,tufts,1)
    row([(36,124),(30,136),(32,148)],5,2.3,2.0,9,8,4,.1,tufts,.6)
    wm=cv.mask([wt(body),wt(tail)]+tufts); cv.over(hexc('fff0cf'),np.clip(cv.blur(np.maximum(wm,far)/255.,1.1)*1.2,0,1)*inner*.55); cv.over(hexc('2d1740'),far/255.); 
    cv.over(hexc('150920'),wm/255.)
    for pts,n,a0,a1,l0,l1,w,cu,col,al_ in [
        ([(118,62),(112,76),(103,90),(90,99),(72,103)],30,2.25,2.95,26,17,1.7,-.3,'6a46a0',.95),
        ([(130,66),(128,80),(121,96),(110,108),(96,112)],26,1.75,2.6,24,18,1.7,.25,'47296c',1),
        ([(139,72),(137,86),(132,101)],8,1.2,1.7,14,13,1.9,.4,'8a3b4a',.9),
        ([(112,59),(103,69),(94,79),(82,88),(66,94),(48,98)],30,2.6,3.05,17,11,1.25,-.3,'e8893a',.95),
        ([(110,57),(101,67),(92,77),(80,86)],16,2.55,2.95,13,10,.9,-.3,'ffe09a',.95),
        ([(30,108),(20,122),(13,138)],7,2.2,1.95,16,14,1.7,-.2,'c9683a',.9),
        ([(60,108),(50,116),(44,126)],8,2.3,1.9,14,12,1.8,.2,'41275f',.9)]:
        st=[]; row(pts,n,a0,a1,l0,l1,w,cu,st,1.6); cv.over(hexc(col),cv.mask(st)/255.*al_)
    eye=wt(blade(H(9,-4.2),-1.0,5.5,1.7,.3)); cv.over(hexc('ffcf6a'),cv.mask([eye])/255.)
    face=[wt(crom([H(4,-10.6),H(13,-6.2),H(22,-3.7),H(33,-3.5),H(38,-2.2),H(33,-2.4),H(22,-2.3),H(13,-4.2)]))]; cv.over(hexc('f0a548'),cv.mask(face)/255.*.9)
    gg=[]
    for i in range(40): gg.append(blade((mc[0]+rr.uniform(-.6,.62)*mr,gy+3),-1.57+rr.uniform(-.4,.6),rr.uniform(4,10),1.0,rr.uniform(-.4,.7)))
    cv.over(hexc('d98a2e'),cv.mask(gg)/255.*inner*.95)
    cv.Yl=cv.Yn*0+50; cv.ink(bar,1.3,seed=51); cv.carve(bar,mode='gold')
    # note blade behind ring, then letters
    cv.Yl=cv.Yn
    cv.ink(sfm,1.9,seed=61); dd=cv.dist(sfm); cv.carve(sfm,rim=2.0,gr=.6,mode='gold')
    em=ss(1.9,2.8,dd+.8*(cv.noise(5,71)-.5))*(sfm/255.); hb=np.minimum(dd,7)*.85+(cv.noise(5,11,3,1)-.5)*.35; l,b=cv.light(cv2.GaussianBlur(hb,(0,0),.25*S))
    cv.over(ramp(np.clip(.08+.95*l,0,1),['3a0d1c','7a1c22','c23a22','ef7a35','ffc777']),em)
    am=np.maximum(lm,ring); sh=cv.blur(am/255.,1.5); sh=np.roll(sh,(int(2*S),int(1.4*S)),(0,1)); cv.over(hexc('12061c'),sh*.6*np.clip((mm/255.+sfm/255.+bar/255.),0,1))
    cv.ink(am,2.1,seed=81); cv.carve(am)
    # scratches
    m=np.zeros((cv.h,cv.w),np.uint8)
    for i in range(int(cv.w/S*.5)):
        x,y=rr.uniform(0,cv.w),rr.uniform(0,cv.h); an=rr.normal(-.8,.35); l=rr.uniform(3,13)*S; cv2.line(m,(int(x),int(y)),(int(x+np.cos(an)*l),int(y+np.sin(an)*l)),int(rr.uniform(90,255)),max(1,int(.22*S)),cv2.LINE_AA)
    cv.over(hexc('5b3a4a'),m/255.*(am/255.)*.38); cv.over(hexc('fffbe8'),np.roll(m,(-max(1,int(.25*S)),-max(1,int(.2*S))),(0,1))/255.*(am/255.)*.3)
def save(cv,path,width):
    a=(cv.a*255); ys=np.where(a.max(1)>5)[0]; xs=np.where(a.max(0)>5)[0]; sl=(slice(ys[0],ys[-1]+1),slice(xs[0],xs[-1]+1))
    rgb,al=cv.rgb[sl],cv.a[sl]; h=int(round(al.shape[0]*width/al.shape[1])); im=np.dstack([rgb,al]); im=cv2.resize(im,(width,h),interpolation=cv2.INTER_AREA)
    A=np.clip(im[...,3:],0,1); c=np.clip(im[...,:3]/np.maximum(A,1e-4),0,1); out=np.dstack([c[...,::-1],A]); cv2.imwrite(path,(out*255+.5).astype(np.uint8)); print(path,width,h,round(width/h,2)); return out
def flag(v=0):
    if v==0: return [P("M 98 58 L 98.8 -20 C 98.8 -50 98.5 -70 95 -92 C 101 -74 110 -65 124 -56 C 146 -42 164 -34 163 -7 C 154 -22 140 -29 124 -31.5 C 113 -33 108.6 -28 108.4 -14 L 107.6 58 Z")]
    return [P("M 98 58 L 98.8 -8 C 98.8 -18 98 -20 94.5 -29 C 103 -25 116 -24.5 134 -25 C 158 -25 176 -22 186 -6 C 172 -13 154 -14 134 -13.5 C 116 -13 108.6 -12 108.4 0 L 107.6 58 Z")]
def sheet(paths,out):
    key=cv2.imread('../store/kit/main_p.jpg').astype(np.float32)/255; W_=1400; rows=[]
    for p in paths:
        im=cv2.imread(p,-1).astype(np.float32)/255
        def comp(bg,w):
            h=int(im.shape[0]*w/im.shape[1]); q=im.copy(); q[...,:3]*=q[...,3:]; q=cv2.resize(q,(w,h),interpolation=cv2.INTER_AREA); y=(bg.shape[0]-h)//2; x=(bg.shape[1]-w)//2
            b=bg.copy(); b[y:y+h,x:x+w]=b[y:y+h,x:x+w]*(1-q[...,3:])+q[...,:3]; return b
        r=im.shape[1]/im.shape[0]; w=1320 if r>2 else 640; h=int(w/r)+40
        if r>2:
            rows.append(comp(np.full((h,W_,3),(.30,.13,.17),np.float32),w))
            hh=210; k=cv2.resize(key,(700,402))[90:90+hh]; rows.append(np.hstack([comp(k,600),comp(np.full((hh,370,3),(.86,.90,.93),np.float32),300),comp(np.full((hh,330,3),(.05,.03,.04),np.float32),300)]))
        else: rows.append(np.hstack([comp(np.full((h,700,3),(.30,.13,.17),np.float32),w),comp(cv2.resize(key,(int(h*1.75),h))[:,:700] if h*1.75>=700 else cv2.resize(key,(700,h)),w-40)]))
    cv2.imwrite(out,(np.vstack(rows)*255).astype(np.uint8))
def wide(S,width,path):
    cv=Cv(-22,-122,880,146,S); cv.Yn=cv.Y
    mc=(239,35); mr=84; x=327
    parts=[[tf(p,0,0) for p in W],[tf(p,x,0) for p in L],[tf(p,x+68,0) for p in F],[tf(p,x+138,0) for p in N]]
    ox=x+240; parts+= [[tf(p,ox+114,0) for p in T],[tf(p,ox+198,0) for p in E]]
    build(cv,parts,(mc,mr),(ox,0,1,flag())); return save(cv,path,width)
def stack(S,width,path):
    k=1.225; y2=157; cv=Cv(-22,-76,480,y2+100*k+34,S); cv.Yn=np.where(cv.Y>128,(cv.Y-y2)/k,cv.Y)
    mc=(239,35); mr=84; x=327
    parts=[[tf(p,0,0) for p in W],[tf(p,x,0) for p in L],[tf(p,x+68,0) for p in F]]
    x2=2; ox=x2+103*k; parts+=[[tf(p,x2,y2,k) for p in N],[tf(p,ox+114*k,y2,k) for p in T],[tf(p,ox+198*k,y2,k) for p in E]]
    build(cv,parts,(mc,mr),(ox,y2,k,flag(1))); return save(cv,path,width)
if __name__=='__main__':
    m=sys.argv[1] if len(sys.argv)>1 else 'p'
    if m=='p': wide(2.0,1700,'w.png'); sheet(['w.png'],'sheet.png')
    if m=='s': stack(2.4,1100,'s.png'); sheet(['s.png'],'sheet_s.png')
    if m=='fw': wide(3.7,2200,'wide_n.png')
    if m=='fs': stack(4.6,1600,'stack_n.png')
