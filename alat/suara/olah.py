# Potong, ratakan, dan sambung suara mentah dari ElevenLabs (daftar.tsv) -> public/assets/suara/*.mp3. Suara logam wajan: wajan.py
# Pakai: python3 olah.py <folder mentah>
import sys,os,subprocess,numpy as np
M=sys.argv[1];K=os.path.dirname(os.path.abspath(__file__))+'/../../public/assets/suara/';SR=44100
def baca(n):
    b=subprocess.run(['ffmpeg','-v','error','-i',f'{M}/{n}.mp3','-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout
    return np.frombuffer(b,np.float32).reshape(-1,2).astype(np.float64)
def tulis(n,a,kbps,mono):
    p=subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar',str(SR),'-i','-','-ac','1' if mono else '2','-b:a',f'{kbps}k','-map_metadata','-1',K+n+'.mp3'],input=a.astype(np.float32).tobytes(),check=True)
    print(f'{n:14s} {len(a)/SR:5.2f}s puncak {20*np.log10(abs(a).max()+1e-9):6.1f} dB rms {20*np.log10(np.sqrt((a**2).mean())+1e-9):6.1f} dB {os.path.getsize(K+n+".mp3")//1024} KB')
def saring(a,lo=None,hi=None,takik=()):  # saring di ranah frekuensi, tepi halus
    F=np.fft.rfft(a,axis=0);f=np.fft.rfftfreq(len(a),1/SR);g=np.ones_like(f)
    if lo:g*=1/(1+(lo/np.maximum(f,1e-3))**6)
    if hi:g*=1/(1+(f/hi)**6)
    for q,lebar,dB in takik:g*=1-(1-10**(dB/20))*np.exp(-((f-q)/lebar)**2)
    return np.fft.irfft(F*g[:,None],len(a),axis=0)
def rata(a,rms=None,puncak=None):
    k=10**(rms/20)/np.sqrt((a**2).mean()) if rms is not None else 10**(puncak/20)/abs(a).max()
    b=a*k;return np.where(abs(b)>.8,np.sign(b)*(.8+.2*np.tanh((abs(b)-.8)/.2)),b)
def pudar(a,masuk,keluar):
    a=a.copy();m,k=int(masuk*SR),int(keluar*SR)
    if m:a[:m]*=np.linspace(0,1,m)[:,None]
    if k:a[-k:]*=(np.linspace(1,0,k)**2)[:,None]
    return a
PINGGIR=.15 # pengulangan ekstra di kedua ujung; game memutar bagian tengahnya, jadi jeda bawaan mp3 tidak terdengar
def putaran(n,a,rms,silang=.6,kbps=96,mono=False):
    x=int(silang*SR);t=np.linspace(0,np.pi/2,x)[:,None];b=a[:-x].copy();b[:x]=a[:x]*np.sin(t)+a[-x:]*np.cos(t);b=rata(b,rms=rms);p=int(PINGGIR*SR)
    tulis(n,np.concatenate([b[-p:],b,b[:p]]),kbps,mono)
def potong(n,a,t0,t1,puncak,masuk=.002,keluar=.15,mono=True,kbps=96):tulis(n,pudar(rata(a[int(t0*SR):int(t1*SR)],puncak=puncak),masuk,keluar),kbps,mono)
def awal(a,jarak=.45,ambang=.12): # cari saat pukulan mulai
    e=np.abs(a).max(1);w=int(.004*SR);e=e[:len(e)//w*w].reshape(-1,w).max(1);t=[];d=e.max()*ambang
    for i in range(1,len(e)):
        if e[i]>d and e[i-1]<=d and (not t or i*w/SR-t[-1]>jarak):t.append(i*w/SR)
    return t
def nada(a): # nada menonjol (siulan) dibanding sekitarnya
    F=np.abs(np.fft.rfft(a.mean(1)));f=np.fft.rfftfreq(len(a),1/SR);b=np.geomspace(150,9000,120);v=np.array([F[(f>=p)&(f<q)].mean() for p,q in zip(b,b[1:])]);h=np.array([v[i]/np.median(v[max(0,i-9):i+10]) for i in range(len(v))]);i=h.argmax();return b[i],h[i]
r=baca('kompor');print('nada kompor',nada(r))
putaran('desis',saring(baca('desis'),lo=180),-22);putaran('desis_basah',saring(baca('desis_basah'),lo=140),-20)
q,k=nada(r);putaran('kompor',saring(r,lo=35,hi=9000,takik=[(q,q*.12,-9)] if k>2 else []),-21)
putaran('jalan',saring(baca('jalan'),lo=60),-30,silang=1.5);putaran('letup',saring(baca('sayur'),lo=250),-34,mono=True)
a=baca('aduk');putaran('kerisik',saring(a[int(.6*SR):int(5.2*SR)],lo=150),-22,mono=True)
putaran('kucur',baca('kucur'),-24,silang=.2,mono=True)
b=baca('botol');t=awal(b,.8);print('botol',np.round(t,2));potong('botol_ambil',b,0,1.1,-4,keluar=.4);x=t[-1];potong('botol_taruh',b,x-.02,x+.8,-4,keluar=.4)
e=baca('telur');t=awal(e,.25);print('telur',np.round(t,2));potong('telur_ketuk',e,t[0]-.03,t[0]+.28,-4,keluar=.1);potong('telur_buka',e,t[1]-.02,t[1]+1.2,-4,keluar=.6)
potong('siram',saring(baca('siram'),lo=90),0,2.9,-5,masuk=.03,keluar=1.4,mono=False);potong('nasi',baca('nasi'),.75,2.6,-6,masuk=.12,keluar=.9)
potong('sambar',baca('sambar'),.05,2.7,-3,masuk=.05,keluar=1,mono=False);potong('lempar',baca('lempar'),.1,2.3,-4,keluar=.6)
potong('keran',saring(baca('keran'),lo=160),.38,.93,-6,masuk=.01,keluar=.12)
potong('motor',baca('motor'),0,7,-6,masuk=.8,keluar=1.5,mono=False)
potong('kertas_lipat',saring(baca('kertas_lipat'),lo=180),.02,.62,-7,masuk=.02,keluar=.2);potong('kertas_ambil',saring(baca('kertas_ambil'),lo=160),0,.98,-9,masuk=.04,keluar=.2);potong('karet',saring(baca('karet'),lo=120),0,.5,-8,keluar=.2)
potong('kresek_ambil',saring(baca('kresek_ambil'),lo=200),0,.62,-8,masuk=.03,keluar=.2);potong('kresek_isi',saring(baca('kresek_isi'),lo=140),0,.46,-8,masuk=.02,keluar=.16);potong('kresek_ikat',saring(baca('kresek_ikat'),lo=200),0,1.15,-8,masuk=.03,keluar=.25)
potong('iris',saring(baca('iris'),lo=200),.49,.76,-8,masuk=.006,keluar=.07)
