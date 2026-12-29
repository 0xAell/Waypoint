import assert from 'node:assert/strict'
import {createServer} from 'vite'

const app=await createServer({configFile:false,logLevel:'error',appType:'custom',
  server:{watch:null,hmr:false,ws:false,middlewareMode:true},optimizeDeps:{noDiscovery:true}})
try{
  const {deck,top,axle,radius,roadHalf,SaloonPose}=await app.ssrLoadModule('/src/album/worlds/flyover.ts')
  const p=new SaloonPose(),before=new SaloonPose(),after=new SaloonPose()
  const tau=2*Math.PI,lap=27.17,samples=Math.ceil(lap*120)
  let track=0,vertical=0,lateral=0,slip=0,turn=0,hubs=0
  assert(top(0)-top(Math.PI)-.97>5.9,'Ramp lacks vertical clearance')
  for(let j=-samples;j<=samples;j++){
    const q=tau*j/samples,dt=.0001
    p.update(q)
    before.update(q-dt)
    after.update(q+dt)
    for(const [k,c] of p.hubs.entries()){
      const [a,b,d]=deck(c.station)
      const [x,,z]=deck(c.station,1)
      const across=(x-a)*(c.x-a)+(z-d)*(c.z-d)
      const [x0,y0,z0]=deck(c.station,across)
      const u=before.hubs[k],v=after.hubs[k]
      const rate=Math.hypot(v.x-u.x,v.y-u.y,v.z-u.z)
      assert(Math.hypot(x0-c.x,y0+radius-c.y,z0-c.z)<.0001,'Tyre left the ramp')
      track=Math.max(track,Math.abs(across))
      vertical=Math.max(vertical,Math.abs((k<2?-1:1)*axle*Math.sin(p.pitch)+p.y-b))
      lateral=Math.max(lateral,Math.abs(Math.sin(c.steer)*(v.x-u.x)+Math.cos(c.steer)*(v.z-u.z))/rate)
      slip=Math.max(slip,Math.abs(rate+(v.roll-u.roll)*radius)/rate)
      turn=Math.max(turn,Math.abs(Math.atan2(Math.sin(c.steer-p.yaw),Math.cos(c.steer-p.yaw))))
      hubs++
    }
  }
  assert(track+.15<roadHalf,'Tyre touched the rail')
  assert(vertical<.13,'Suspension exceeded travel')
  assert(lateral<.0001&&slip<.0001,'Wheel slipped or crossed its own path')
  assert(turn<.72,'Excessive steering lock')
  console.log(JSON.stringify({hubs,track,vertical,lateral,slip,turn}))
}finally{await app.close()}
