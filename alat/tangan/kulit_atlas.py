import numpy as np
def atlas(uv):
    o=np.empty_like(uv);c=uv.mean(1)[:,0]<.15+.0 if False else uv[:,:,1].mean(1)>.5
    arm=c;h=~c;a=uv[arm];b=uv[h]
    lo,hi=b.min((0,1)),b.max((0,1));k=.655/(hi-lo).max();o[h]=(b-lo)*k+.008
    lo2,hi2=a.min((0,1)),a.max((0,1));t=(a-lo2)/(hi2-lo2);o[arm]=np.stack([.68+t[...,1]*.312,.008+t[...,0]*.984],-1)
    return o,arm
