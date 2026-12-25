# the Steam pictures out of the big renders: crops, the name of the game on top. python3 caps.py [_p]
import sys; from PIL import Image, ImageFilter, ImageEnhance
S='/tmp/claude-0/s/969735035246/scratchpad/store/kit/'; suf=sys.argv[1] if len(sys.argv)>1 else ''; O=S+'out/'; import os; os.makedirs(O,exist_ok=True)
logo=Image.open('/tmp/claude-0/s/969735035246/scratchpad/logo_final_wide.png').convert('RGBA'); logo=logo.crop(logo.split()[3].point(lambda v:255 if v>14 else 0).getbbox()); word=logo; stack=Image.open('/tmp/claude-0/s/969735035246/scratchpad/logo_final_stack.png').convert('RGBA'); stack=stack.crop(stack.split()[3].point(lambda v:255 if v>14 else 0).getbbox())
def fit(im,w,h,fx=.5,fy=.5):
    k=max(w/im.width,h/im.height); im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS); x=round((im.width-w)*fx); y=round((im.height-h)*fy); return im.crop((x,y,x+w,y+h))
def put(im,mark,w,x,y,glow=.55):
    m=mark.resize((w,round(mark.height*w/mark.width)),Image.LANCZOS); X=round(x-m.width/2); Y=round(y-m.height/2); c=im.convert('RGBA')
    a=Image.new('L',c.size,0); a.paste(m.split()[3],(X,Y)); a=a.filter(ImageFilter.GaussianBlur(w*.035)).point(lambda v:int(min(255,v*1.3)*glow)); c.paste(Image.new('RGBA',c.size,(26,12,40,255)),(0,0),a); c.alpha_composite(m,(X,Y)) if X>=0 and Y>=0 else c.paste(m,(X,Y),m); return c.convert('RGB')
def grade(im): return ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.05)).enhance(1.04)
def load(n): return grade(Image.open(S+n+suf+'.jpg').convert('RGB'))
def save(im,n): im.save(O+n+'.jpg',quality=93,subsampling=0); print(n,im.size)
L0=Image.open(S+'load.jpg').convert('RGB'); g=grade(L0)
hd=fit(g.crop((330,60,2240,1010)),920,430,.5,.35); hd=put(hd,logo,560,920*.36,430*.24,.75); save(hd,'header_capsule_920x430'); save(hd,'library_header_920x430')
save(put(fit(g.crop((520,220,1900,760)),462,174,.5,.3),logo,400,231,174*.47,.95),'small_capsule_462x174')
save(put(fit(g,1232,706,.5,.6),logo,760,616,706*.155,.75),'main_capsule_1232x706')
t=grade(Image.open(S+'loadtall.jpg').convert('RGB')); save(put(fit(t,748,896,.5,.88),stack,470,374,896*.205,.75),'vertical_capsule_748x896'); save(put(fit(t,600,900,.5,.8),stack,430,300,900*.2,.75),'library_capsule_600x900')
save(fit(load('wide'),3840,1240),'library_hero_3840x1240'); save(fit(L0,1438,810),'page_background_1438x810')
Z=Image.new('RGBA',(1280,720),(0,0,0,0)); q=logo.resize((1280,round(logo.height*1280/logo.width)),Image.LANCZOS); Z.alpha_composite(q,(0,(720-q.height)//2)); Z.save(O+'library_logo_1280x720.png')
m=Image.new('RGB',(1500,1010),(30,20,40)); x=y=0
for n,w,h,px,py in [('header_capsule_920x430',700,327,0,0),('main_capsule_1232x706',700,401,0,335),('small_capsule_462x174',462,174,0,745),('vertical_capsule_748x896',390,467,710,0),('library_capsule_600x900',380,570,1110,0),('library_hero_3840x1240',780,252,710,580),]: m.paste(Image.open(O+n+'.jpg').resize((w,h),Image.LANCZOS),(px,py))
m.save(S+'sheet_caps.png')
