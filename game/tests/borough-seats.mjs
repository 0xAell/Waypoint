import assert from 'node:assert/strict'
import {PerspectiveCamera,Scene} from 'three'
import {createServer} from 'vite'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
  const {Stroll}=await load('borough/stroll')
  const {streetLevel}=await load('borough/streets')
  const {alignment,elevation,services}=await load('manhattan/line')
  const {Colliders,discContact}=await load('world/colliders')
  const {BusPhysics}=await load('bus/physics')
  const camera=new PerspectiveCamera(73,1.6,.04,920)
  let total=0
  for(const service of services){
    const col=new Colliders(),route=alignment(service)
    const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
    const d={bus,route,sky:0,district:{scene:new Scene(),col},coach:{people:[]},model:{doors:1},notice(){}}
    const walk=new Stroll(d)
    assert.equal(walk.seated,false,'A new walk must start off the bench')
    const {remember}=await load('borough/rest')
    const test=(box,chair,half,stop=false)=>{
      const c=Math.cos(chair),s=Math.sin(chair),reduced=total%4===0
      const u=stop?total%2?1.27:-1.17:.53
      const at=(a,b)=>({x:box.x+c*a+s*b,z:box.z-s*a+c*b})
      const arrive=(behind=false)=>{
        const yaw=chair+(behind?Math.PI:0)
        bus.x=bus.z=0;bus.yaw=yaw+Math.PI/2
        const step=bus.toWorld(2.21,0,-4.38),p=at(u,behind?-3.39:3.39)
        bus.x=p.x-step.x;bus.z=p.z-step.z
        assert.ok(walk.start(), "No initial stance at "+JSON.stringify([total,p,bus.x,bus.z,box]))
        for(let k=0;k<67;k++)walk.step(1/60,{forward:1},reduced)
      }
      arrive()
      const feet=at(u,half+.38)
      walk.neighbours=()=>[feet]
      assert.doesNotMatch(walk.prompt,/Sit/,'Tried to walk onto an occupied seat')
      walk.neighbours=()=>[]
      assert.match(walk.prompt,stop?/Sit at the stop/:/Sit on bench/,'Seat not offered from '+[walk.x,walk.z,walk.yaw,chair])
      assert.equal(walk.interact(),'use')
      assert.equal(walk.strike(),false)
      assert.equal(walk.seated,true)
      const before=walk.distance
      let turn=0
      for(let k=0;k<132;k++){
        const yaw=walk.yaw
        walk.step(1/60,{},reduced)
        turn+=Math.abs(Math.atan2(Math.sin(walk.yaw-yaw),Math.cos(walk.yaw-yaw)))
        assert.ok(!discContact(walk.x,walk.z,.266,box),'Feet passed through the slats')
        walk.camera(camera)
        assert.ok(camera.position.y>streetLevel(walk.x,walk.z)+1.03)
      }
      const eye=at(u,.06)
      assert.ok(walk.seated)
      assert.ok(walk.distance>before+.288)
      assert.ok(Math.hypot(camera.position.x-eye.x,camera.position.z-eye.z)<.179,'Did not line up with the seat')
      assert.ok(Math.abs(camera.position.y-streetLevel(walk.x,walk.z)-1.21)<.119)
      assert.ok(Math.abs(turn-Math.PI)<.118,'Failed to turn towards the street')
      assert.equal(walk.prompt,'Stand up')
      assert.equal(walk.target,'')
      walk.step(1/60,{turn:-.47,look:-.15},reduced)
      assert.ok(walk.seated,'Looking around left the bench')
      if(total%3===0)assert.equal(walk.interact(),'use')
      else if(total%3===1)walk.step(1/60,{forward:1},reduced)
      else walk.home()
      assert.equal(walk.seated,false)
      walk.home()
      for(let k=0;k<248&&walk.returning;k++)walk.step(1/60,{},reduced)
      assert.ok(walk.canBoard&&!walk.returning)
      walk.camera(camera)
      assert.ok(camera.position.y-streetLevel(walk.x,walk.z)>1.55)
      walk.stop()
      if(!stop){
        arrive(true)
        assert.doesNotMatch(walk.prompt,/Sit/,'Access through the backrest')
        walk.stop()
      }
      total++
    }
    for(const yaw of [0,Math.PI,.5*Math.PI,-.5*Math.PI,-1.235]){
      const box={x:332,z:-1110+total*17,hx:1,hz:.32,yaw,surface:'timber'}
      col.add(box);remember(box,yaw,.51,1,.32)
      test(box,yaw,.32)
    }
    const seats=walk.shelters.all.filter(b=>b.hx===.26&&b.hz===2.4)
    assert.equal(seats.length,route.stops.length)
    for(const box of seats)test(box,box.yaw-Math.PI*.5,box.hx,true)
    walk.dispose()
  }
  assert.equal(total,61)
  console.log(total,'sits, turns, eye heights, clear exits and returns, including all 46 shelter benches')
}finally{await server.close()}
