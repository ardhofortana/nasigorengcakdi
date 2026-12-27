import json,re,numpy as np
import os
S=os.environ.get('MAKEHUMAN','makehuman')+'/' # folder berisi base.obj, default.mhskel, dll
def muat(otot=.45):
    V=[];VT=[];F=[];g=''
    for l in open(S+'base.obj'):
        p=l.split()
        if not p: continue
        if p[0]=='v': V.append([float(a) for a in p[1:4]])
        elif p[0]=='vt': VT.append([float(a) for a in p[1:3]])
        elif p[0]=='g': g=p[1]
        elif p[0]=='f' and g=='body': F.append([tuple(int(b)-1 for b in q.split('/')[:2]) for q in p[1:]])
    V=np.array(V)
    for n,w in (('asian-male-young',1),('universal-male-young-averagemuscle-averageweight',1-otot),('universal-male-young-maxmuscle-averageweight',otot),('r-hand-fingers-length-incr',.6)):
        for l in open(S+n+'.target'):
            p=l.split()
            if len(p)==4 and p[0].isdigit(): V[int(p[0])]+=w*np.array([float(a) for a in p[1:]])
    rig=json.load(open(S+'default.mhskel')); J={k:V[v].mean(0) for k,v in rig['joints'].items()}
    W=json.load(open(S+'default_weights.mhw'))['weights']
    return V*.1,np.array(VT),F,{k:v*.1 for k,v in J.items()},rig,W
if __name__=='__main__':
    V,VT,F,J,rig,W=muat(); print(V.min(0),V.max(0),len(F))
    b=rig['bones']; print([k for k in b if k.endswith('.R') and re.search('arm|wrist|meta|finger|clav|should',k)])
    for k in ['upperarm01.R','lowerarm01.R','lowerarm02.R','wrist.R','metacarpal1.R','finger1-1.R','finger1-2.R','finger1-3.R','finger2-1.R','finger5-1.R','finger5-3.R']:
        h,t=J[b[k]['head']],J[b[k]['tail']]; print(k,h.round(4),t.round(4),'L%.1fmm'%(1000*np.linalg.norm(t-h)),b[k]['parent'],len(W.get(k,[])))
