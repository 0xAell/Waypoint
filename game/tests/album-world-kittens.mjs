import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Vector3} from 'three'

const app=await createServer({configFile:false,logLevel:'error',appType:'custom',
  server:{watch:null,hmr:false,ws:false,middlewareMode:true},optimizeDeps:{noDiscovery:true}})
try{
  const {Kitten}=await app.ssrLoadModule('/src/album/worlds/kitten.ts')
  const {places}=await app.ssrLoadModule('/src/album/worlds/index.ts')
  const p=places.find(p=>p.number===118)
  assert.equal(p.id,'multiki')
  const kittens=[new Kitten(-1),new Kitten(1)]
  const prev=[new Vector3(),new Vector3()]
  const centers=[new Vector3(),new Vector3()]
  const takeoff=[0,0]
  const sample=120
  let poses=0,still=0,high=0,minGap=Infinity,lastLanding=0
  for(let i=0;i<=p.duration*sample;i++){
    const t=i/sample
    for(const [j,k] of kittens.entries()){
      k.read(t,t)
      poses++
      assert(k.blink>=.09&&k.blink<=1)
      assert(k.seat>=.86&&k.seat<=1)
      assert(Math.abs(k.look.length()-1)<1e-8)
      assert(Math.abs(k.tail.length()-1)<1e-8)
      const point=k.position
      centers[j].copy(point).add(k.neck)
      if(i&&point.y===0&&prev[j].y===0){
        assert(point.distanceTo(prev[j])<1e-9)
        still++
      }else if(point.y>0){
        if(!prev[j].y)takeoff[j]++
        const flight=k.jumps.find(start=>t>start&&t<start+k.flight)
        assert(flight!==undefined)
        const v=t-flight
        assert(Math.abs(point.y-.5*9.81*v*(k.flight-v))<1e-8)
        high=Math.max(high,point.y)
      }else if(i&&prev[j].y>0)lastLanding=t
      prev[j].copy(point)
      const ear=new Vector3(2.517*k.side,2.613,1.617).applyQuaternion(k.look).add(centers[j])
      assert(ear.distanceTo(k.ears)<1e-8)
      if(i%113===0){
        const before=[...point,...k.neck,...k.ears,...k.look,...k.tail,k.seat,k.blink]
        k.read(123.13,123.13)
        k.read(t,t)
        assert.deepEqual([...point,...k.neck,...k.ears,...k.look,...k.tail,k.seat,k.blink],before)
      }
    }
    minGap=Math.min(minGap,centers[1].distanceTo(centers[0]))
  }
  assert.deepEqual(takeoff,[4,3])
  assert(minGap>7.47)
  assert(Math.abs(lastLanding-99.6)<.009)
  console.log(JSON.stringify({poses,takeoff,still,high,minGap,lastLanding}))
}finally{await app.close()}
