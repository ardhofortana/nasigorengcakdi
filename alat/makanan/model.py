# Gumpalan nasi dan potongan bahan, dengan bayangan sela (AO) dari Cycles sebagai warna titik
import bpy,sys,json,base64,numpy as np
out=sys.argv[1];rng=np.random.default_rng(11);mm=.001
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=48;w=bpy.data.worlds.new('w');S.world=w;w.light_settings.distance=.006
def acakR():
    q=rng.normal(size=4);q/=np.linalg.norm(q);a,b,c,d=q
    return np.array([[1-2*(c*c+d*d),2*(b*c-a*d),2*(b*d+a*c)],[2*(b*c+a*d),1-2*(b*b+d*d),2*(c*d-a*b)],[2*(b*d-a*c),2*(c*d+a*b),1-2*(b*b+c*c)]])
def ico(sub):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1);o=bpy.context.object;me=o.data;V=np.empty(len(me.vertices)*3);me.vertices.foreach_get('co',V);F=np.array([list(p.vertices) for p in me.polygons]);bpy.data.objects.remove(o);return V.reshape(-1,3),F
def butir(ns,nr):
    V=[];F=[];pj,lb=2.75*mm*rng.uniform(.8,1.15),1.32*mm*rng.uniform(.88,1.15);lk=rng.uniform(.0,.5)*mm
    V.append([0,0,-pj])
    for j in range(1,nr):
        t=np.pi*j/nr;z=-np.cos(t);r=np.sin(t)**.72
        for i in range(ns):a=2*np.pi*(i+.5*(j%2))/ns;V.append([np.cos(a)*r*lb+lk*(1-z*z)*1.0,np.sin(a)*r*lb*.92,z*pj])
    V.append([0,0,pj]);n=len(V)-1
    for i in range(ns):F.append([0,1+(i+1)%ns,1+i]);F.append([n,n-ns+i,n-ns+(i+1)%ns])
    for j in range(nr-2):
        for i in range(ns):a=1+j*ns+i;b=1+j*ns+(i+1)%ns;F+= [[a,b,b+ns],[a,b+ns,a+ns]]
    return np.array(V),np.array(F)
def gumpal(k,ns,nr,R,seed):
    # inti lunak berbenjol + butir yang setengah tenggelam; sisi yang tenggelam dibuang
    r=np.random.default_rng(seed);iv,iF=ico(2);dr=r.normal(size=(5,3));dr/=np.linalg.norm(dr,axis=1)[:,None];amp=r.uniform(.12,.34,5);sq=r.uniform(.82,1.12,3)
    jari=lambda u:R*(.80+(amp*np.maximum(0,u@dr.T)**3).sum(1)+.05*np.sin(u@np.array([7.,5,9])+seed))
    core=iv*jari(iv)[:,None]*sq*.90;Vs=[core];Fs=[iF];C=[np.full(len(core),.35)];n=len(core)
    pts=[]
    while len(pts)<k:
        best=max((r.normal(size=3) for _ in range(14)),key=lambda c:min([np.linalg.norm(c/np.linalg.norm(c)-p) for p in pts] or [9]));pts.append(best/np.linalg.norm(best))
    for u in pts:
        v,f=butir(ns,nr);z=np.cross(u,r.normal(size=3));z/=np.linalg.norm(z);z=z+u*r.uniform(-.38,.38);z/=np.linalg.norm(z);x=np.cross(u,z);x/=np.linalg.norm(x);y=np.cross(z,x);M=np.stack([x,y,z],1)
        c=u*jari(u[None])[0]*sq*r.uniform(.94,1.05);p=v@M.T+c;l=np.linalg.norm(p/sq,axis=1);dalam=l-jari(p/sq/l[:,None])*.95
        f=f[dalam[f].mean(1)>0];pakai=np.unique(f);peta=-np.ones(len(p),int);peta[pakai]=np.arange(len(pakai));Vs.append(p[pakai]);Fs.append(peta[f]+n);n+=len(pakai);C.append(np.full(len(pakai),r.uniform()))
    return np.concatenate(Vs),np.concatenate(Fs),np.concatenate(C)
def simpan(V,F,id_,halus=True,ao_jarak=.006,extra=None):
    me=bpy.data.meshes.new('m');me.from_pydata(V.tolist(),[],F.tolist());me.polygons.foreach_set('use_smooth',[halus]*len(F));ca=me.color_attributes.new('ao','FLOAT_COLOR','POINT');me.color_attributes.active_color=ca;o=bpy.data.objects.new('m',me);S.collection.objects.link(o)
    m=bpy.data.materials.new('m');me.materials.append(m);w.light_settings.distance=ao_jarak;bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.bake(type='AO',target='VERTEX_COLORS')
    a=np.empty(len(V)*4);me.color_attributes['ao'].data.foreach_get('color',a);a=a.reshape(-1,4)[:,0];N=np.empty(len(V)*3);me.vertices.foreach_get('normal',N);bpy.data.objects.remove(o)
    s=float(np.abs(V).max());b=lambda x:base64.b64encode(x.tobytes()).decode();col=np.stack([a,id_,extra if extra is not None else np.zeros(len(V))],1)
    return dict(n=len(V),t=len(F),skala=s,pos=b(np.round(V/s*32767).astype('<i2')),nor=b(np.round(N.reshape(-1,3)*127).astype('i1')),sifat=b(np.round(np.clip(col,0,1)*255).astype('u1')),idx=b(F.astype('<u2').ravel()))
def ns3(p,s):
    r=np.random.default_rng(s);o=0
    for k in range(4):
        d=r.normal(size=(3,3));ph=r.uniform(0,6.28,3);o=o+np.sin(p@d.T*(1.6**k)+ph).sum(1)/(1.7**k)
    return o/4
def telur(s):
    V,F=ico(3);n1,n2,n3=ns3(V*1.3,s),ns3(V*2.6,s+50),ns3(V*5,s+90);r=1+.30*n1+.16*n2+.07*n3;P=V*r[:,None]*np.array([9.5,3.6,6.8])*mm;P[:,1]+=2.2*mm*np.sin(P[:,0]/mm*.32+s)+1.2*mm*np.sin(P[:,2]/mm*.5+s*2);return P,F,np.clip(.5+n2*.6,0,1)
def helai(pj,lb,nx,nz,fn,tebal):
    u,v=np.meshgrid(np.linspace(-1,1,nx),np.linspace(-1,1,nz));P=fn(u.ravel(),v.ravel());n=len(P);F=[]
    for j in range(nz-1):
        for i in range(nx-1):a=j*nx+i;F+=[[a,a+1,a+nx+1],[a,a+nx+1,a+nx]]
    return P,np.array(F),u.ravel(),v.ravel()
def sawi(s):
    r=np.random.default_rng(s);L,W=r.uniform(12,17),r.uniform(6,9);a,b,c=r.uniform(.6,1.6),r.uniform(.15,.35),r.uniform(0,6)
    def f(u,v):
        w=W*(1-.55*np.abs(v)**2.2)*(1+.12*np.sin(v*9+c)+.07*np.sin(v*21+c*2));x=u*w;z=v*L;y=2.6*np.sin(z*b+c)+1.7*np.abs(u)**1.5*np.sin(z*.55+c)+1.3*np.sin(x*.5+z*.3)
        th=x*a*.09;return np.stack([x*np.cos(th),y+x*np.sin(th),z],1)*mm
    P,F,u,v=helai(0,0,9,15,f,0);urat=np.maximum(np.exp(-(u/.10)**2),.5*np.exp(-(((v*4+np.abs(u)*2)%1-.5)/.12)**2)*(np.abs(u)<.9));return P,F,urat
def strip(s,L,W,kl):
    r=np.random.default_rng(s);c=r.uniform(0,6,4)
    def f(u,v):
        t=v*L;a=v*kl+c[3]*.0;return np.stack([u*W+2.2*np.sin(v*2.1+c[0]),1.8*np.sin(v*3+c[1])+u*u*.8+1.2*np.cos(v*kl),t],1)*mm
    P,F,u,v=helai(0,0,4,13,f,0);return P,F,np.exp(-(u/.4)**2)
def ayam(s):
    r=np.random.default_rng(s);n=7;m=13;V=[];F=[];c=r.uniform(0,6,3);L=r.uniform(8,12)
    for j in range(m):
        t=j/(m-1)*2-1;R=(1-np.abs(t)**3)*r.uniform(1.9,2.5)+.25
        for i in range(n):a=2*np.pi*i/n;q=R*(1+.35*np.sin(a*2+c[0])+.2*np.sin(a*3+t*3+c[1]));V.append([np.cos(a)*q+1.6*np.sin(t*1.8+c[2]),np.sin(a)*q*.72,t*L])
    for j in range(m-1):
        for i in range(n):a=j*n+i;b=j*n+(i+1)%n;F+=[[a,b,b+n],[a,b+n,a+n]]
    V=np.array(V)*mm;return V,np.array(F),r.uniform(0,1,len(V))
H=dict(gumpal=[],gumpalR=[],telur=[],sawi=[],kol=[],ayam=[])
for i in range(6):H['gumpal'].append(simpan(*gumpal(46,5,3,8.0*mm,i+1),ao_jarak=.004))
for i in range(4):H['gumpalR'].append(simpan(*gumpal(32,4,3,8.0*mm,i+11),ao_jarak=.004))
for i in range(4):V,F,e=telur(i*7+1);H['telur'].append(simpan(V,F,e,ao_jarak=.008))
for i in range(4):V,F,e=sawi(i*5+2);H['sawi'].append(simpan(V,F,e))
for i in range(3):V,F,e=strip(i+3,13,2.0,2.2);H['kol'].append(simpan(V,F,e))
for i in range(3):V,F,e=ayam(i+20);H['ayam'].append(simpan(V,F,e))
json.dump(H,open(out,'w'));print({k:[(a['n'],a['t'],round(a['skala']*1000,1)) for a in v] for k,v in H.items()})
