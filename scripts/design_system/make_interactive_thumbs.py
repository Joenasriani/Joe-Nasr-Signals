# Generates the Interactive Projects square thumbnails (assets/interactive-thumbs) from the original artwork.
# Needs items.json: [[record id, artwork path], ...] taken from interactive-projects/index.html.
# Composition per project: CROP (centre x) for centred subjects, otherwise fit to width and extend the artwork's own background.
import json,os,cv2,numpy as np
items=json.load(open('items.json'))
CROP={'robowebsim':.5,'visual-framework-system-app':.30,'diorama':.5,'pathway':.5,'hand-drone-xs':.5}
OUT='./assets/interactive-thumbs'; os.makedirs(OUT,exist_ok=True)
def extend(img,S,SOLID=False):
    h,w=img.shape[:2]
    if w>=h:
        nh=round(h*S/w); fg=cv2.resize(img,(S,nh),interpolation=cv2.INTER_AREA if w>S else cv2.INTER_LANCZOS4)
        top=(S-nh)//2; bot=S-nh-top
        canvas=cv2.copyMakeBorder(fg,top,bot,0,0,cv2.BORDER_REPLICATE)
        band=max(8,S//(8 if SOLID else 40))
        bg=cv2.GaussianBlur(cv2.copyMakeBorder(fg,top,bot,0,0,cv2.BORDER_REFLECT),(0,0),S/20)
        if SOLID: bg=np.full((S,S,3),np.median(np.concatenate([fg[:3].reshape(-1,3),fg[-3:].reshape(-1,3)]),axis=0),np.float32)
        # blend: inside fg full; fade over 'band' px into blurred reflection
        a=np.zeros((S,1),np.float32); a[top:top+nh]=1
        for k in range(band):
            t=(k+1)/band
            if top-1-k>=0: a[top-1-k]=0
            a[top+k]=min(a[top+k],t); a[top+nh-1-k]=min(a[top+nh-1-k],t)
        a=cv2.GaussianBlur(np.repeat(a,S,1),(0,0),1)[...,None]
        return (canvas*0+fg_place(fg,top,S)*a+bg*(1-a)).astype(np.uint8)
def fg_place(fg,top,S):
    c=np.zeros((S,S,3),np.float32); c[top:top+fg.shape[0]]=fg; return c
for rid,src in items:
    img=cv2.imread('.'+src,cv2.IMREAD_COLOR)
    if rid=='zip-it': img=img[40:853-44,40:1280-40]  # card interior, without its frame and shadow
    h,w=img.shape[:2]
    for S in (512,1024):
        if S==1024 and max(w,h)<1000: continue
        if w==h: sq=cv2.resize(img,(S,S),interpolation=cv2.INTER_AREA if w>S else cv2.INTER_LANCZOS4)
        elif rid in CROP:
            side=min(w,h); cx=CROP[rid]; x0=int(round(min(max(cx*w-side/2,0),w-side))); y0=(h-side)//2
            sq=cv2.resize(img[y0:y0+side,x0:x0+side],(S,S),interpolation=cv2.INTER_AREA if side>S else cv2.INTER_LANCZOS4)
        else: sq=extend(img,S,rid=='zip-it')
        cv2.imwrite(f'{OUT}/{rid}-{S}.webp',sq,[cv2.IMWRITE_WEBP_QUALITY,82])
print(sorted(os.listdir(OUT))[:4],len(os.listdir(OUT)))
