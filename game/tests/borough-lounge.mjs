import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Mesh,PerspectiveCamera,Raycaster,Scene,Vector3} from 'three'
import {approach} from './borough-grid.mjs'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
 const {Builder}=await load('core/builder')
 const {lots,at,local}=await load('borough/addresses')
 const {Room}=await load('borough/rooms')
 const {furnishing}=await load('borough/interior')
 const {Stroll}=await load('borough/stroll')
 const {seat}=await load('borough/rest')
 const {addBuildings}=await load('borough/streets')
 const {alignment,elevation,services}=await load('manhattan/line')
 const {Colliders,discContact}=await load('world/colliders')
 const {BusPhysics}=await load('bus/physics')
 const route=alignment(services[2]),col=new Colliders(),scene=new Scene()
 addBuildings(col)
 const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
 const d={bus,route,sky:0,district:{scene,col},coach:{people:[]},model:{doors:1},notice(){}}
 const w=new Stroll(d),cam=new PerspectiveCamera(73,1.67,.054,1902)
 const ray=new Raycaster(),sampled=new Set(),repaired=new Set(),uses=new Set()
 const spareMesh=new Mesh()
 let interiors=0,total=0,walked=0,spots=0
 const all=process.argv.includes('--all')
 for(const {id,entry:e} of lots){
   const room=new Room(e)
   const seats=room.fixtures.filter(p=>p.part==='seat'||p.part==='display'&&['apartment','hotel'].includes(e.kind)||
     p.part==='cart'&&['books','apartment'].includes(e.kind))
   if(seats.length)interiors++
   for(const p of room.fixtures){
     const side=Math.sign(p.u),yaw=e.yaw-side*Math.PI*.5
     const footU=p.u-side*(p.hx+.337),here=at(e,footU,p.d)
     const actual=seat(p,here,yaw),name=id+' '+e.name+' '+p.part+' · '+p.label
     if(!seats.includes(p)){
       assert.equal(actual,undefined,'Unexpected seat at '+name)
       continue
     }
     assert.ok(actual,'No interaction at '+name)
     assert.ok(['chair','stool','sofa','bench'].includes(p.label),name+' inaccurate label')
     assert.equal(seat(p,here,yaw+Math.PI),undefined)
     const b=new Builder('indexed')
     furnishing(e,p,b,new Builder(),new Builder())
     spareMesh.geometry.dispose()
     spareMesh.geometry=b.geometry()
     const {u,d:depth}=local(e,actual.eye)
     ray.set(new Vector3(u,1.43,-depth),new Vector3(0,-1,0))
     const cushion=ray.intersectObject(spareMesh)[0]?.point
     assert.ok(cushion&&Math.abs(cushion.y+.73-actual.height)<.012,name+' seated in air')
     if(p.label!=='stool'){
       const y=.78
       ray.set(new Vector3(u,y,-depth),new Vector3(side,0,0))
       assert.ok(ray.intersectObject(spareMesh).length,name+' no back support')
     }
     for(const f of [...room.walls,room.host,...room.fixtures])
       assert.ok(!discContact(actual.foot.x,actual.foot.z,.266,f),'Feet blocked at '+name)
     // Aim at each distinct pad, including the end cushions on three-seaters.
     const count=Math.max(1,Math.round(p.l/.719)),destinations=new Set()
     for(let j=0;j<count;j++){
       const from=at(e,footU,p.d+(j-(count-1)*.5)*(p.l-.189)/count)
       const rest=seat(p,from,yaw)
       assert.ok(rest,name+' cushion '+j)
       const loc=local(e,rest.eye)
       destinations.add(Math.round(loc.d*100))
       ray.set(new Vector3(loc.u,1.43,-loc.d),new Vector3(0,-1,0))
       const hit=ray.intersectObject(spareMesh)[0]?.point
       assert.ok(hit&&Math.abs(hit.y+.73-rest.height)<.012,name+' cushion gap')
       for(const f of [...room.walls,room.host,...room.fixtures])
         assert.ok(!discContact(rest.foot.x,rest.foot.z,.266,f),'Cannot stand at '+name)
       spots++
     }
     assert.equal(destinations.size,count,name+' one destination per cushion')
     total++
     uses.add(e.kind)
     const k=[e.kind,p.part,p.label,side].join('_')
     if(!all&&sampled.has(k)&&!e.landmark)continue
     sampled.add(k)
     approach(w,bus,e)
     const reduced=walked%3===0
     const step=(a={})=>w.step(1/45,a,reduced)
     const go=(u,v)=>{
       const t=at(e,u,v)
       for(let i=0;i<380;i++){
         if(Math.hypot(w.x-t.x,w.z-t.z)<.041)return
         step({turn:w.yaw-Math.atan2(w.x-t.x,w.z-t.z),forward:1,run:true})
       }
       assert.fail('Blocked approach at '+name+' '+[u,v])
     }
     assert.equal(w.interact(),'use')
     for(let i=0;i<75;i++)step()
     assert.equal(w.current,e)
     go(0,p.d)
     go(side*Math.max(0,Math.abs(p.u)-p.hx-.784),p.d)
     step({turn:w.yaw-Math.atan2(w.x-p.x,w.z-p.z),look:-.51})
     assert.equal(w.prompt,'Sit on '+p.label,'Wrong prompt at '+name+' '+w.prompt)
     if(!repaired.has(k)){
       repaired.add(k)
       assert.ok(w.strike(),name)
       assert.equal(w.prompt,'Put back '+p.label,name)
       assert.equal(w.interact(),'use')
       assert.equal(w.prompt,'Sit on '+p.label)
     }
     const chosen=seat(p,w.here,w.yaw)
     assert.ok(chosen)
     assert.equal(w.interact(),'use')
     assert.ok(w.seated&&!w.strike()&&!w.canBoard)
     for(let i=0;i<104;i++)step()
     w.camera(cam)
     assert.equal(w.prompt,'Stand up',name)
     assert.equal(w.target,'')
     assert.ok(Math.cos(w.yaw-actual.yaw)>.997,name+' facing the wall')
     assert.ok(Math.abs(cam.position.y-e.y-actual.height)<.029,name+' eye level')
     assert.ok(Math.hypot(cam.position.x-chosen.eye.x,cam.position.z-chosen.eye.z)<.037,name+' off centre')
     const {u:actualX,d:actualD}=local(e,cam.position)
     ray.set(new Vector3(actualX,1.43,-actualD),new Vector3(0,-1,0))
     const below=ray.intersectObject(spareMesh)[0]?.point
     assert.ok(below&&Math.abs(below.y+.73+e.y-cam.position.y)<.036,name+' landed between cushions')
     step({turn:-.3,look:.045})
     assert.ok(w.seated)
     if(walked%3===0)step({forward:1})
     if(walked%3===1)assert.equal(w.interact(),'use')
     if(walked%3!==2)assert.ok(!w.seated)
     w.home()
     assert.ok(!w.seated)
     for(let i=0;i<1450&&w.returning;i++)step()
     assert.ok(w.canBoard&&!w.inside,'Return failed from '+name)
     w.stop()
     walked++
   }
 }
 spareMesh.geometry.dispose();spareMesh.material.dispose()
 w.dispose()
 assert.equal(total,2554)
 assert.equal(spots,4301)
 assert.equal(uses.size,12)
 console.log(spots,'places on',total,'indoor seats in',interiors,'addresses,',walked,'walks,',repaired.size,'damaged and restored')
}finally{await server.close()}
