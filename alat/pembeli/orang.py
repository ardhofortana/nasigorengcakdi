# Pembeli: bentuk tubuh dan pose kuncinya. Titik dalam meter di ruang orangnya: menghadap +z (ke rombong), kaki di y=0, tangan kanannya di x negatif.
# Bibir rombong ada di z 0,265 dan tinggi 1,04; gagang kresek diserahkan di SERAH.
import copy,numpy as np
from tubuh import Tubuh,rot
R=np.radians
SERAH=np.array([-.20,1.345,.315])
LEMAS=[[18,26,14,3],[24,30,16,0],[28,34,18,-2],[30,36,20,-5]];LEMAS_IBU=[12,8,6,8,14]
KAIT=[[52,66,34,0],[56,70,36,0],[58,72,36,-1],[58,72,36,-3]];KAIT_IBU=[24,16,14,22,26]   # menggenggam gagang kresek
JEPIT=[[42,38,18,-2],[50,46,22,0],[56,52,26,1],[60,56,28,3]];JEPIT_IBU=[22,20,16,10,18]   # menjepit uang
TUMPU=[[12,18,10,5],[14,20,10,1],[16,22,12,-3],[18,26,14,-8]];TUMPU_IBU=[4,4,6,16,20]
HP=[[34,40,24,4],[36,44,26,1],[38,48,28,-2],[40,50,30,-5]];HP_IBU=[30,14,14,20,24]
def badan(nama):
    if nama=='kaus':return Tubuh([('asian-male-young',1),('universal-male-young-averagemuscle-averageweight',1),('universal-male-young-averagemuscle-maxweight',.3)],1.72)
    return Tubuh([('asian-female-young',1),('universal-female-young-averagemuscle-averageweight',1),('universal-female-young-averagemuscle-maxweight',.25)],1.65)
def pose(t,nama,p):
    """mengisi t.R untuk satu pose"""
    t.R={n:np.eye(3) for n in t.nama};k=t.H('upperarm01.L')[1]/1.40;condong={'terima':4.5,'bayar':4,'tunggu':1.6}.get(p,.6);putar={'terima':3.2,'bayar':3.,'tunggu':(1.2 if nama=='kaus' else -1.5)}.get(p,0)
    for n in('spine04','spine03','spine02'):t.R[n]=rot([1,0,0],R(condong))@rot([0,1,0],R(putar))
    t.R['neck02']=rot([1,0,0],R(2));t.R['head']=rot([1,0,0],R(3))
    gantung=lambda s:(t.lengan(s,[(-.255 if s=='R' else .255),.80*k,.06],[(-.5 if s=='R' else .5),.1,-1],[.06*(1 if s=='R' else -1),-1,.16],[(1 if s=='R' else -1),0,-.15]),t.jari(s,LEMAS,LEMAS_IBU))
    bawaL=lambda:(t.lengan('L',[.262,1.10*k,.075] if nama=='kaus' else [.255,1.02*k,.12],[.55,-.7,-.6] if nama=='kaus' else [.42,-.85,-.32],[-.32,-.42,.85],[-.75,-.62,-.1]),t.jari('L',KAIT,KAIT_IBU))
    if p=='jalan':gantung('R');gantung('L')
    elif p=='tunggu':
        if nama=='kaus':gantung('R');t.lengan('L',[.235,1.108,.135],[.55,-.55,-.5],[-.22,-.3,1],[0,-1,-.25],bahu=R(2));t.jari('L',TUMPU,TUMPU_IBU)
        else:t.lengan('L',[.085,1.12,.25],[.5,-.85,-.2],[-.2,.75,.62],[-.35,.55,-.75]);t.jari('L',HP,HP_IBU);t.lengan('R',[-.19,1.108,.135],[-.55,-.55,-.5],[.25,-.3,1],[0,-1,-.25],bahu=R(2));t.jari('R',TUMPU,TUMPU_IBU)
    elif p=='terima':
        gantung('L');t.lengan('R',[-.215,1.315,.225],[-.55,-.8,-.1],[.12,-.02,1],[.35,-.9,-.1],maju=R(9));t.jari('R',KAIT,KAIT_IBU)
    elif p=='pindah': # kresek dibawa ke depan perut, tangan kiri ikut memegang gagangnya
        t.lengan('R',[-.07,1.185*k,.165],[-.7,-.7,-.3],[.75,-.12,.62],[.25,-.96,0]);t.jari('R',KAIT,KAIT_IBU);t.lengan('L',[.085,1.18*k,.165],[.7,-.7,-.3],[-.75,-.12,.62],[-.25,-.96,0]);t.jari('L',KAIT,KAIT_IBU)
    elif p=='saku':bawaL();t.lengan('R',[-.235,.88*k,.045],[-.6,.1,-.9],[.1,-1,.25],[.95,0,.3]);t.jari('R',JEPIT,JEPIT_IBU)
    elif p=='bayar':bawaL();t.lengan('R',[-.205,1.265,.235],[-.55,-.8,-.15],[.18,.12,.95],[.75,-.65,.05],maju=R(8));t.jari('R',JEPIT,JEPIT_IBU)
    elif p=='bawa':bawaL();gantung('R')
    return t.R
POSE=['tunggu','jalan','terima','pindah','saku','bayar','bawa']
DASAR='tunggu'
def semua(nama):t=badan(nama);return t,{p:copy.deepcopy(pose(t,nama,p)) for p in POSE}
