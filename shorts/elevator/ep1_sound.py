# 배경음(바람, 피아노, 긴장음, 쇳소리)과 효과음 시각표. python3 ep1_sound.py <폴더> -> bed.wav, cues.json
import sys,json,wave,numpy as np
SR=48000;D=29.0;N=int(SR*D);L=np.zeros((N+SR*3,2));R=np.random.default_rng(3);tt=lambda d:np.arange(int(d*SR))/SR
def put(x,t,g=1,p=0):i=int(t*SR);x=x[:len(L)-i];L[i:i+len(x),0]+=x*g*min(1,1-p);L[i:i+len(x),1]+=x*g*min(1,1+p)
def noise(d,lo,hi):n=int(d*SR);f=np.fft.rfft(R.standard_normal(n));q=np.fft.rfftfreq(n,1/SR);x=np.fft.irfft(f/(1+(q/hi)**6)*(1-1/(1+(q/lo)**4)),n);return x/np.abs(x).max()
hz=lambda m:440*2**((m-69)/12)
def key(t,m,g=.12,p=0,d=3.0):x=tt(d);f=hz(m);put(sum(np.sin(2*np.pi*f*h*(1+.0004*h*h)*x)*np.exp(-x*(1.1+.75*h))/h**1.5 for h in range(1,8))*np.minimum(1,x/.005),t,g,p)
def pad(t,d,ms,g,a=.8):
    x=tt(d);e=np.minimum(1,x/a)*np.minimum(1,(d-x)/.4)
    for i,m in enumerate(ms):f=hz(m);put(sum(np.sin(2*np.pi*f*h*c*x+h)/h**1.6 for h in(1,2,3,4) for c in(.997,1.003))*e*(1+.15*np.sin(x*4+i)),t,g,(-.5,.5,0,.3)[i%4])
def pulse(t,m,g):x=tt(.34);f=hz(m);put(sum(np.sin(2*np.pi*f*h*x)/h for h in range(1,7))*np.minimum(1,x/.008)*np.exp(-x*9),t,g)
def drum(t,g):x=tt(.6);put(np.sin(2*np.pi*np.cumsum(48+70*np.exp(-x*26))/SR)*np.exp(-x*7),t,g)
def creak(t,d,g):x=tt(d);f=72+26*np.sin(x*6)+50*x;p=np.cumsum(f)/SR;put(((p%1)<.14)*noise(d,300,2400)*(.3+.7*x/d),t,g)
def wind(t,d,g,a=.3):x=tt(d);put(noise(d,140,1500)*np.minimum(1,x/a)*np.minimum(1,(d-x)/.05)*(1+.25*np.sin(x*27)),t,g)
# 1~2 불안
pad(0,3.35,(45,52,57,60),.012,.2);creak(.05,.35,.22);creak(.6,.5,.25);creak(1.5,.5,.25);creak(2.05,.83,.5)
for i in range(7):drum(.0+i*.42,.24+.03*i)
wind(3.35,2.65,.42)                                   # 3 추락 → 6.0에서 뚝
# 5 줄: 여섯 음
for i,m in enumerate((57,60,64,67,69,72)):key(8.06+i*.2,m,.13,-.4+.16*i,1.8)
pad(7.6,2.15,(45,52,57),.010);creak(10.0,1.2,.22);creak(11.7,1.1,.36)
wind(13.1,.9,.34,.15)
# 7~8 빨라지는 박자
t=14.0;st=.40
while t<15.95:pulse(t,45,.07);pulse(t+st/2,57,.03);drum(t,.32);t+=st;st*=.90
x=tt(2.0);f=60+190*(x/2)**2;put(np.sin(2*np.pi*np.cumsum(f)/SR)*(.4+.6*np.sin(2*np.pi*np.cumsum(f/8)/SR)**2)*(.2+.8*x/2),14,.11);put(noise(2.0,500,2600)*(x/2)**2,14,.10)
pad(16.1,1.3,(45,51,57),.012,.3);wind(16.2,1.3,.2)
d=1.7;x=tt(d);k=np.clip(1-x/d,0,1)
put(sum(np.sin(2*np.pi*np.cumsum((1180*k**.5+240)*m+14*np.sin(x*170*m))/SR)*a for m,a in((1,.5),(1.52,.28),(2.31,.16)))*(.3+.7*k)*np.minimum(1,x/.03),17.5,.085);put(noise(d,1400,7000)*k**.7,17.5,.20);put(noise(d,40,170)*k,17.5,.5)
# 10 숨
x=tt(.6);put(noise(.6,900,4200)*np.sin(np.pi*x/.6)**2,21.05,.035);x=tt(.9);put(noise(.9,350,1900)*np.sin(np.pi*x/.9)**1.5,21.85,.07)
# 9 뒤로 피아노
for t,m in((20.3,69),(21.4,64),(22.2,67),(23.0,65)):key(t,m,.10,.1)
key(20.3,53,.09,-.2);pad(20.4,6.0,(53,60,65),.007,1.5)
for t in(23.7,24.05,24.4):key(t,88,.10,0,1.2);key(t+.02,93,.05,0,1.0)
for t,m in((24.9,72),(25.4,76),(25.9,79)):key(t,m,.11,.1)
# 13 옥상
x=tt(2.7);put(noise(2.7,120,900)*(.6+.3*np.sin(x*2.2))*np.minimum(1,x/.3)*np.minimum(1,(2.7-x)/.5),26.3,.12);pad(26.3,2.7,(53,60,64,69),.012,.4)
for t,m in((26.3,53),(26.3,81),(26.75,79),(27.2,76),(27.7,72),(28.1,77)):key(t,m,.12,.1 if m>60 else -.2)
n=int(1.8*SR);ir=R.standard_normal((n,2))*np.exp(-np.arange(n)/SR*3.4)[:,None];M=1<<21;w=np.stack([np.fft.irfft(np.fft.rfft(L[:,c],M)*np.fft.rfft(ir[:,c],M),M)[:len(L)] for c in(0,1)],1);L=L+w/np.abs(w).max()*np.abs(L).max()*.30
g=np.ones(len(L));ramp=lambda a,b,v:g.__setitem__(slice(int(a*SR),int(b*SR)),v);ramp(6.12,7.55,.22);ramp(19.35,20.28,.10);m=int(.06*SR);g=np.convolve(g,np.ones(m)/m,'same');L=(L*g[:,None])[:N];L[-14400:]*=np.linspace(1,0,14400)[:,None];L=np.tanh(L/np.abs(L).max()*2.2)*.8
o=wave.open(sys.argv[1]+'/bed.wav','wb');o.setnchannels(2);o.setsampwidth(2);o.setframerate(SR);o.writeframes((L*32767).astype('<i2').tobytes());o.close()
Q=[];c=lambda s,t,v,**k:Q.append(dict(sfx=s,t=round(t-.03,3),vol=v,**k))
def snap(t,v):c('crack',t,v,pitch=.8);c('thump',t,v*.8);c('whip',t+.05,v*.4)
snap(.42,.6);snap(1.17,.65);snap(2.9,1.0);c('boing',2.92,.12,pitch=.6);c('whoosh',3.4,.5,dur=.7)
c('thump',6.0,.9);c('scratch',6.02,.22,dur=.18);snap(9.8,.85)
for t in(12.9,12.96,13.0,13.02,13.06):snap(t,.42)
c('fall',13.15,.16,dur=.8);c('click',16.0,.8,pitch=.5);c('crack',16.0,.9,pitch=.6);c('thump',16.0,1.0);c('chime',16.02,.12,pitch=.5)
c('whip',17.05,.35);c('crack',17.5,.6,pitch=.7);c('thump',19.2,1.0,dur=.5);c('click',19.2,.5,pitch=.4)
c('click',23.7,.6,pitch=.7);c('chime',23.72,.35);c('sparkle',25.6,.10);c('whoosh',26.3,.22,dur=.8)
json.dump(Q,open(sys.argv[1]+'/cues.json','w'))
