import assert from 'node:assert/strict'
import {Scene,Group} from 'three'
import {createServer} from 'vite'
import {approach} from './borough-grid.mjs'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
  const {at,lots}=await load('borough/addresses')
  const {platforms}=await load('borough/shelter')
  const {addBuildings}=await load('borough/streets')
  const {Colliders,discContact,contact}=await load('world/colliders')
  const {Sidewalk}=await load('borough/sidewalk')
  const {services,alignment,elevation}=await load('manhattan/line')
  const {Stroll}=await load('borough/stroll')
  const {BusPhysics}=await load('bus/physics')
  const {Room}=await load('borough/rooms')
  const {door}=await load('borough/journal')
  const {Customers,talk}=await load('borough/customers')
  const route=alignment(services[2]),col=new Colliders(),stops=platforms(route)
  addBuildings(col)
  const pavement=new Sidewalk(col,stops)
  const customers=new Customers(col,stops,pavement)
  const all=customers.all
  assert.ok(all.length>230,'No neighbours under the awnings')
  const names=new Set(),phrases=new Set(),tasks=new Set(),byKind=new Map(),byId=new Set()
  for(const p of all){
    const e=p.entry,r=new Room(e)
    assert.ok(e.x>0&&!e.landmark)
    assert.ok(!byId.has(e.id),'Duplicate resident at '+e.name)
    byId.add(e.id)
    assert.ok(!col.overlaps(p,.014)&&!stops.overlaps(p,.114))
    assert.ok(Math.abs(p.u)>1.846&&Math.abs(p.u)+p.hx<e.width*.5-.144)
    assert.ok(-p.d-p.hz>.071&&-p.d+p.hz<.83)
    assert.notEqual(p.name,r.host.name)
    for(const q of pavement.near(p.x,p.z,1.61))assert.ok(!contact(p,q),'Standing inside '+q.label)
    assert.ok(Math.abs(p.y-e.y)<.19)
    names.add(p.name);tasks.add(p.task);byKind.set(e.kind,p)
    const hello=talk(p,r,0,0)
    const next=talk(p,r,0,0)
    assert.ok(hello.length>18&&hello.length<87&&next.length<87)
    assert.notEqual(next,hello)
    phrases.add(hello);phrases.add(next)
    assert.ok(hello.includes(r.host.name)||next.includes(r.host.name),'No actual introduction to '+r.host.name+' at '+e.name)
    const fault=talk(p,r,door,0)
    assert.match(fault,/broken|crack|split|glass|damage|opening|step|shattered|chip|frame|repair/i)
    r.favor='done'
    const thanks=talk(p,r,0,1)
    assert.ok(thanks.includes(r.host.name)&&thanks!==hello&&thanks!==next)
  }
  assert.equal(byKind.size,12)
  assert.ok(names.size>42&&tasks.size>9&&phrases.size>125)
  console.log(all.length,'shoppers,',names.size,'first names,',phrases.size,'greetings,',tasks.size,'activities')
  const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
  const messages=[]
  const d={bus,sky:0,coach:{people:[]},model:{doors:1},route,district:{scene:new Scene(),col},notice:m=>messages.push(m)}
  const w=new Stroll(d)
  assert.equal(w.shoppers?.length,all.length,'Pocket guide missing stationary customers')
  assert.ok(w.shoppers.every((b,i)=>b.x===all[i].x&&b.z===all[i].z),'Guide clearance at the wrong entrance')
  let checked=0
  const test=process.argv.includes('--all')?all:[...byKind.values()]
  for(const p of test){
    const e=p.entry
    for(const [offset,depth] of [[0,1.733],[0,1.461],[.81,1.33],[-.81,1.33]]){
      const landing=at(e,p.u+offset,-depth)
      bus.x=bus.z=0;bus.yaw=e.yaw+Math.PI/2
      const q=bus.toWorld(2.21,0,-4.38)
      bus.x=landing.x-q.x;bus.z=landing.z-q.z
      if(!w.start())continue
      if(Math.hypot(w.x-p.x,w.z-p.z)<1.744)break
      w.stop()
    }
    assert.ok(w.active,'No legal approach to '+p.name+' at '+e.id)
    w.step(1/60,{turn:w.yaw-Math.atan2(w.x-p.x,w.z-p.z)})
    assert.equal(w.prompt,'Talk to '+p.name,e.id+' · visible customer')
    assert.equal(w.target,'')
    assert.equal(w.strike(),false,'Striking through a customer')
    assert.equal(w.interact(),'use')
    const line=messages.at(-1)
    assert.ok(line.startsWith(p.name+' · '))
    assert.equal(w.interact(),'use')
    assert.notEqual(messages.at(-1),line)
    for(let i=0;i<45;i++)w.step(1/60,{forward:1})
    assert.ok(!discContact(w.x,w.z,.264,p),'Walked into '+p.name)
    assert.equal(w.prompt,'Talk to '+p.name)
    for(const tilt of [-.23,-.499,.764]){
      w.step(1/60,{look:tilt})
      assert.equal(w.strike(),false,'An angle evaded the strike guard at '+e.name)
    }
    w.home()
    for(let i=0;i<180&&w.returning;i++)w.step(1/60)
    assert.ok(!w.returning&&w.canBoard&&w.interact()==='board')
    checked++;w.stop()
    const danger={x:p.x+e.nx*.583,z:p.z+e.nz*.583,hx:1.261,hz:5.881,yaw:e.yaw+Math.PI/2}
    assert.ok(!customers.present(p,danger),'Kept a person in a moving vehicle footprint')
  }
  assert.equal(checked,test.length,'Every resident must be reachable from a safe landing')
  console.log(checked,'protected conversations and return walks')
  {
    const e=lots[926].entry
    approach(w,bus,e)
    const passers=Array.from({length:61},(_,i)=>at(e,1.88+i,-.419))
    w.neighbours=()=>passers
    assert.ok(w.target)
    passers.push(at(e,0,-.393))
    assert.equal(w.target,'')
    assert.equal(w.strike(),false,'Strike crossed a passing pedestrian')
    for(let i=0;i<34;i++)w.step(1/60,{forward:1})
    assert.ok(!w.inside)
    const near=passers.pop()
    d.coach.people.push({rider:{state:'waiting',fig:{root:{position:near}}}})
    assert.equal(w.strike(),false,'Strike crossed an embarking passenger')
    d.coach.people.length=0
    const began=performance.now()
    for(let k=0;k<3000;k++)w.step(1/60)
    console.log('61 nearby passers,',((performance.now()-began)/3).toFixed(1),'µs per fixed step')
  }
  w.dispose()
  const {Company}=await load('borough/company')
  const root=new Group()
  const company=new Company(root,customers,bus)
  bus.x=bus.z=1e4
  const peak=[0,0,0]
  let disposed=0,released=0,born=0
  const known=new Set()
  for(const p of test){
    for(const [range,small] of [[18,false],[9,false],[2,false],[1,true]]){
      const eye=at(p.entry,p.u,-range)
      company.sync(eye,small)
      company.update(1.71,.016,eye,false)
      const target=root.getObjectByName('Shopper · '+p.entry.id)
      assert.ok(target?.visible,p.name+' missing from '+p.entry.name)
      let n=0
      root.updateMatrixWorld(true)
      root.traverse(o=>{
        if(!o.isSkinnedMesh)return
        n++
        if(!known.has(o.uuid)){
          known.add(o.uuid);born++
          o.geometry.addEventListener('dispose',()=>disposed++)
          o.material.addEventListener('dispose',()=>released++)
        }
        const count=o.geometry.index.count/3
        if(o.parent===target){
          const level=range>12?0:small||range>6?1:2
          assert.ok(count>122&&count<[2300,19600,42000][level],level+' · '+count+' triangles')
          peak[level]=Math.max(peak[level],count)
          o.skeleton.update()
          assert.ok(o.skeleton.boneMatrices.every(Number.isFinite))
        }
      })
      assert.ok(n<=(small?3:5),'Unbounded crowd')
      company.alarm(p.entry.id)
      company.update(2,.016,eye,true)
      assert.ok(p.startled>0)
      bus.x=p.x;bus.z=p.z
      company.update(2.16,.016,eye,false)
      assert.equal(target.visible,false,'Vehicle and person visible in one footprint')
      bus.x=bus.z=1e4
    }
  }
  company.clear()
  assert.equal(root.children.length,0)
  assert.equal(born,disposed)
  assert.equal(born,released,'Every shopper must release their own lighting uniforms')
  console.log(disposed,'figures released, peak triangles per distance',peak)
}finally{await server.close()}
