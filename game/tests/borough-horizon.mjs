import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import * as T from 'three'
import {createServer} from 'vite'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
  const {FIFTH,MADISON,elevation,latitude,width}=await load('manhattan/line')
  const {bounds}=await load('borough/streets')
  assert.ok(existsSync('src/borough/horizon.ts'),'The avenue runs out of paving beyond 97th Street')
  const {beyond}=await load('borough/horizon')
  const wall=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  const group=new T.Group(),start=performance.now()
  for(let j=-2;j<=32;j++)beyond(j,group,wall)
  const built=performance.now()-start
  let faces=0,high=0,tiles=0
  assert.ok(group.children.length<=41)
  for(const mesh of group.children){
    assert.equal(mesh.material,wall,'Additional atlas for the distant view')
    const {position:p,normal,tile}=mesh.geometry.attributes
    assert.ok(normal.array.every(Number.isFinite))
    for(let k=0;k<p.count;k++){
      const x=p.getX(k),z=p.getZ(k)
      assert.ok(z<=bounds.north||z>=bounds.south||x>=bounds.east||x<=bounds.west,'Scenery encroaches on playable addresses')
      assert.ok(p.getY(k)>elevation(z)-4)
      if(p.getY(k)>elevation(z)+67)high++
      if(tile.getX(k)<16)tiles++
    }
    faces+=mesh.geometry.index.count/3
    mesh.geometry.computeBoundingSphere()
  }
  assert.ok(high>300&&tiles>2500)
  assert.ok(faces<63000,'Far housing exceeds the triangle budget · '+faces)
  const ray=new T.Raycaster()
  const origin=new T.Vector3(),down=new T.Vector3(0,-1,0)
  const road=(x,z)=>{
    ray.set(origin.set(x,elevation(z)+30,z),down)
    const hit=ray.intersectObjects(group.children)[0]
    assert.ok(hit&&Math.abs(hit.point.y-elevation(z)-.02)<.05,'A street ends or is obstructed at '+[x,z,hit?.point.y])
  }
  let rays=0
  for(const x of [FIFTH,MADISON,302])for(const sign of [-1,1]){
    for(let j=1;j<237;j+=8){
      const z=sign<0?-3151-j:latitude(57)+j
      road(x+2.2,z)
      rays++
    }
  }
  for(let n=57;n<=97;n++)for(const x of [392.03,424,509,604,736]){
    road(x,latitude(n)+(n===57?1:-1))
    rays++
  }
  for(const n of [57,58,59,65,79,97])for(const x of [-218.12,-220.48,-222.27]){
    for(const s of [-.41,.41]){
      road(x,latitude(n)+s*width(n))
      rays++
    }
  }
  for(const n of [57,58,59])for(const x of [-257.1,-385.17,-615.34]){
    road(x,latitude(n)+1.62)
    rays++
  }
  for(const n of [65,79,97]){
    ray.set(origin.set(-217,elevation(latitude(n))+2.38,latitude(n)),new T.Vector3(-1,0,0))
    const underpass=ray.intersectObjects(group.children)[0]
    assert.ok(underpass&&underpass.distance<20,'Open end of transverse at '+n)
  }
  let facades=0
  for(const x of [14,27,65,129,141,177,205,278]){
    ray.set(origin.set(x,elevation(-3135)+2.8,-3135),new T.Vector3(0,0,-1))
    if(ray.intersectObjects(group.children).length)facades++
  }
  assert.ok(facades>=7,'Holes behind the northern storefronts')
  const {alignment,services}=await load('manhattan/line')
  const {Stroll}=await load('borough/stroll')
  const {Colliders}=await load('world/colliders')
  const {BusPhysics}=await load('bus/physics')
  const route=alignment(services[2]),col=new Colliders()
  const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
  const walk=new Stroll({route,bus,sky:0,district:{col,scene:new T.Scene()},coach:{people:[]},model:{doors:1},notice(){}})
  for(const [x,z,yaw] of [[bounds.east,latitude(65),-Math.PI/2],[bounds.west,latitude(79),Math.PI/2],
                           [FIFTH,bounds.north,0],[MADISON,bounds.south,Math.PI]]){
    bus.x=bus.z=0;bus.yaw=yaw+Math.PI*.5
    const landing=bus.toWorld(2.21,0,-4.38)
    bus.x=x+Math.sin(yaw)*4.2-landing.x;bus.z=z+Math.cos(yaw)*4.2-landing.z
    assert.ok(walk.start())
    assert.doesNotMatch(walk.hint,/edge/i)
    for(let i=0;i<87;i++)walk.step(1/60,{forward:1,run:true})
    assert.ok(Math.hypot(walk.x-x,walk.z-z)<.02,'The walk went outside the survey')
    assert.match(walk.hint,/District edge.*Bus/,'Give the driver a clear way home at the edge')
    walk.step(1/60,{turn:Math.PI})
    assert.doesNotMatch(walk.hint,/edge/i)
    walk.home()
    for(let i=0;i<124&&walk.returning;i++)walk.step(1/60)
    assert.ok(walk.canBoard&&!walk.returning)
    walk.stop()
  }
  walk.dispose()
  console.log(rays,'continuation street checks,',facades,'northern sight lines,',faces,'triangles in all sections, built in',Math.round(built),'ms')
}finally{await server.close()}
