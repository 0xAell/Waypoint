import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Scene} from 'three'
import {approach} from './borough-grid.mjs'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
  const {lots}=await load('borough/addresses')
  const {Room}=await load('borough/rooms')
  const {Builder}=await load('core/builder')
  const {exhibit,carve,showcase}=await load('borough/specimens')
  const {furnishing}=await load('borough/interior')
  const seen=new Set(),forms=new Set(),desks=new Set()
  let pieces=0,peak=0
  for(const {entry:e} of lots)if(e.kind==='gallery'){
    const local=new Set()
    if(e.landmark){
      const desk=new Room(e).desk
      const b=new Builder('indexed')
      furnishing(e,desk,b,new Builder(),new Builder())
      const geometry=b.geometry()
      desks.add(geometry.index.count)
      geometry.dispose()
    }
    for(const p of new Room(e).fixtures){
      if(!['case','display','stand','cart','bureau'].includes(p.part))continue
      for(let i=0;i<showcase(p);i++){
        const {name,detail,model}=exhibit(e,p,i)
        assert.ok(name.length<26&&detail.length>17&&detail.length<73)
        assert.ok(!local.has(model),e.name+' repeats a '+model)
        local.add(model)
        pieces++
        seen.add(model)
        const b=new Builder('indexed')
        carve(b,model)
        const geo=b.geometry()
        const count=geo.index.count/3
        peak=Math.max(peak,count)
        assert.ok(count<5400,model+' exceeds 5,400 triangles')
        geo.computeBoundingBox()
        const {min,max}=geo.boundingBox
        assert.ok(min.y>=-.031&&max.y<1.142&&max.y>.435,model+' height '+JSON.stringify({min,max}))
        assert.ok(Math.max(max.x,-min.x,max.z,-min.z)<.456,model+' off the plinth')
        forms.add([count,max.y.toFixed(2),max.x.toFixed(2)].join('/'))
        geo.dispose()
      }
    }
    if(e.id===421)assert.ok(local.has('hand'),'The Met exhibition promises a hand in stone')
  }
  assert.equal(desks.size,6,'Visitor desks repeat between the museum halls')
  assert.ok(seen.size>=14&&forms.size>=14)
  const {services,alignment,elevation}=await load('manhattan/line')
  const {Stroll}=await load('borough/stroll')
  const {BusPhysics}=await load('bus/physics')
  const {Colliders}=await load('world/colliders')
  const {addBuildings}=await load('borough/streets')
  const {at}=await load('borough/addresses')
  const route=alignment(services[2]),col=new Colliders()
  addBuildings(col)
  const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
  const said=[]
  const w=new Stroll({bus,sky:0,coach:{people:[]},model:{doors:1},route,district:{scene:new Scene(),col},notice:m=>said.push(m)})
  const {entry:e}=lots[421]
  const stand=new Room(e).fixtures.find(p=>p.part==='stand')
  approach(w,bus,e)
  const go=pt=>{
    for(let j=0;j<160&&Math.hypot(w.x-pt.x,w.z-pt.z)>.056;j++)
      w.step(1/60,{forward:1,turn:w.yaw-Math.atan2(w.x-pt.x,w.z-pt.z)})
  }
  go(at(e,0,stand.d))
  go(at(e,stand.u-Math.sign(stand.u)*1.192,stand.d))
  w.step(1/60,{turn:w.yaw-Math.atan2(w.x-stand.x,w.z-stand.z)})
  assert.equal(w.prompt,'Study stone hand')
  assert.equal(w.interact(),'use')
  assert.match(said.at(-1),/chisel/)
  assert.ok(w.strike())
  assert.match(w.prompt,/Put back/)
  assert.equal(w.interact(),'use')
  assert.equal(w.prompt,'Study stone hand')
  w.dispose()
  console.log(pieces,'exhibits,',seen.size,'different models, peak triangles',peak)
}finally{await server.close()}
