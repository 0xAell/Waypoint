import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {Group,Matrix4,Scene,Vector3} from 'three'

// Real routes, fares, riders, doorway coordinates and step solves. The
// route probes can run without drawing the coach or its shadow atlas.
const cpu={name:'platform',enforce:'pre',load(id){
  if(id.endsWith('/src/world/props.ts'))return 'export const softSprite=null'
  if(id.endsWith('/src/bus/model.ts'))return readFileSync(id,'utf8').split('\n')
    .filter(l=>/^export const (FRONT_DOOR|MID_DOOR)/.test(l)).join('\n')
}}
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},plugins:[cpu],optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
  const {Saloon}=await server.ssrLoadModule('/src/manhattan/coach.ts')
  const {Stepwells}=await server.ssrLoadModule('/src/bus/stepwells.ts')
  const {BusPhysics}=await server.ssrLoadModule('/src/bus/physics.ts')
  const {services,alignment,dock,elevation}=await server.ssrLoadModule('/src/manhattan/line.ts')
  const {berth}=await server.ssrLoadModule('/src/manhattan/schedule.ts')
  const {bench,deck}=await server.ssrLoadModule('/src/bus/saloon.ts')
  const route=alignment(services[0])
  const seats=bench.slice(0,6).flatMap((z,i)=>[-1,1].map(d=>({
    x:d*(i?.503:.49),y:deck,z,taken:false,vip:i>0&&i<5,narrow:!i,
  })))
  const minimum={}
  let cases=0,pairs=0,samples=0,cane=0,tail=0
  const local=new Matrix4(),p=new Vector3()
  const c=Math.cos(1.602),s=Math.sin(1.602)
  const run=(offset,gap,plate,n=4,angle=0,access=false)=>{
    const bus=new BusPhysics(route,{ground:(x,z)=>elevation(z)},{})
    const world=new Scene(),cabin=new Group()
    world.add(cabin)
    const model={cabin,seats,doors:1,stepwells:new Stepwells()}
    model.stepwells.resume()
    cabin.userData.ramp=plate
    const stop=route.stops[cases%2?8:2],site=route.at(stop)
    bus.place(stop+offset,dock(route,stop)+.29-gap)
    bus.yaw+=angle
    const post=route.offset(stop+7.26,site.hw+.59)
    const sin=Math.sin(bus.yaw),cos=Math.cos(bus.yaw)
    assert.ok(berth(route,bus,stop).can,'Fixture must be a permitted stop')
    cabin.position.set(bus.x,bus.y,bus.z)
    cabin.rotation.y=bus.yaw
    cabin.updateMatrixWorld(true)
    const tickets=Array.from({length:2+n},(_,i)=>({from:i<2?0:2,to:i<2?2:5,paid:true,style:30055+i*7}))
    if(access)tickets.push({from:5,to:6,paid:true,style:90017})
    const crossed=[]
    const coach=new Saloon(model,world,route,tickets,(_,ticket)=>{
      crossed.push(ticket)
      // By the time the previous fare reaches the register the last
      // person should be up front, not stranded by the middle doors.
      if(crossed.length!==n-1)return
      const p=coach.people.find(x=>x.ticket===tickets[n+1]).rider.fig.root.position
      const d=bus.toWorld(2.09,0,-4.45)
      tail=Math.max(tail,(d.x-p.x)*site.tx+(d.z-p.z)*site.tz)
    },process.env.COMPANY_WINTER?3:0)
    coach.restore(1,[true,true],[0,5],stop)
    coach.expect(2,stop)
    coach.open(2)
    const dt=1/30
    let j=0
    const note=(kind,d,a,b)=>{
      if(!minimum[kind]||d<minimum[kind].d)minimum[kind]={d,offset,gap,plate,who:a.who,other:b?.who}
    }
    while(!coach.clear&&j++<1100){
      coach.step(bus,dt,j*dt,true)
      const active=[]
      for(const {rider:r} of coach.people){
        const f=r.fig,pos=f.root.position
        if(r.state==='seated'||r.state==='gone'||f.onboard&&pos.x<1.15)continue
        const q=f.onboard?bus.toWorld(pos.x,pos.y,pos.z):pos
        const dx=q.x-site.x,dz=q.z-site.z
        const a={x:-dx*site.tz+dz*site.tx-site.hw,s:dx*site.tx+dz*site.tz,who:r.role+' '+r.state}
        // The open front panels fold partway across the pavement.
        // Test actual skin against the crank and leaf of entrance.ts
        // when the stop box makes a passenger turn in the doorway.
        if(f.onboard&&offset>2.52&&offset<3.13&&pos.z< -3.66&&pos.x<2.03){
          if(r.access)cane++
          const mesh=f.meshes[0],position=mesh.geometry.attributes.position
          f.root.updateMatrixWorld(true)
          local.copy(cabin.matrixWorld).invert().multiply(mesh.matrixWorld)
          for(let i=j%11;i<position.count;i+=11){
            mesh.applyBoneTransform(i,p.fromBufferAttribute(position,i)).applyMatrix4(local)
            if(p.y<.453||p.y>2.47)continue
            samples++
            const x=p.x-1.182,z=.558-Math.abs(p.z+4.45)
            const cross=c*x+s*z-.272*s*c,along=-s*x+c*z+.272*s*s
            note('leaf',Math.max(-.008-cross,cross-.056,-along,along-.558),a)
            const X=cos*p.x+sin*p.z+bus.x-post.x,Z=cos*p.z-sin*p.x+bus.z-post.z
            const out=Z*site.tx-X*site.tz,forward=X*site.tx+Z*site.tz
            const y=p.y+bus.y-post.y
            note('timetable',Math.max(Math.abs(out)-.164,Math.abs(forward)-.11,1.228-y,y-2.033),a)
          }
        }
        for(const b of active){
          pairs++
          note('passengers',Math.hypot(a.x-b.x,a.s-b.s),a,b)
        }
        active.push(a)
        note('mast',Math.hypot(a.x-.59,a.s-7.26),a)
        for(const z of [2.91,-2.67])note('post',Math.hypot(a.x-1.65,a.s-z),a)
      }
    }
    assert.ok(coach.clear,'Traffic stalled at '+offset)
    assert.equal(coach.seated,n)
    assert.deepEqual(crossed,tickets.slice(2,2+n),'A passenger overtook the line')
    assert.equal(coach.boardings-coach.exits,n)
    coach.dispose()
    cases++
  }
  for(const v of [
    [0,.29,0],[-.85,.29,0],[-2.04,.29,0],[-4.5,.29,0],
    [.65,.29,0],[1.56,.29,0],[2.8,.29,0],[3.44,.29,0],[4.53,.29,0],
    [0,.05,0,5],[-1.3,.82,0,4,.03],[3.01,.64,0,3,-.047],
    [-3.74,.4,1,5,.028],[0,.29,1],[1.52,.29,1,3],[4.4,.29,1,5],
    [-1.5,.03,1],[-.4,.03,1],[2.58,.03,0],[2.8,.89,0],
    [2.12,.29,0],[2.14,.73,0],[3.44,.89,0],[3.05,-.065,0],
    [2.82,.29,0],[2.696,.181,0],[2.566,-.065,0],[-1.54,-.065,1],
    [2.82,.29,0,5,0,true],[2.8,.29,0,5,0,true],[3.05,-.065,0,5,0,true],
  ])run(...v)
  console.log(cases,'berths ·',pairs,'passing pairs ·',samples,'sleeve samples',minimum)
  console.log('Last person at most',tail.toFixed(2),'m behind the door')
  assert.ok(tail<2.15,'The line failed to move up')
  assert.ok(cane>18,'No cane passed through the narrow opening')
  assert.ok(samples>100000&&minimum.leaf.d>=0,'Someone brushed the folded leaf')
  assert.ok(minimum.timetable.d>=0,'A shoulder went through the timetable box')
  assert.ok(minimum.passengers.d>.565,'Someone walked into the waiting line')
  assert.ok(minimum.mast.d>.479,'A rider crossed the stop pole')
  assert.ok(minimum.post.d>.373,'Someone brushed a shelter post')
}finally{await server.close()}
