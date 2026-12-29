import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Scene} from 'three'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
  const {lots,at}=await load('borough/addresses')
  const {addBuildings}=await load('borough/streets')
  const {platforms}=await load('borough/shelter')
  const {Builder}=await load('core/builder')
  const {Colliders,contact}=await load('world/colliders')
  const {alignment,services,elevation}=await load('manhattan/line')
  const {BusPhysics}=await load('bus/physics')
  const {Journal,collapse}=await load('borough/journal')
  const {Stroll}=await load('borough/stroll')
  const route=alignment(services[2]),col=new Colliders(),stops=platforms(route)
  addBuildings(col)
  const {Sidewalk}=await load('borough/sidewalk')
  const t0=performance.now(),street=new Sidewalk(col,stops)
  const time=Math.round(performance.now()-t0)
  const all=street.all
  assert.ok(all.length>700,'No outdoor displays on the wall side of the sidewalk')
  const kinds=new Set(),types=new Map()
  const data=new Map()
  globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
  const book=new Journal()
  for(const p of all){
    const e=p.entry
    assert.ok(e.x>0&&!e.landmark)
    assert.ok(!col.overlaps(p,.012)&&!stops.overlaps(p,.025),'Stall in front of another street fixture · '+e.name)
    assert.ok(-p.d+p.hz<.91&&-p.d-p.hz>.053)
    assert.ok(Math.abs(p.u)-p.hx>1.341&&Math.abs(p.u)+p.hx<e.width*.5-.198)
    assert.ok(Math.abs(p.rise)<.201)
    assert.ok(p.bit>32768&&!(p.bit&collapse))
    assert.ok(street.at(e).includes(p))
    kinds.add(e.kind);types.set(p.model,p)
    book.break(e.id,p.bit)
    for(const q of street.near(p.x,p.z,1.9))if(p!==q)assert.ok(!contact(p,q),'Overlapping displays at '+p.entry.id)
  }
  assert.equal(kinds.size,12)
  assert.ok(types.size>=11)
  const after=new Journal()
  for(const p of all)assert.ok(after.damage(p.entry.id)&p.bit)
  data.clear()
  console.log(all.length,'outdoor fixtures,',types.size,'models, built in',time,'ms')
  const {stand}=await load('borough/stands')
  let peak=0,coarse=0
  const test=process.argv.includes('--all')?all:[...types.values()]
  for(const p of test)for(const detail of [false,true]){
    const b=new Builder('indexed')
    stand(b,p,detail)
    const g=b.geometry(),count=g.index.count/3
    g.computeBoundingBox()
    const {min,max}=g.boundingBox
    const name=p.entry.id+' · '+p.label+' · '+detail+' · '
    assert.ok(Math.max(-min.x,max.x)<p.hx+.116&&Math.max(-min.z,max.z)<p.hz+.131,name+'outside the walking footprint')
    assert.ok(min.y>-.036&&max.y<=p.h+.183&&max.y>p.h*.591,name+'height '+[min.y,max.y,p.h])
    assert.ok(count>27&&count<(detail?8700:718),name+count+' triangles')
    if(detail)peak=Math.max(count,peak)
    else coarse=Math.max(coarse,count)
    g.dispose()
  }
  console.log(test.length,'display pairs, peak triangles',peak,coarse)
  const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
  const messages=[]
  const d={bus,sky:0,coach:{people:[]},model:{doors:1},route,district:{scene:new Scene(),col},notice:m=>messages.push(m)}
  const w=new Stroll(d)
  assert.equal(w.platforms?.length,stops.all.length,'Guide is missing the physical shelter footprint')
  assert.equal(w.fixtures?.length,all.length,'No sidewalk clearance for the walking guide')
  const exercised=new Set()
  for(const p of all){
    if(exercised.has(p.model))continue
    const e=p.entry
    const land=at(e,p.u,-1.632)
    bus.x=bus.z=0;bus.yaw=e.yaw+Math.PI/2
    const q=bus.toWorld(2.21,0,-4.38)
    bus.x=land.x-q.x;bus.z=land.z-q.z
    if(!w.start())continue
    w.step(1/60,{look:-.361})
    if(w.target===p.label){
      assert.equal(w.interact(),'use')
      assert.ok(messages.at(-1).length>18)
      for(let k=0;k<50;k++)w.step(1/60,{forward:1})
      assert.ok(Math.hypot(w.x-p.x,w.z-p.z)>p.hz+.264,'Walked through '+p.label)
      assert.ok(w.strike(),p.label)
      assert.equal(w.fixtures.length,all.length-1,'Guide routed around a missing fixture')
      assert.ok((new Journal().damage(e.id)&p.bit)!==0)
      assert.ok(!(new Journal().damage(e.id)&collapse),'A small display shattered the entire shop')
      w.step(1/60,{right:.031})
      assert.match(w.prompt,/Put back/)
      assert.equal(w.interact(),'use')
      assert.ok(!(new Journal().damage(e.id)&p.bit))
      assert.equal(w.fixtures.length,all.length,'Guide missed the restored display')
      exercised.add(p.model)
    }
    w.stop()
  }
  assert.deepEqual([...types.keys()].filter(k=>!exercised.has(k)),[],'Missing physical response')
  const first=types.get('cycle'),e=first.entry
  bus.x=first.x+e.nx*(bus.hz+first.hz-.09)
  bus.z=first.z+e.nz*(bus.hz+first.hz-.09)
  bus.yaw=e.yaw;bus.v=3.71
  assert.ok(contact(bus,first))
  w.drive(1/60)
  assert.equal(new Journal().damage(e.id),first.bit,'Coach ignored an outdoor display in front of a solid door')
  w.dispose()
  assert.equal(lots.length,1341)
  console.log(exercised.size,'inspection, destruction and restoration cycles')
}finally{delete globalThis.localStorage;await server.close()}
