import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Matrix4,Scene,Vector3} from 'three'
import {approach} from './borough-grid.mjs'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
  const {lots}=await load('borough/addresses')
  const {Stroll}=await load('borough/stroll')
  const {streetLevel,addBuildings}=await load('borough/streets')
  const {alignment,elevation,services}=await load('manhattan/line')
  const {BusPhysics}=await load('bus/physics')
  const {Colliders}=await load('world/colliders')
  const route=alignment(services[2]),col=new Colliders()
  addBuildings(col)
  const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
  const scene=new Scene(),e=lots[926].entry
  const duty={route,bus,sky:3,district:{col,scene,winter:true},coach:{people:[]},model:{doors:1},notice:()=>{}}
  const w=new Stroll(duty)
  const salt=scene.getObjectByName('Winter · salt paths')
  assert.ok(salt?.isMesh,'No salted path on the snowy sidewalk')
  const p=salt.geometry.attributes.position
  assert.ok(p.count>1300&&p.count<2700)
  for(let j=0;j<p.count;j++){
    const x=p.getX(j),z=p.getZ(j),y=p.getY(j)
    assert.ok(Math.abs(streetLevel(x,z)-elevation(z)-.17)<.026,'Salt over the road or park '+[j,x,y,z])
    assert.ok(Math.abs(elevation(z)+.172-y)<.001)
  }
  const tracks=()=>scene.getObjectByName('Footprints')
  const approachAndWalk=walk=>{
    approach(walk,bus,e,7.83)
    for(let i=0;i<379;i++)walk.step(1/60,{forward:1})
    assert.ok(walk.inside)
  }
  approachAndWalk(w)
  const mesh=tracks()
  assert.ok(mesh?.isInstancedMesh&&mesh.count>6,'The snow took no footprints')
  assert.equal(mesh.material.depthWrite,false)
  const profile=mesh.geometry.attributes.tracks
  const m=new Matrix4(),point=new Vector3()
  const signs=new Set()
  let prints=0,wet=0,damp=1
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m)
    const a=m.elements
    for(const q of a)assert.ok(Number.isFinite(q))
    signs.add(profile.getX(i))
    if(profile.getY(i)<0){
      wet++
      assert.ok(-profile.getY(i)<damp)
      damp=-profile.getY(i)
      assert.ok(Math.abs(e.y+.004-a[13])<.001)
    }else{
      prints++
      for(let u of [-1,1])for(let v of [-1,1]){
        point.set(u,v,0).applyMatrix4(m)
        assert.ok(Math.abs(streetLevel(point.x,point.z)-point.y)<.026,'A heel hovered over the curb')
      }
    }
  }
  assert.ok(prints>=3&&wet>=3)
  assert.equal(signs.size,2)
  assert.equal(mesh.layers.mask,(1<<29)|1)
  for(let j=0;j<1050;j++)w.step(.05)
  assert.ok(!mesh.visible,'Footprints never faded')
  let released=0
  for(const o of [mesh.material,mesh.geometry,salt.material,salt.geometry])o.addEventListener('dispose',()=>released++)
  w.dispose()
  assert.equal(released,4)
  duty.district.winter=false
  duty.sky=1
  const rain=new Stroll(duty)
  assert.ok(!scene.getObjectByName('Winter · salt paths'))
  approachAndWalk(rain)
  assert.ok(tracks().count>1)
  for(let j=0;j<tracks().count;j++)assert.ok(tracks().geometry.attributes.tracks.getY(j)<0)
  rain.stop()
  assert.equal(tracks().count,0)
  rain.dispose()
  duty.sky=0
  const dry=new Stroll(duty)
  approachAndWalk(dry)
  assert.ok(!tracks())
  dry.dispose()
  assert.equal(scene.children.length,0)
  console.log(p.count,'corners on salted walks,',prints,'boot marks and',wet,'wet steps inside, both feet and dry reset')
}finally{await server.close()}
