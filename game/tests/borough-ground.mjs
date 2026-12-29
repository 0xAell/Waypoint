import assert from 'node:assert/strict'
import * as T from 'three'
import {createServer} from 'vite'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
  const {services,alignment,elevation}=await load('manhattan/line')
  const {Colliders}=await load('world/colliders')
  const {lots}=await load('borough/addresses')
  const {addBuildings,streetLevel}=await load('borough/streets')
  const {Journal}=await load('borough/journal')
  const {platforms}=await load('borough/shelter')
  const {Sidewalk}=await load('borough/sidewalk')
  const {Customers}=await load('borough/customers')
  const {Display}=await load('borough/display')
  const route=alignment(services[2]),col=new Colliders(),stops=platforms(route)
  addBuildings(col)
  const street=new Sidewalk(col,stops)
  const customers=new Customers(col,stops,street)
  const bus={x:-60,z:66,yaw:0,hx:1.25,hz:5.8}
  const scene=new T.Scene(),display=new Display(scene,street,customers,bus)
  const log=new Journal(),surface=display.ground
  assert.ok(surface,'No pavement contact pass for shoppers or displays')
  const {mesh}=surface
  assert.ok(mesh.isInstancedMesh)
  assert.equal(mesh.material.depthWrite,false)
  assert.equal(mesh.geometry.index.count,6)
  const m=new T.Matrix4()
  const types=new Set()
  const near=(p,r)=>{
    let n=0
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m)
      const a=m.elements
      if(Math.hypot(a[12]-p.x,a[14]-p.z)<r)n++
    }
    return n
  }
  const sync=(p,small=false)=>surface.sync(p,log,small,display.company,.17)
  let peak=0,visits=0
  for(const p of street.all){
    sync(p)
    peak=Math.max(peak,mesh.count)
    assert.ok(near(p,.048),p.model+' floats above the paving at '+p.entry.id)
    if(!types.has(p.model)){
      const n=mesh.count
      log.break(p.entry.id,p.bit)
      sync(p)
      assert.ok(mesh.count<n,'Broken '+p.model+' retained its shadow')
      assert.equal(near(p,.048),0)
      log.mend(p.entry.id,p.bit)
      types.add(p.model)
    }
    visits++
  }
  const company=display.company
  const visitor=customers.all[0]
  company.sync(visitor,false)
  sync(visitor)
  assert.ok(near(visitor,.359)>=3,'No grounding under both boots')
  bus.x=visitor.x;bus.z=visitor.z
  display.update(.016,visitor,false,.924)
  assert.equal(near(visitor,.359),0,'Absent shopper left shoe prints behind')
  assert.equal(mesh.material.uniforms.dusk.value,.924)
  bus.x=-99
  display.update(.016,visitor,false,.642)
  assert.ok(near(visitor,.359)>=3)
  const ends=[new T.Vector3(-1,-1,0),new T.Vector3(-1,1,0),new T.Vector3(1,-1,0),new T.Vector3(1,1,0)]
  let rays=0,entries=0
  for(const {entry:e} of lots){
    if(e.x<=0||e.landmark)continue
    sync(e)
    assert.ok(mesh.count<mesh.instanceMatrix.count)
    peak=Math.max(peak,mesh.count)
    entries++
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m)
      const a=m.elements
      if(Math.hypot(a[12]-e.x,a[14]-e.z)>5.84)continue
      for(const p of ends){
        const q=p.clone().applyMatrix4(m)
        assert.ok(Math.abs(q.y-elevation(q.z)-.174)<.003,'Lost contact with the surface · '+e.id)
        assert.ok(Math.abs(streetLevel(q.x,q.z)+.004-q.y)<.042,'Projected across the curb · '+e.id)
        rays++
      }
    }
  }
  assert.ok(entries>1200&&rays>9000&&types.size===13)
  const removed=[]
  for(const item of [mesh,mesh.geometry,mesh.material])item.addEventListener('dispose',()=>removed.push(item))
  display.clear()
  assert.ok(!mesh.visible)
  display.dispose()
  assert.equal(scene.children.length,0)
  assert.equal(removed.length,3)
  console.log(visits,'display contacts,',entries,'frontages,',rays,'corner heights, peak',peak,'instances')
}finally{await server.close()}
