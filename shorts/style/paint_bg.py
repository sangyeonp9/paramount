# 배경 원화를 계산으로 칠한다. 참고 작품의 그림은 쓰지 않는다. python3 paint_bg.py <저장폴더>
import sys,numpy as np,cv2
from scipy.ndimage import gaussian_filter as gf
O=sys.argv[1];rng=np.random.default_rng(11)
hx=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],float)/255
def fbm(h,w,s,o=6,seed=0,ax=1.0):
    r=np.random.default_rng(seed);z=np.zeros((h,w));a=1;t=0
    for i in range(o):
        n=r.random((max(2,int(h/s*2**i*ax))+3,max(2,int(w/s*2**i))+3));z+=a*cv2.resize(n,(w,h),interpolation=cv2.INTER_CUBIC);t+=a;a*=.52
    return z/t
def ramp(v,stops):
    p=[s[0] for s in stops];c=np.array([hx(s[1]) for s in stops]);return np.stack([np.interp(v,p,c[:,i]) for i in range(3)],-1)
def kuwahara(im,r):  # 붓 자국: 네 방향 중 가장 고른 쪽의 색
    im=im.astype(np.float32);k=r+1;L=im@np.array([.3,.59,.11],np.float32);best=None
    for ay,ax in((0,0),(0,r),(r,0),(r,r)):
        m=cv2.blur(im,(k,k),anchor=(ax,ay));l=cv2.blur(L,(k,k),anchor=(ax,ay));v=cv2.blur(L*L,(k,k),anchor=(ax,ay))-l*l
        if best is None:best=v.copy();out=m.copy()
        else:
            q=v<best;best=np.where(q,v,best);out[q]=m[q]
    return out
def save(n,rgb,a=None):
    x=np.clip(rgb,0,1)[...,::-1]*255
    if a is not None:x=np.dstack([x,np.clip(a,0,1)*255])
    cv2.imwrite(f'{O}/{n}.png',x.astype(np.uint8))
def cloud(w,h,blobs,seed,pal,sun=(.62,-.62,.48),rough=1.0):
    """둥근 덩이를 쌓아 빛을 준 뭉게구름. blobs: (x,y,r)"""
    Y,X=np.mgrid[0:h,0:w].astype(np.float32)
    wx=(fbm(h,w,190,6,seed)-.5)*150*rough+(fbm(h,w,46,4,seed+5)-.5)*46*rough;wy=(fbm(h,w,190,6,seed+1)-.5)*150*rough+(fbm(h,w,46,4,seed+6)-.5)*46*rough
    x=X+wx;y=Y+wy;H=np.full((h,w),-1e3,np.float32);lit=np.zeros((h,w),np.float32);al=np.zeros((h,w),np.float32);S=np.array(sun)/np.linalg.norm(sun)
    for i,(bx,by,r) in enumerate(blobs):
        dx=(x-bx)/r;dy=(y-by)/r;d=dx*dx+dy*dy;m=d<1;nz=np.sqrt(np.clip(1-d,0,1));z=nz*r+i*.6*0-by*.05
        l=dx*S[0]+dy*S[1]+nz*S[2];q=m&(z>H);H[q]=z[q];lit[q]=l[q];al=np.maximum(al,np.clip((1-d)*r/16,0,1))
    yy=(Y-min(b[1]-b[2] for b in blobs))/(max(b[1]+b[2]*.4 for b in blobs)-min(b[1]-b[2] for b in blobs))
    v=gf(lit,5)*.62+gf(lit,26)*.38+(fbm(h,w,90,6,seed+9)-.5)*.75-np.clip(yy,0,1.2)*.34+.12
    c=ramp(v,pal);a=al*np.clip((1.12-yy)*3.2,0,1);a*=np.clip(1.25-np.clip(yy-.55,0,1)*2*fbm(h,w,120,5,seed+3),0,1);return c,a
def pile(cx,base,w,h,n,seed,rmin=.1,rmax=.24):
    r=np.random.default_rng(seed);B=[]
    for i in range(n):
        u=r.uniform(-1,1);top=(1-abs(u)**1.7)*(.75+.25*np.sin(u*5+seed));v=r.random()**.75;B.append((cx+u*w/2,base-v*top*h,w*r.uniform(rmin,rmax)*(1-.45*v)))
    return B
over=lambda b,c,a:b*(1-a[...,None])+c*a[...,None]
DAY=[(-.55,'#5b7fa8'),(-.2,'#7f9fc2'),(.08,'#a9bfd6'),(.3,'#d3dce2'),(.5,'#f3ece0'),(.72,'#fff8ea'),(1,'#fffdf6')]
if len(sys.argv)>2:  # 밑그림 붓질: python3 paint_bg.py 폴더 이름,이름
    for n in sys.argv[2].split(','):
        im=cv2.imread(f'{O}/{n}_raw.png',-1).astype(np.float32)/255;a=im[...,3];c=im[...,:3][...,::-1].copy();b=np.where(a>.02,0,1).astype(np.uint8)
        c=cv2.inpaint((c*255).astype(np.uint8),cv2.erode(b,np.ones((3,3))),3,cv2.INPAINT_TELEA).astype(np.float32)/255 if False else c
        h,w=a.shape;j=np.mgrid[0:h,0:w].astype(np.float32);dx=(fbm(h,w,60,4,8)-.5)*7;dy=(fbm(h,w,60,4,9)-.5)*7;rm=lambda x:cv2.remap(x,j[1]+dx.astype(np.float32),j[0]+dy.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
        k=rm(c);k=kuwahara(k,4);t=(fbm(h,w,70,5,12)-.5)[...,None];k=k*(1+t*.22);save(n,k,cv2.GaussianBlur(rm(a),(0,0),.8))
    sys.exit()
# ---- 1. 옥상의 여름 하늘 (1400x2200, 카메라가 움직일 여유 포함)
w,h=1400,2200;Y=np.mgrid[0:h,0:w][0]/h
sky=ramp(Y+(fbm(h,w,900,4,3)-.5)*.10,[(0,'#1d5f98'),(.28,'#3283b8'),(.52,'#66acd0'),(.72,'#a8d2dc'),(.86,'#e4e6d4'),(1,'#f2dcbc')])
ci=np.clip((fbm(h,w,420,6,21,ax=3.2)-.52)*4,0,1)*np.clip(1-Y*1.5,0,1)*.42;sky=over(sky,np.broadcast_to(hx('#dfeaf0'),sky.shape),gf(ci,2));save('sky',kuwahara(sky,6)+(rng.random((h,w,1))-.5)*.012)
c,a=cloud(1700,1500,pile(1060,1330,1250,1120,120,4,.08,.2)+pile(420,1400,900,430,60,9,.07,.17),40,DAY);c=kuwahara(c,9);c=kuwahara(c,4);save('cumulus',c,gf(a,1.1))
c,a=cloud(1700,620,pile(500,540,1100,330,70,14,.05,.12)+pile(1350,560,700,240,50,17,.05,.12),70,[(p-.05,q) for p,q in DAY]);save('cloudfar',kuwahara(c*.9+hx('#b9d2dc')*.1,6),gf(a,1.2)*.94)
# ---- 2. 해질녘 하늘 (유리 승강기)
DUSK=[(-.55,'#4d4f7c'),(-.2,'#77688f'),(.08,'#a97e94'),(.3,'#d99a86'),(.5,'#f3bd8b'),(.72,'#ffdf9f'),(1,'#fff2c8')]
sk=ramp(Y+(fbm(h,w,900,4,33)-.5)*.10,[(0,'#2b3f70'),(.3,'#5a6596'),(.52,'#a5839c'),(.68,'#e3a184'),(.82,'#f8c787'),(1,'#ffe1a4')]);save('dusk',kuwahara(sk,6)+(rng.random((h,w,1))-.5)*.012)
c,a=cloud(1700,1300,pile(520,1120,1150,820,100,24,.08,.2)+pile(1300,1180,800,460,60,29,.07,.17),90,DUSK,sun=(.7,-.35,.45));save('duskcloud',kuwahara(kuwahara(c,9),4),gf(a,1.1))
# ---- 3. 종이결
g=(fbm(960,540,5,3,5)-.5)*.6+(rng.random((960,540))-.5)*.5;save('paper',np.repeat((.5+gf(g,.6)*.5)[...,None],3,2))
