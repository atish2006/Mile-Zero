"""Build Mile Zero's local sound bank. Requires NumPy, SciPy and ffmpeg.
Usage: python3 tools/build-audio.py /path/to/recordings (see dist/audio/credits.html).
Inputs are unmodified recordings named street.ogg, birds.ogg, heli.ogg, exhaust.ogg.
"""
from pathlib import Path
import subprocess
import sys
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 24000
RNG = np.random.default_rng(770013)
base = Path(__file__).resolve().parents[1]
out = base / 'dist/audio'
out.mkdir(exist_ok=True, parents=True)
recordings = Path(sys.argv[1])

def audio(name, channels=1):
    data = subprocess.check_output(['ffmpeg','-v','error','-i',str(recordings / (name+'.ogg')),
                                     '-ar',str(SR),'-ac',str(channels),'-f','f32le','-'])
    x = np.frombuffer(data,dtype='<f4').astype('float64')
    return x if channels == 1 else x.reshape(-1,channels)

def passband(x, lo=None, hi=None, order=2):
    kind, edge = ('bandpass',[lo,hi]) if lo and hi else ('highpass',lo) if lo else ('lowpass',hi)
    return signal.sosfiltfilt(signal.butter(order,edge,btype=kind,fs=SR,output='sos'),x,axis=0)

def part(x, start, end):
    return x[round(start*SR):round(end*SR)]

def loop(x, cross):
    n=round(cross*SR)
    u=np.linspace(0,1,n,endpoint=False)
    u=(.5-.5*np.cos(u*np.pi)).reshape((n,)+(1,)*(x.ndim-1))
    return np.concatenate([x[n:-n],x[-n:]*(1-u)+x[:n]*u])

def fade(x, enter=.012, leave=.035):
    k=np.ones(len(x))
    p=min(round(enter*SR),len(k)//2);q=min(round(leave*SR),len(k)//2)
    if p:k[:p]=np.sin(np.linspace(0,np.pi/2,p))**2
    if q:k[-q:]=np.sin(np.linspace(np.pi/2,0,q))**2
    return x*k.reshape((-1,)+(1,)*(x.ndim-1))

def save(name, x, rms=.17):
    x=x-np.mean(x,axis=0)*.97
    x=x*min(.87/(np.max(np.abs(x))+1e-9),rms/(np.std(x)+1e-9))
    wavfile.write(out/(name+'.wav'),SR,np.asarray(np.clip(x,-1,1)*32767,dtype='<i2'))

def white(n): return RNG.standard_normal(n)

def circular(x, fir):
    return np.fft.irfft(np.fft.rfft(x)*np.fft.rfft(fir,n=len(x)),n=len(x))

def rumble(name, rate, duration, hit, duct):
    n=round(duration*SR);t=np.arange(n)/SR;imp=np.zeros(n)
    p=np.arange(round(rate*duration)) / rate
    jitter=RNG.uniform(-1,1,len(p))*.00165
    for i,at in enumerate(p):
        imp[round((at+jitter[i])*SR)%n]+=hit[i%len(hit)]*RNG.uniform(.93,1.06)
    k=np.arange(round(.16*SR))/SR
    pulse=(np.exp(-k*290)-np.exp(-k*4600))+.28*np.sin(2*np.pi*duct*k)*np.exp(-k*49)
    pulse+=.12*np.sin(2*np.pi*duct*2.06*k)*np.exp(-k*84)
    x=circular(imp,pulse)
    f=RNG.uniform(-1,1,n)
    buzz=loop(passband(f,350,3700),.02)
    x[:len(buzz)]+=buzz*.12*(.45+np.clip(np.abs(x[:len(buzz)]),0,1))
    x+=.055*np.sin(2*np.pi*round(rate*duration/2)/duration*t)
    save(name,np.tanh(x),.22)

# Recorded textures: band-limited, leveled and looped; source credits included in game.
street=audio('street',2)
save('city',loop(passband(part(street,.35,14.65),57,2600),1.75),.15)
engine=audio('exhaust')
save('engine-idle',loop(passband(part(engine,3.25,8.90),34,2800),.61),.22)
save('engine-load',loop(passband(part(engine,41.98,44.9),55,5900),.43),.20)
rotor=audio('heli')
save('rotor-recorded',loop(passband(part(rotor,45.5,56.1),38,1300),1.15),.19)
birds=passband(audio('birds'),1650,6100)
# Pick separated chirp pairs with the strongest high-band energy, excluding near-duplicate windows.
peaks=[]
for n in range(9,len(birds)//(SR//4)-9):
    at=n*.25;chunk=part(birds,at-.23,at+.55)
    peaks.append((np.std(chunk), at))
chosen=[]
for _, at in sorted(peaks,reverse=True):
    if all(abs(at-pre)>3 for pre in chosen):chosen.append(at)
    if len(chosen)==4:break
for i,at in enumerate(chosen):
    save('bird'+str(i),fade(part(birds,at-.28,at+1.15),.11,.25),.115)

# Procedural mixed vehicle/run layers, tuned around the real recording rather than a pure oscillator.
rumble('traffic-small',56,2.75,[1,.78,.93,.63,.93,.76,.89,.72],116)
rumble('traffic-heavy',35,3.2,[1,.62,.81,.68,1,.71],76)
rumble('rotor-blades',16,3.75,[1,.56,.86,.62],53)
for name,length,lo,hi in [('road',4.3,93,4650),('wind',7.6,45,930),('brush',6.4,265,2300)]:
    n=round(length*SR);t=np.arange(n)/SR
    flutter=.67+.16*np.sin(t*2*np.pi*(2/length))+.09*np.sin(t*2*np.pi*(7/length)+.7)
    save(name,loop(passband(white(n),lo,hi)*flutter,.48),.15)

# Foley: variation per strike and separate heel / toe, scuff and surface transients.
def strike(t, start, hz, decay):
    d=t-start
    return np.where(d>=0,np.sin(2*np.pi*hz*d)*np.exp(-np.maximum(d,0)*decay),0)
def burst(t,start,decay,attack=170):
    d=np.maximum(t-start,0)
    return (1-np.exp(-attack*d))*np.exp(-d*decay)

for i in range(4):
    t=np.arange(round(SR*.28))/SR
    for name in ['step-pave','step-grass']:
        shoe=.52*strike(t,.013,91+i*6,52)+.24*strike(t,.059,141-i*8,68)
        if name.endswith('pave'):
            x=shoe+passband(white(len(t)),330,3600)*(.44*burst(t,.012,63)+.23*burst(t,.061,40))
            x+=passband(white(len(t)),780,3500)*.16*burst(t,.087,36)
        else:
            dry=passband(white(len(t)),470,5450)
            x=shoe*.52+dry*(.55*burst(t,.013,31)+.30*burst(t,.052,24))
            for at in RNG.uniform(.011,.133,15):
                x+=RNG.uniform(.045,.25)*dry*burst(t,at,RNG.uniform(100,310),560)
        save(name+str(i),fade(x,.007,.044),.17)

for name in ['car-latch','car-close','heli-slide','heli-close','touchdown','ignition']:
    t=np.arange(round(SR*(.68 if name=='ignition' else .45)))/SR
    n=white(len(t));tick=passband(n,850,5600);low=passband(n,65,960)
    if name=='car-latch':x=.8*tick*burst(t,.015,53)+.36*strike(t,.018,369,64)+.30*tick*burst(t,.081,70)
    elif name=='car-close':x=.65*strike(t,.021,62,28)+.5*strike(t,.023,106,48)+.62*low*burst(t,.023,38)+.44*tick*burst(t,.046,51)
    elif name=='heli-slide':x=passband(n,200,1700)*.87*burst(t,.020,12,26)+.43*tick*burst(t,.188,39)+.30*strike(t,.185,229,45)
    elif name=='heli-close':x=.48*strike(t,.028,94,29)+.6*low*burst(t,.025,37)+.65*tick*burst(t,.050,36)+.27*tick*burst(t,.099,70)
    elif name=='touchdown':x=.77*strike(t,.024,54,22)+.64*low*burst(t,.017,25)+.22*tick*burst(t,.041,21)
    else:x=passband(n,640,2490)*.47*burst(t,.025,4,17)+.25*np.sin(2*np.pi*(96*t+50*t*t))*burst(t,.018,6)
    save(name,fade(x,.007,.055),.17)
