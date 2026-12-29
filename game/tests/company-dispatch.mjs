import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Group,Scene} from 'three'
import {createServer} from 'vite'

// Record the first pose and final disposal of real figures. No timing
// threshold depends on the speed of the machine running the test.
const cpu={name:'curb',enforce:'pre',load(id){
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
  const {bench,deck}=await server.ssrLoadModule('/src/bus/saloon.ts')
  const {Figure}=await server.ssrLoadModule('/src/passengers/figure.ts')
  const route=alignment(services[0])
  const update=Figure.prototype.update,dispose=Figure.prototype.dispose
  const made=new Set(),active=new Set()
  Figure.prototype.update=function(...args){
    if(!made.has(this)){
      made.add(this)
      active.add(this)
    }
    assert.ok(active.has(this),'A retired figure moved again')
    return update.apply(this,args)
  }
  Figure.prototype.dispose=function(){
    assert.ok(active.delete(this),'The same figure left twice')
    return dispose.call(this)
  }
  let observed=0,offstage=0,interval=Infinity,time=0
  const dt=1/30
  const sizes=[1,5,1,4,2]
  const tickets=sizes.flatMap((n,from)=>Array.from({length:n},(_,i)=>({from,to:from+1,paid:!!(i%2),style:20179+from*17+i})))
  for(const mode of ['regular','winter','bypass','resume','close']){
    const seats=bench.slice(0,6).flatMap((z,i)=>[-1,1].map(d=>({
      x:d*(i?.503:.49),y:deck,z,taken:false,vip:i>0&&i<5,narrow:!i,
    })))
    const world=new Scene(),cabin=new Group(),model={cabin,seats,doors:1,stepwells:new Stepwells()}
    model.stepwells.resume()
    world.add(cabin)
    const bus=new BusPhysics(route,{ground:(x,z)=>elevation(z)},{})
    const paid=[]
    const co=new Saloon(model,world,route,tickets,(_,t)=>paid.push(t),mode==='winter'?3:0)
    let last=-10
    const stage=()=>{
      const visible=new Set(co.people.map(p=>p.rider.fig))
      for(const f of active)if(!visible.has(f)){
        assert.ok(!f.root.parent,'A future booking appeared early')
        offstage++
      }
    }
    for(let i=0;i<=sizes.length;i++){
      const s=route.stops[i]
      bus.place(s,dock(route,s))
      cabin.position.set(bus.x,bus.y,bus.z)
      cabin.rotation.y=bus.yaw
      cabin.updateMatrixWorld(true)
      const now=made.size
      co.expect(i,s)
      if(i&&mode!=='bypass'&&mode!=='resume'){
        assert.equal(made.size-now,0,'A whole crowd was constructed when the doors closed')
        observed+=sizes[i]??0
      }
      const next=co.people.filter(p=>p.rider.state==='waiting')
      assert.deepEqual(next.map(p=>p.ticket),tickets.filter(t=>t.from===i))
      assert.ok(next.every(p=>p.rider.fig.root.parent===world))
      stage()
      if(i===1&&mode==='bypass'){
        co.bypass()
        continue
      }
      co.open(i)
      for(let j=0;!co.clear&&j<1200;j++){
        const before=made.size
        co.step(bus,dt,time+=dt,true)
        if(made.size>before){
          assert.equal(made.size-before,1,'More than one figure built in a single update')
          interval=Math.min(interval,time-last)
          last=time
          stage()
        }
        if(mode==='close'&&j===22)break
      }
      if(mode==='close')break
      assert.ok(co.clear)
      if(mode==='resume'&&i===1){
        co.restore(i,[true,true],co.seatNumbers(),s)
        assert.equal(co.seated,sizes[i])
      }
    }
    if(mode!=='close')assert.deepEqual(paid,tickets.filter(t=>mode!=='bypass'||t.from!==1))
    co.dispose()
    assert.equal(active.size,0,'An unused booking survived signoff')
    assert.ok(seats.every(s=>!s.taken))
  }
  console.log(made.size,'created and retired ·',observed,'ready at dispatch ·',offstage,'offstage observations · closest builds',interval.toFixed(2),'s apart')
  assert.ok(observed>20&&offstage>20&&interval>.18)
}finally{await server.close()}
