import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Scene} from 'three'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
  const {Stroll}=await load('borough/stroll')
  const {addBuildings,streetLevel}=await load('borough/streets')
  const {alignment,services,FIFTH,MADISON,half,elevation,latitude,width}=await load('manhattan/line')
  const {Colliders,discContact}=await load('world/colliders')
  const {BusPhysics}=await load('bus/physics')
  const {Rng}=await load('core/math')
  const col=new Colliders()
  addBuildings(col)
  // A range of lamp, bin and tree obstructions at each kerb, in addition
  // to the surveyed building walls and the actual shelter footprints.
  for(const a of [FIFTH,MADISON])for(let n=58;n<=96;n++){
    const z=.5*(latitude(n+1)+latitude(n))
    for(const side of [-1,1]){
      for(const d of [-23.83,3.7,24.53])col.post(a+side*(half(a)+.741),z+d,.302)
      for(const d of [-28.1,.98,26.13])col.post(a+side*(half(a)+2.48),z+d,.288,'timber')
    }
  }
  const rng=new Rng(7645)
  const actors=Array.from({length:42},(_,i)=>({
    lane:i%4>1?3.45:1.52,edge:i%2?1:-1,path:i%5===i%3&&i>7?0:rng.range(12,29),offset:rng.next()
  }))
  let count=0,mobile=0,still=0,wanted=0,rays=0,near=0,queue=Infinity,apart=Infinity,slowest=0,allTime=0
  for(const line of services){
    const route=alignment(line)
    const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
    const walk=new Stroll({route,bus,district:{col,scene:new Scene()},sky:0,coach:{people:[]},model:{doors:1},notice(){}})
    const promenade=walk.promenade
    assert.ok(promenade,'Moving people have no shelter or queue clearance')
    const stops=route.stops.map(s=>route.at(s))
    const blocks=new Colliders()
    for(const b of [...col.all,...walk.platforms,...walk.fixtures,...walk.shoppers])blocks.add(b)
    for(const a of [FIFTH,MADISON])for(let n=58;n<=96;n++)for(const side of [-1,1]){
      const previous=[]
      const curb=a+side*half(a),z0=latitude(n+1),z1=latitude(n)
      const stop=stops.find(s=>Math.abs(s.x-a)<.1&&s.z>=z0&&s.z<=z1&&s.tz*side<0)
      const neighbours=[...blocks.near(curb,(z0+z1)/2,48)].filter(b=>
        Math.abs(b.x-curb)<8+Math.hypot(b.hx,b.hz)&&Math.abs(b.z-(z0+z1)/2)<44+Math.hypot(b.hx,b.hz))
      for(let i=n%5;i<actors.length;i+=5){
        const actor=actors[i]
        if(actor.edge!==side)continue
        const t=performance.now()
        const path=promenade.track(n,a,i,actor)
        const elapsed=performance.now()-t
        slowest=Math.max(slowest,elapsed);allTime+=elapsed
        assert.equal(path,promenade.track(n,a,i,actor),'Path rebuilt on identical input')
        if(actor.path)wanted++
        assert.ok(path,'No legal stance for actor '+[line.code,n,a,i])
        if(path.length)mobile++
        else still++
        const steps=Math.max(1,Math.ceil(path.length/.145)),p={x:0,z:0,yaw:0}
        let last
        const sampled=[]
        for(let k=0;k<=steps;k++){
          path.read(k/steps,p)
          const {x,z,yaw}=p
          const tag=[line.code,n,a,i,x,z].join(' / ')
          assert.ok(Number.isFinite(yaw)&&Math.abs(yaw)<.55,'Impossible turn · '+tag)
          assert.ok(z>z0+width(n+1)+3.9&&z<z1-width(n)-3.9,'Walked into a crossing · '+tag)
          assert.ok((x-curb)*side>=.736,'Went into traffic · '+tag)
          assert.ok(Math.abs(streetLevel(x,z)-elevation(z)-.17)<.021,'Missed kerb · '+tag)
          if(last&&path.length){
            const stride=Math.hypot(x-last.x,z-last.z)
            assert.ok(stride<.153&&stride>path.length/steps*.94,'Discontinuous pace · '+tag)
          }
          if(stop&&Math.abs(z-stop.z)<10){
            queue=Math.min(queue,(x-curb)*side)
            near++
            assert.ok((x-curb)*side>3.1,'Inside passenger queue · '+tag)
          }
          for(const b of neighbours)if(Math.abs(x-b.x)<1+b.hx+b.hz&&Math.abs(z-b.z)<1+b.hx+b.hz)
            assert.ok(!discContact(x,z,.363,b),'Walker clipped an obstacle · '+tag+' / '+[b.x,b.z,b.hx,b.hz,b.yaw])
          for(const points of previous)for(const q of points){
            if(Math.abs(z-q.z)>1.01)continue
            const gap=Math.hypot(x-q.x,z-q.z)
            apart=Math.min(apart,gap)
            assert.ok(gap>.626,'Shared pedestrian path · '+tag+' with '+[q.x,q.z])
          }
          last={x,z};sampled.push(last);rays++
        }
        previous.push(sampled)
        count++
      }
    }
    walk.dispose()
  }
  assert.ok(mobile>wanted*.79&&still>0&&near>850)
  console.log({count,wanted,mobile,still,rays,near,queue,apart,slowest,allTime})
}finally{await server.close()}
