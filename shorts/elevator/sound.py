# 효과음과 음악을 모두 계산으로 만든다(외부 음원 없음). python3 sound.py <smooth|voxel|anime|anime2d> <out.wav>
import sys,wave,numpy as np
st,out=sys.argv[1:3];V=st=='voxel';F=st=='anime2d';A=st=='anime' or F;SR=48000;D=33.5;N=int(SR*D);L=np.zeros((N+SR*4,2));rng=np.random.default_rng(7)
tt=lambda d:np.arange(int(d*SR))/SR
def put(x,t,g=1,pan=0):
    if F:  # 1945년 장면을 뺀 판: 그 뒤 소리를 8.4초 당긴다
        if 21.7<=t<28.85 or 20.3<=t<20.7:return
        if t>=28.85:t-=8.4
    i=int(t*SR);x=x[:len(L)-i];L[i:i+len(x),0]+=x*g*min(1,1-pan);L[i:i+len(x),1]+=x*g*min(1,1+pan)
def noise(d,lo,hi):
    n=int(d*SR);f=np.fft.rfft(rng.standard_normal(n));q=np.fft.rfftfreq(n,1/SR);f*=1/(1+(q/hi)**6)*(1-1/(1+(q/lo)**4));x=np.fft.irfft(f,n);return x/np.abs(x).max()
def env(d,a,r):t=tt(d);return np.minimum(1,t/a)*np.exp(-np.maximum(0,t-a)/r)
def osc(f,d):
    ph=2*np.pi*np.cumsum(np.broadcast_to(f,int(d*SR)))/SR
    return np.sign(np.sin(ph))*.45 if V else np.sin(ph)+.25*np.sin(2*ph)
def snap(t,g=1):
    put(noise(.25,900,9000)*env(.25,.001,.03),t,.75*g);d=tt(.9);put(sum(np.sin(2*np.pi*f*d*(1+.02*np.exp(-d*9)))*np.exp(-d*k) for f,k in((310,7),(743,9),(1290,12),(2210,16)))*.2,t,g,rng.uniform(-.4,.4));put(np.sin(2*np.pi*np.cumsum(50+90*np.exp(-tt(.4)*22))/SR)*np.exp(-tt(.4)*9),t,.6*g)
def boom(t,g=1,d=1.6):x=tt(d);put(np.sin(2*np.pi*np.cumsum(36+70*np.exp(-x*14))/SR)*np.exp(-x*3),t,.9*g);put(noise(d,40,700)*env(d,.003,.25),t,.45*g)
def creak(t,d,g):x=tt(d);f=95+30*np.sin(x*5)+12*np.sin(x*17);p=np.cumsum(f)/SR;put(((p%1)<.12)*noise(d,300,2600)*np.sin(np.pi*x/d),t,g)
def ding(t,f,g=.25,d=1.6):x=tt(d);put(osc(f,d)*np.exp(-x*(5 if V else 3.2))*np.minimum(1,x/.004),t,g)
def wind(t,d,g,up=True):x=tt(d)/d;put(noise(d,150,1700)*(x**1.3 if up else 1-x)*(1+.25*np.sin(tt(d)*31)),t,g)
creak(0,1.2,.5);[snap(a,.7) for a in(.3,.95,1.4,1.75,2.1)];snap(2.75,1.1);put(noise(3,30,120)*np.linspace(.3,1,3*SR),0,.35)
wind(2.8,2.8,.75);boom(5.6,.8);put(noise(.25,500,8000)*tt(.25)/.25,5.35,.35)
for i in range(6):ding(7.75+.2*i,[440,494,523,587,659,784][i],.13,.5)
snap(9.4,1);creak(9.6,1.3,.45);creak(11.3,1.0,.6)
for a in(12.3,12.36,12.4,12.48):snap(a,.65)
boom(12.5,.5);wind(12.5,1.4,.55)
d=1.9;x=tt(d);f=70+230*(x/d)**1.7;put(osc(f,d)*(.5+.5*np.sin(2*np.pi*np.cumsum(f/9)/SR))*(.25+.75*x/d),13.8,.16);put(noise(d,500,3000)*(x/d),13.8,.14)
for i in range(18):put(noise(.04,1500,8000)*env(.04,.001,.008),13.8+1.9*(i/18)**.62,.22)
snap(15.7,.9);boom(15.7,.7);wind(15.9,1.3,.4)
d=1.95;x=tt(d);k=1-x/d;f=1500*k**.5+260;put(sum(np.sin(2*np.pi*np.cumsum(f*m+18*np.sin(x*190*m))/SR)*a for m,a in((1,.5),(1.51,.3),(2.27,.22)))*(.35+.65*k)*np.minimum(1,x/.02),17.2,.17);put(noise(d,1800,9000)*k**.7,17.2,.4);boom(17.2,.6);boom(19.12,1.1);put(noise(.1,300,3000)*env(.1,.001,.02),19.12,.7)
put(noise(.7,400,1800)*np.sin(np.pi*tt(.7)/.7)**2,20.95,.1)
# 음악
def saw(f,d,a=.01,rel=.08):x=tt(d);return sum(np.sin(2*np.pi*f*c*h*x)/h for h in range(1,9) for c in(.997,1.004))*np.minimum(1,x/a)*np.minimum(1,(d-x)/rel)
def key(t,f,g=.09,d=1.1):x=tt(d);put(sum(np.sin(2*np.pi*f*h*x)*np.exp(-x*(3+1.6*h))/h for h in(1,2,3,4,5))*np.minimum(1,x/.003),t,g,.25)
def taiko(t,g=.6):x=tt(.7);put(np.sin(2*np.pi*np.cumsum(62+80*np.exp(-x*26))/SR)*np.exp(-x*6),t,g);put(noise(.09,200,2500)*env(.09,.001,.018),t,g*.45)
def swish(t,g=.35,d=.35):x=tt(d)/d;put(noise(d,700,9000)*np.sin(np.pi*x)**2*x,t,g)
if A:
    # 숨가쁜 구간: 한 박 0.4초, 화음 F-G-Em-Am
    ch=[(174.6,220,261.6),(196,246.9,293.7),(164.8,196,246.9),(220,261.6,329.6)];b=.4
    for a,e in((7.2,12.2),(13.8,17.15)):
        for i in range(int((e-a)/(b/2))):
            c=ch[(i//4)%4];t0=a+i*b/2;put(saw(c[0]/2,b/2-.02),t0,.05);key(t0,c[i%3]*(2 if i%4<2 else 4),.075,.5)
            if i%4==0:[put(saw(f,b*2-.03,.03,.1),t0,.017,p) for f,p in zip(c,(-.4,0,.4))]
            if i%4 in(0,3):taiko(t0,.42)
    for a in(3,5.5,12.62,13.75,16.75,19.35,21.75,30.15):swish(a)
    for i in range(6):taiko(2.0+i*.125,.2+.06*i)
    # 살아남은 뒤: 피아노와 현
    for i,(n,c) in enumerate(zip((523.3,587.3,659.3,784,1046.5),(0,.2,.4,.6,.9))):key(28.95+c,n,.13,2)
    for t0,c,d in((28.9,ch[0],1.2),(30.1,ch[1],1.2),(31.3,(261.6,329.6,392),1.9)):[put(saw(f,d,.15,.25),t0,.018,p) for f,p in zip(c,(-.4,0,.4))]
elif V:
    bs=[(7.2,12.2),(13.8,17.1)];ar=[220,261.6,329.6,440,329.6,261.6]
    for a,b in bs:
        for i in range(int((b-a)/.15)):ding(a+i*.15,ar[i%6]*(1 if i//12%2==0 else .891),.045,.22)
else:
    for a,b,fr in((7.2,12.2,(110,164.8,220)),(13.8,17.2,(98,146.8,233))):
        d=b-a;x=tt(d)
        for q in fr:put(np.sin(2*np.pi*q*x+.6*np.sin(x*3))*np.minimum(1,x/.6)*np.minimum(1,(d-x)/.1),a,.05)
        for i in range(int(d/.5)):put(np.sin(2*np.pi*55*tt(.3))*np.exp(-tt(.3)*12),a+i*.5,.3)
for i,f in enumerate((329.6,392,523.3)):ding(20.35+i*.13,f,.13,2.2)
d=8.3;x=tt(d)
for q in(73.4,110,146.8,174.6):put(np.sin(2*np.pi*q*x+.4*np.sin(x*.9+q))*np.minimum(1,x/.8)*np.minimum(1,(d-x)/1),21.8,.045)
d=1.8;x=tt(d);f=92+16*x;put((((np.cumsum(f)/SR)%1)-.5)*(x/d)**1.4+.6*(((np.cumsum(f*1.013)/SR)%1)-.5)*(x/d)**1.4,21.8,.42);boom(23.6,1.25,2.6);snap(25.7,.7)
d=1.5;x=tt(d);put(osc(900*np.exp(-x*1.25)+90,d)*np.minimum(1,x/.1),27.2,.09);wind(27.2,1.5,.45);boom(28.7,.9)
for i,f in enumerate((261.6,329.6,392,523.3)):ding(29.0+i*.14,f,.14,2.4)
for a in(30.95,31.35,31.75):ding(a,1318.5,.1,.8);ding(a+.02,1661,.06,.8)
creak(32.5,1.0,.5);put(noise(1,30,120)*np.linspace(0,.3,SR),32.5,.35)
# 잔향과 마무리
if not V:
    n=int(1.5*SR);ir=rng.standard_normal((n,2))*np.exp(-np.arange(n)/SR*4.2)[:,None];M=1<<int(np.ceil(np.log2(len(L)+n)));wet=np.stack([np.fft.irfft(np.fft.rfft(L[:,c],M)*np.fft.rfft(ir[:,c],M),M)[:len(L)] for c in(0,1)],1);L=L+wet/np.abs(wet).max()*.32
else:
    q=6;L=np.repeat(L[::q],q,0)[:len(L)]*.6+L*.4;L=np.round(L*48)/48
g=np.ones(len(L));a,b=int(19.75*SR),int(20.3*SR);g[a:b]=.12;w=int(.12*SR);g=np.convolve(g,np.ones(w)/w,'same');L=(L*g[:,None])[:N];L=np.tanh(L*1.25);L*=.89/np.abs(L).max();L[-960:]*=np.linspace(1,0,960)[:,None]
if F:
    L=L[:int(25.1*SR)];L[-960:]*=np.linspace(1,0,960)[:,None]
w=wave.open(out,'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((L*32767).astype('<i2').tobytes());w.close()
