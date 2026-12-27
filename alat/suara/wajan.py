# Potong rekaman wajan asli (wajan dan sutil beradu, wajan dipukul) -> public/assets/suara/adu*.mp3 dan ketuk*.mp3
# Pakai: python3 wajan.py <beradu.m4a> <dipukul.m4a>
import sys,os,subprocess,numpy as np
K=os.path.dirname(os.path.abspath(__file__))+'/../../public/assets/suara/';SR=44100
def baca(f):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout,np.float32).astype(np.float64)
def saring(a,lo):F=np.fft.rfft(a);f=np.fft.rfftfreq(len(a),1/SR);return np.fft.irfft(F/(1+(lo/np.maximum(f,1e-3))**6),len(a))
def amplop(a,ms=5):h=int(SR*ms/1000);m=len(a)//h;return np.sqrt((a[:m*h].reshape(m,h)**2).mean(1)),h/SR
def bunyi(a,kira,akhir): # mulai tepat sebelum sentuhan pertama
    s=a[int(kira*SR):int(akhir*SR)];i=np.argmax(abs(s)>abs(s).max()*.06);return s[max(0,i-int(.003*SR)):]
def tulis(n,s,rms,keluar):
    e,h=amplop(s);badan=(np.nonzero(e>e.max()*.2)[0][-1]+1)*h # lamanya logam benar-benar bersentuhan, tanpa dengungnya
    s=s*min(10**(rms/20)/np.sqrt((s[:int(max(badan,.12)*SR)]**2).mean()),1/abs(s).max()); # sama keras, tapi hentakannya jangan sampai rata
    s=np.where(abs(s)>.7,np.sign(s)*(.7+.25*np.tanh((abs(s)-.7)/.25)),s)
    m,k=int(.0015*SR),int(keluar*SR);s[:m]*=np.linspace(0,1,m);s[-k:]*=np.linspace(1,0,k)**2
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar',str(SR),'-i','-','-b:a','112k','-map_metadata','-1',K+n+'.mp3'],input=s.astype(np.float32).tobytes(),check=True)
    print(f'{n} {len(s)/SR:.2f}s badan {badan:.2f}s puncak {20*np.log10(abs(s).max()):.1f} dB {os.path.getsize(K+n+".mp3")//1024} KB');return round(float(badan),2)
a,p=saring(baca(sys.argv[1]),90),saring(baca(sys.argv[2]),70)
print('BADAN =',[tulis(f'adu{i+1}',bunyi(a,*t),-17,.3) for i,t in enumerate([(.02,.85),(2.55,3.45),(4.74,5.62),(6.68,7.5),(8.85,9.95),(11.08,12.05)])])
for i,t in enumerate([(.06,.95),(1.7,2.95),(3.22,4.6),(4.75,5.65),(6.65,7.7)]):tulis(f'ketuk{i+1}',bunyi(p,*t),-15,.45)
