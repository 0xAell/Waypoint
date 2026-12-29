import assert from 'node:assert/strict'
import {createServer} from 'vite'

const app=await createServer({configFile:false,logLevel:'error',appType:'custom',
  server:{watch:null,hmr:false,ws:false,middlewareMode:true},optimizeDeps:{noDiscovery:true}})
try{
  const {Mantle}=await app.ssrLoadModule('/src/album/worlds/mantle.ts')
  const cape=new Mantle()
  const fixed=cape.points.slice(0,3*cape.stride)
  let links=0,error=0,extent=0
  for(let i=0;i<521;i++){
    const time=i*197.207/521,wind=(i%47)*.031
    cape.solve(time,wind)
    const p=cape.points
    assert.deepEqual(p.slice(0,3*cape.stride),fixed)
    for(let j=1;j<=cape.steps;j++)for(let x=0;x<cape.stride;x++){
      const k=3*(j*cape.stride+x),h=k-3*cape.stride
      const d=Math.hypot(p[k]-p[h],p[k+1]-p[h+1],p[k+2]-p[h+2])
      error=Math.max(error,Math.abs(d-cape.length[x]/cape.steps))
      extent=Math.max(extent,Math.abs(p[k]),Math.abs(p[k+2]))
      links++
    }
    if(!(i%47)){
      const copy=p.slice()
      cape.solve(33,.971)
      cape.solve(time,wind)
      assert.deepEqual(p,copy)
    }
  }
  console.log(JSON.stringify({links,error,extent}))
  assert(error<.000005&&extent<22)
}finally{await app.close()}
