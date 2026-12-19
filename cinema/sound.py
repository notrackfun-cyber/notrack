"""Original stereo score, synthesized from band-limited noise and oscillators."""
import numpy as np,os
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write
sr=48000
T=np.arange(35*sr)/sr
mix=np.zeros((T.size,2))
rng=np.random.default_rng(317)
def noise(n,lo,hi):
 wave=sosfilt(butter(3,(lo,hi),btype='bandpass',fs=sr,output='sos'),rng.normal(size=n))
 return wave/np.std(wave)
def tone(hz,t):return np.sin(np.pi*2*hz*t)
def event(start,sig,pan=.5):
 i=round(start*sr);a=sig[:len(T)-i]
 mix[i:i+len(a)]+=a[:,None]*np.sqrt([1-pan,pan])
def curve(*p):return np.interp(T,*zip(*p))
def time(s):return np.arange(int(sr*s))/sr
rain=curve((0,0),(.72,.058),(4.8,.062),(5.23,.013),(12,.008),(19,0))
for i in range(2):
 mix[:,i]+=rain*(.44*noise(len(T),1600,9700)+.58*noise(len(T),200,1620))
 mix[:,i]+=curve((0,0),(2,.02),(5,.042),(15,.024),(19,0))*noise(len(T),53,162)
for i in range(1370):
 s=rng.uniform(0,14)
 t=time(.079)
 event(s,rng.uniform(.016,.11)*np.exp(-t*106)*(tone(rng.uniform(1200,5200)*(1+3*t),t)+noise(len(t),2200,9000)*.62)*(1 if s<5 else .22),rng.random())
for s in (1.76,3.98):
 t=time(5)
 event(s,(.24*noise(len(t),32,82)+.046*noise(len(t),88,265))*np.exp(-t*1.1)*(1-np.exp(-19*t)),.31)
for s in (5.38,8.52,12.41,16.3):
 t=time(2.6)
 event(s,.027*noise(len(t),312,970)*np.sin(t*2.39)**2*np.exp(-t*.41),.6)
for s in (7.59,9.71,11.21,12.08,13.52,15.13,16.29,18.05):
 for delay in (0,.056):
  t=time(.21)
  clack=(.52*noise(len(t),1090,7480)*np.exp(-t*196)+.42*tone(201+delay*1721,t)*np.exp(-t*48)+.17*noise(len(t),340,1560)*np.exp(-t*55))
  event(s+delay,clack*(1 if s>18 else .38)*(.57 if delay else 1),.59)
level=curve((0,0),(3,.085),(6,.044),(11,.095),(15,.091),(18,.16),(20,.06),(24,.171),(27.3,.22),(27.44,0))
for i,f in enumerate((41.2,61.74,82.5,123.5)):
 event(0,level*tone(f,T+.0007*tone(.13+i*.08,T))/(1+i*.36),[.51,.27,.68,.65][i])
for s in (12,14,18.07,20.65,24.3,28.2,30.82):
 t=time(4)
 wave=tone(47,t)+.58*tone(93,t)+.24*tone(187,t)
 event(s,(.31 if s>=18 and s!=28.2 else .095)*wave*(1-np.exp(-t*45))*np.exp(-t*1.76))
 event(s,.044*tone(987 if s==28.2 else 494,t)*np.exp(-t*3.4))
for i in range(43):
 s=rng.uniform(19.2,27.28);t=time(.48)
 event(s,noise(len(t),600,4000)*np.sin(t*6.54)**4*.012,rng.random())
for pan in (0,1):
 event(0,noise(len(T),90,947)*curve((0,0),(18.2,0),(21,.047),(22,.018),(27.35,.098),(27.45,0)),pan)
for f in [55,82.41,110,164.81,329.63]:
 t=time(6.6);event(28.4,.116*tone(f,t)*np.minimum(1,t/2.5)*np.exp(-t*.16),rng.uniform(.24,.76))
mix*=curve((0,0),(.15,1),(27.34,1),(27.43,0),(28.18,0),(28.22,1),(33.75,1),(34.97,0))[:,None]
write(os.environ['NT']+'/score.wav',sr,(np.tanh(mix*1.27)*28900).astype('int16'))
