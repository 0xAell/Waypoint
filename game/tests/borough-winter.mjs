import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Scene,ShaderLib,Mesh,BoxGeometry} from 'three'
import {approach} from './borough-grid.mjs'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
  const {lots}=await load('borough/addresses')
  const {Stroll}=await load('borough/stroll')
  const {addBuildings,streetLevel}=await load('borough/streets')
  const {alignment,elevation,services}=await load('manhattan/line')
  const {Colliders}=await load('world/colliders')
  const {BusPhysics}=await load('bus/physics')
  const {matte}=await load('core/builder')
  const route=alignment(services[2]),col=new Colliders(),scene=new Scene()
  addBuildings(col)
  const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
  const duty={route,bus,sky:3,district:{col,scene,winter:true},coach:{people:[]},model:{doors:1},notice:()=>{}}
  const w=new Stroll(duty),notes=[]
  w.cue=(name,strength)=>{
    if(!['water','snow','wood','stone','cloth'].includes(name))return
    const depth=streetLevel(w.x,w.z)-elevation(w.z)
    if(!w.inside)assert.equal(name,depth<.106?'water':'snow','Winter footsteps ignored the curb')
    else assert.ok(!['water','snow'].includes(name))
    assert.ok(strength>0&&strength<=1)
    notes.push(name)
  }
  const e=lots[926].entry
  approach(w,bus,e,7.83)
  for(let j=0;j<327;j++)w.step(1/60,{forward:1})
  assert.ok(w.inside&&notes.includes('snow')&&notes.includes('water')&&notes.includes('wood'))
  assert.ok(w.display.winter,'Missing winter street material set')
  const lips=w.display.winter.edges
  assert.ok(lips,'The front edge still reads as a bare canopy')
  let inspections=0,peak=0
  const {Journal,canopy}=await load('borough/journal')
  const {elevationOf}=await load('borough/awning')
  const {Matrix4}=await import('three')
  const pose=new Matrix4(),damage=new Journal()
  for(const {entry:e} of lots){
    lips.sync(e,damage,false)
    const {caption,h,overhang}=elevationOf(e)
    let found=false
    peak=Math.max(peak,lips.mesh.count)
    for(let k=0;k<lips.mesh.count;k++){
      lips.mesh.getMatrixAt(k,pose)
      const a=pose.elements
      if(Math.hypot(a[12]-e.x-e.nx*overhang,a[14]-e.z-e.nz*overhang)>.06)continue
      assert.ok(a[13]>e.y+caption+h*.5-.022&&a[13]<e.y+caption+h*.5+.13)
      found=true
      inspections++
    }
    assert.ok(found,'Missing roof edge on '+e.id)
  }
  lips.sync(e,damage,false)
  const all=lips.mesh.count
  damage.break(e.id,canopy)
  lips.sync(e,damage,false)
  assert.equal(lips.mesh.count,all-1,'Snow stayed suspended after a canopy broke')
  assert.ok(peak<lips.mesh.instanceMatrix.count)
  assert.equal(inspections,1341)
  w.dispose()
  const {exposed,Winter}=await load('borough/winter')
  const f=new Scene()
  const crust=new Mesh(new BoxGeometry(),matte),clean=new Mesh(new BoxGeometry(),matte)
  const cornice=new Mesh(new BoxGeometry(),matte)
  f.add(exposed(crust),exposed(cornice),clean)
  const frost=new Winter(f)
  assert.equal(crust.material,cornice.material)
  assert.notEqual(crust.material,matte)
  assert.equal(clean.material,matte,'Accidental snow on unregistered interiors')
  const src=ShaderLib.lambert
  const test={vertexShader:src.vertexShader,fragmentShader:src.fragmentShader,uniforms:{}}
  crust.material.onBeforeCompile(test)
  assert.match(test.fragmentShader,/paintTile/,'Lost the base surface grain')
  assert.match(test.fragmentShader,/driftSnow/,'Missing snow cover')
  let disposed=0
  crust.material.addEventListener('dispose',()=>disposed++)
  frost.dispose()
  assert.equal(crust.material,matte)
  assert.equal(cornice.material,matte)
  assert.equal(disposed,1,'The shared material was released more than once')
  duty.district.winter=false
  duty.sky=0
  const dry=new Stroll(duty)
  assert.equal(dry.display.winter,undefined)
  dry.dispose()
  assert.equal(scene.children.length,0)
  console.log(notes.length,'steps through slush, snow and wood,',inspections,'roof edges and',peak,'peak nearby instances')
}finally{await server.close()}
