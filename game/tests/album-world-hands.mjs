import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Vector3} from 'three'

const app=await createServer({configFile:false,logLevel:'error',appType:'custom',
  server:{watch:null,hmr:false,ws:false,middlewareMode:true},optimizeDeps:{noDiscovery:true}})
try{
  const {handFrame,handPose}=await app.ssrLoadModule('/src/album/worlds/hand.ts')
  const r=handPose(1),l=handPose(-1)
  const segment=new Vector3(),base=new Vector3(),tip=new Vector3()
  const world=[1,-1].map(handFrame)
  let poses=0,comparisons=0,stretch=0,skin=Infinity,touch=Infinity
  const gap={}
  for(let j=0;j<=120;j++){
    const a=r.solve(j/120),b=l.solve(j/120)
    assert.equal(a.length,14)
    for(let k=0;k<14;k++){
      const m=a[k],n=b[k]
      poses+=2
      assert.equal(m.digit,n.digit)
      assert(Math.abs(m.end.x+n.end.x)+Math.abs(m.end.y-n.end.y)+Math.abs(m.end.z-n.end.z)<.000001)
      if(m.index)assert(m.p.distanceTo(a[k-1].end)<.000001)
      stretch=Math.max(stretch,Math.abs(m.p.distanceTo(m.end)-m.length))
      for(let h=0;h<=12;h++){
        segment.lerpVectors(m.p,m.end,h/12)
        for(let u=0;u<14;u++){
          const other=a[u]
          if(other.digit===m.digit||u<k)continue
          tip.subVectors(other.end,other.p)
          const t=Math.max(0,Math.min(1,base.subVectors(segment,other.p).dot(tip)/tip.lengthSq()))
          const d=base.copy(other.p).addScaledVector(tip,t).distanceTo(segment)-m.base-other.base
          const key=m.digit+'-'+other.digit
          gap[key]=Math.min(gap[key]??Infinity,d)
          skin=Math.min(skin,d)
          comparisons++
        }
        segment.applyMatrix4(world[0])
        base.lerpVectors(n.p,n.end,h/12).applyMatrix4(world[1])
        touch=Math.min(touch,-segment.x-m.base,base.x-n.base)
      }
    }
  }
  console.log(JSON.stringify({poses,comparisons,stretch,skin,touch,gap}))
  assert(stretch<.000001)
  assert(touch>.05,'The hands meet')
  assert(skin>-.02,'Finger joints intersect')
}finally{await app.close()}
