import sys
from pegang import *
S3={(i,3):1. for i in range(2,6)}|{(i,2):.55 for i in range(2,6)}|{(i,1):.25 for i in range(2,6)}
POSE={ # jari = telunjuk..kelingking [pangkal, tengah, ujung, buka]; ibu = [putar, buka, puntir, sendi tengah, ujung]; g = [y, z, miring, naik] atau pusat bola
 'sutil':dict(jenis='batang',r=.0136,g=[-.040,-.078,43,-3],smir=2.5,smcp=9,spip=12,jari=[[22,40,20,-2],[46,72,42,-1],[62,84,50,0],[72,82,50,2]],ibu=[-10,-26,34,16,24],sentuh={(2,3):.8,(2,2):.4,(3,3):1.,(3,2):.55,(4,3):1.,(4,2):.5,(5,3):.8,(5,2):.35,(1,3):1.,(1,2):.4,'telapak':.5}),
 'tegak':dict(jenis='batang',r=.0194,g=[-.034,-.066,14,0],jari=[[56,76,44,-2],[60,82,46,0],[62,84,46,0],[62,78,44,3]],ibu=[-22,-38,40,34,40],sentuh=S3|{(1,3):1.,(1,2):.5,'telapak':.7}),
 'botol':dict(jenis='batang',r=.0185,g=[-.034,-.068,16,0],jari=[[50,72,40,-3],[56,80,44,-1],[60,82,46,0],[62,76,44,3]],ibu=[-20,-36,36,26,30],sentuh=S3|{(1,3):1.,(1,2):.4,'telapak':.6}),
 'jumput':dict(jenis='bola',r=.0165,g=[-.020,-.058,-.108],smcp=10,spip=11,jari=[[50,42,24,-1],[56,46,26,0],[60,50,28,0],[62,54,30,1]],ibu=[-22,-30,42,12,18],sentuh={(2,3):1.6,(3,3):1.6,(4,3):.5,(1,3):1.8}),
 # menjepit tepi kertas atau plastik: ujung ibu jari menekan sisi telunjuk dan jari tengah, jari lain terlipat santai
 'jepit':dict(jenis='bola',r=.0045,g=[-.022,-.050,-.112],smcp=9,spip=10,jari=[[52,50,26,-1],[60,58,30,0],[66,66,34,0],[68,68,36,1]],ibu=[-22,-30,42,14,20],sentuh={(2,3):1.8,(3,3):1.1,(1,3):1.8}),
 'jepit2':dict(jenis='bola',r=.004,g=[-.010,-.046,-.098],smcp=9,spip=10,jari=[[46,66,36,-1],[56,72,40,0],[64,78,42,0],[66,78,42,1]],ibu=[-18,-26,38,20,26],sentuh={(2,3):1.8,(1,3):1.8}),
}
if __name__=='__main__':
    n=sys.argv[1];c=POSE[n];t=time.time();z,b,lap,tem=cari(c,int(sys.argv[2]) if len(sys.argv)>2 else 2);g=z[22:]
    if c['jenis']=='bola':q,a=g[:3],n1(np.array([1.,0,.15]))
    else:q,a=np.array([0,g[0],g[1]]),n1(np.array([np.cos(g[2]),np.sin(g[3]),np.sin(g[2])]))
    print(n,'%.0f dtk biaya %.1f tembus %.1f mm'%(time.time()-t,b,tem),'jarak pad',lap);print('  jari',np.degrees(z[:16]).reshape(4,4).round().astype(int).tolist(),'ibu',np.degrees(z[16:21]).round().astype(int).tolist(),'g',(g*1000).round().tolist() if c['jenis']=='bola' else [*(g[:2]*1000).round(1),*np.degrees(g[2:]).round(1)])
    json.dump(dict(x=np.r_[z[:22],np.zeros(5)].tolist(),q=q.tolist(),a=a.tolist(),r=c['r'],bola=c['jenis']=='bola'),open('genggaman_'+n+'.json','w'))
