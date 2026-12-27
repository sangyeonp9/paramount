# 바람, 빨래, 피아노, 승강기, 줄 소리를 계산으로 만든다. python3 sound.py out.wav
import sys,wave,numpy as np
SR=48000;D=13.5;N=int(SR*D);L=np.zeros((N+SR*3,2));R=np.random.default_rng(3);tt=lambda d:np.arange(int(d*SR))/SR
def put(x,t,g=1,p=0):i=int(t*SR);x=x[:len(L)-i];L[i:i+len(x),0]+=x*g*min(1,1-p);L[i:i+len(x),1]+=x*g*min(1,1+p)
def noise(d,lo,hi):n=int(d*SR);f=np.fft.rfft(R.standard_normal(n));q=np.fft.rfftfreq(n,1/SR);x=np.fft.irfft(f/(1+(q/hi)**6)*(1-1/(1+(q/lo)**4)),n);return x/np.abs(x).max()
def key(t,m,g=.12,p=0,d=3.2):
    f=440*2**((m-69)/12);x=tt(d);put(sum(np.sin(2*np.pi*f*h*(1+.0004*h*h)*x)*np.exp(-x*(1.1+.75*h))/h**1.5 for h in range(1,8))*np.minimum(1,x/.006),t,g,p)
def pad(t,d,ms,g):
    x=tt(d);e=np.minimum(1,x/1.0)*np.minimum(1,(d-x)/.8)
    for i,m in enumerate(ms):f=440*2**((m-69)/12);put(sum(np.sin(2*np.pi*f*h*c*x+h)/h**2 for h in(1,2,3) for c in(.998,1.002))*e*(1+.15*np.sin(x*4+i)),t,g,(-.5,.5,0,.3)[i%4])
x=tt(5.6);put(noise(5.6,120,900)*(.5+.3*np.sin(x*1.3)+.2*np.sin(x*2.9))*np.minimum(1,(5.6-x)/.8),0,.16)
for t in np.arange(.9,4.9,.62):x=tt(.22);put(noise(.22,250,2400)*np.sin(np.pi*x/.22)**2,t,.05,.5)
for t,m in((.3,69),(.75,72),(1.2,76),(1.9,79),(2.5,77),(2.95,76),(3.4,72),(4.1,74)):key(t,m,.11,.15)
for t,m in((.3,53),(1.9,55),(3.4,57)):key(t,m,.10,-.25)
pad(.2,5.2,(53,60,64,69),.012);pad(4.9,4.6,(50,57,62,65),.014)
x=tt(4.4);put((np.sin(2*np.pi*58*x)+.5*np.sin(2*np.pi*117*x)+noise(4.4,80,400)*.4)*np.minimum(1,x/.4)*np.minimum(1,(4.4-x)/.3),5,.05)
for t,m in((5.4,74),(5.9,77),(6.5,81),(7.5,79),(8.1,77),(8.6,81)):key(t,m,.09,.1)
for t in(5.55,7.05,8.55):x=tt(.7);put(noise(.7,150,1200)*np.sin(np.pi*x/.7)**2,t,.09)
x=tt(1.05);f=70+26*np.sin(x*6)+60*x;p=np.cumsum(f)/SR;put(((p%1)<.14)*noise(1.05,300,2400)*(.3+.7*x),9.4,.5);put(noise(1.05,30,140)*x,9.4,.5)
s=10.45;put(noise(.35,700,9000)*np.exp(-tt(.35)*28),s,.8);x=tt(1.8);put(sum(np.sin(2*np.pi*f*x)*np.exp(-x*k) for f,k in((220,3),(523,5),(911,7),(1470,9)))*.16,s);put(np.sin(2*np.pi*np.cumsum(38+80*np.exp(-x*16))/SR)*np.exp(-x*2.6),s,.8)
pad(11.1,2.4,(45,52,57,60),.018);key(11.2,45,.16);key(11.2,57,.1);key(12.2,64,.09)
n=int(1.9*SR);ir=R.standard_normal((n,2))*np.exp(-np.arange(n)/SR*3.2)[:,None];M=1<<20;w=np.stack([np.fft.irfft(np.fft.rfft(L[:,c],M)*np.fft.rfft(ir[:,c],M),M)[:len(L)] for c in(0,1)],1);L=L+w/np.abs(w).max()*np.abs(L).max()*.35
L=L[:N];L=np.tanh(L/np.abs(L).max()*3.4);L*=.66/np.abs(L).max();L[-14400:]*=np.linspace(1,0,14400)[:,None]
o=wave.open(sys.argv[1],'wb');o.setnchannels(2);o.setsampwidth(2);o.setframerate(SR);o.writeframes((L*32767).astype('<i2').tobytes());o.close()
