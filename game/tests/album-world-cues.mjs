import assert from 'node:assert/strict'
import {createServer} from 'vite'

const app=await createServer({configFile:false,logLevel:'error',appType:'custom',
  server:{watch:null,hmr:false,ws:false,middlewareMode:true},optimizeDeps:{noDiscovery:true}})
try{
  // The turntable and the mounted chase use the same speed integral.
  const {rampDistance}=await app.ssrLoadModule('/src/album/worlds/world.ts')
  assert.deepEqual([-1,0,1,2,3,4,9].map(rampDistance),[0,0,7/128,3/8,135/128,2,7])
  const {dateAt,bar,firstDate}=await app.ssrLoadModule('/src/album/worlds/songs/calendar-road.ts')
  const {distance}=await app.ssrLoadModule('/src/album/worlds/songs/amber-junction.ts')
  const {consist}=await app.ssrLoadModule('/src/album/worlds/rail.ts')
  const {elevation}=await app.ssrLoadModule('/src/manhattan/line.ts')
  for(const last of [7,0,3,5,1,6,4,2]){
    assert.equal(dateAt(firstDate+last*bar),24+last)
    assert.equal(dateAt(firstDate+last*bar+.609),24+last)
  }
  assert.equal(dateAt(117.634),-3)
  assert.equal(dateAt(137),0)
  for(const [from,to,x] of [[0,15,0],[48,55,374],[102,116,1122]]){
    for(let t=from;t<=to;t+=.25)assert.equal(distance(t),x)
  }
  for(const time of [15,22,45,48,55,58,98,102,116,125]){
    const step=.001
    const left=(distance(time)-distance(time-step))/step
    const right=(distance(time+step)-distance(time))/step
    assert(Math.abs(left-right)<1e-4,'Train jumped at '+time)
  }
  const result={position:{set(x,y,z){Object.assign(this,{x,y,z})}},rotation:{}}
  for(const direction of [-1,1]){
    const run={position:w=>distance(w.seconds),spacing:374,cars:6,length:16.59}
    const {slots,motion}=consist([{x:37.6,reverse:direction<0,deck:8.18,phase:35}],run)
    for(let seconds=0;seconds<201;seconds+=.59){
      for(let i=0;i<slots.length;i++){
        const pos=slots[i].matrix.elements
        motion({seconds},result,0,i,slots[i])
        const z=pos[14]+direction*result.position.x
        const h=result.position.y-8.18
        const tilt=result.rotation.z
        for(const x of [-5.326,5.326]){
          const deck=elevation(z+direction*x*Math.cos(tilt))
          assert(Math.abs(deck-h-x*Math.sin(tilt))<.004,'Wheels off the rail at '+z)
        }
      }
    }
  }
  console.log('Seven speed integrals, eight page changes, three station stops and both directions over the survey passed')
}finally{await app.close()}
