import numpy as np, wave
from scipy.signal import butter,sosfilt
sr=48000;n=sr*15
t=np.arange(n)/sr
y=np.zeros((n,2))
rng=np.random.default_rng(17)
def add(v,p=0):
 y[:,0]+=v*(1-p);y[:,1]+=v*(1+p)
def noise(lo,hi):
 a=sosfilt(butter(2,[lo,hi],fs=sr,btype='bandpass',output='sos'),rng.normal(size=n));return a/a.std()
def bell(start,f,gain,p,decay):
 u=t-start;u=np.maximum(0,u)
 v=np.sin(2*np.pi*f*u)+.25*np.sin(2*np.pi*2.004*f*u)+.092*np.sin(2*np.pi*4.13*f*u)
 add(v*gain*(1-np.exp(-38*u))*np.exp(-u*decay),p)
def swell(at,s):return np.exp(-((t-at)/s)**2)
for i,f in enumerate([55,82.407,110,164.814,220,246.94,329.63,440]):
 a=.034*swell(5.8+i*.28,5-i*.2)
 add(a*np.sin(np.pi*2*f*t+.41*np.sin(.96*t+i)),.42*(-1)**i)
for p in [-.5,.5]:
 add(noise(95,500)*(.005+.013*swell(4.7,1.5)+.017*swell(7.93,.67)),p)
 add(noise(1600,4400)*(.006*swell(6.8,1.85)+.002*swell(1.9,1.1)),p)
 add(noise(90,230)*.006*swell(12.8,3.8),p)
for i,f in enumerate([880,1318.51,1760,1975.53,2637,3520]*3):
 bell(rng.uniform(.05,7.8),f,rng.uniform(.005,.014),rng.uniform(-.8,.8),2.7)
for args in [(.18,440,.062,-.22,.68),(2.15,659.26,.041,.24,.6),(4.4,493.88,.05,-.2,.8),(6.18,329.63,.054,.17,.8),(8.28,110,.128,0,1.0),(8.28,220,.067,0,.7),(10.48,493.88,.057,-.13,1.1),(11.1,329.63,.064,.13,.9),(13.16,146,.048,-.34,12)]:
 bell(*args)
add(noise(1400,3100)*swell(13.17,.021)*.021,-.32)
y*=np.clip(np.minimum(t*4,(15-t)*1.75),0,1)[:,None]
with wave.open('mix/arrival.wav','wb') as out:
 out.setparams((2,2,sr,n,'NONE',''))
 out.writeframes(np.int16(np.tanh(y*1.62)*32767).tobytes())
