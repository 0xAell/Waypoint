import assert from 'node:assert/strict'
import {posted,stops} from './stop-counts.mjs'
import {createServer} from 'vite'
import {Scene} from 'three'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const mod=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
 const {services,alignment,elevation}=await mod('manhattan/line')
 const {choices,patterned,serviceName}=await mod('manhattan/patterns')
 const {shelter,casePlate}=await mod('borough/shelter')
 const {Stroll}=await mod('borough/stroll')
 const {Colliders}=await mod('world/colliders')
 const {BusPhysics}=await mod('bus/physics')
 const clock=t=>new Date(t*1000).toISOString().slice(11,19)
 let readings=0
 for(const base of services)for(const mode of choices){
   const line=patterned(base,mode)
   assert.equal(line.calls.length,posted[line.code][mode])
   const col=new Colliders(),route=alignment(line)
   const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
   const timetable=[...line.calls,line.calls[0]].map((stop,i)=>({stop,due:37*i}))
   const messages=[]
   const d={bus,line,timetable,start:86143,route,sky:0,district:{scene:new Scene(),col},coach:{people:[]},model:{doors:1},notice:t=>messages.push(t)}
   const w=new Stroll(d)
   for(const [i,s] of route.stops.entries()){
     const p=route.at(s),q=route.offset(s+shelter.mast,p.hw+shelter.offset)
     const a=Math.atan2(-p.tx,-p.tz),sin=Math.sin(a),cos=Math.cos(a)
     for(const [x,z,yaw] of [[0,0,a],[0,0,a+Math.PI],[shelter.back,casePlate.z,a+Math.PI/2]]){
       const mx=q.x+cos*x+sin*z,mz=q.z-sin*x+cos*z
       bus.x=bus.z=0;bus.yaw=yaw+Math.PI/2
       const point=bus.toWorld(2.21,0,-4.38)
       bus.x=mx+3.862*Math.sin(yaw)-point.x
       bus.z=mz+3.862*Math.cos(yaw)-point.z
       assert.ok(w.start(),[q,s,yaw])
       assert.ok(w.canBoard)
       assert.equal(w.interact(),'board','A timetable overrode immediate boarding')
       const step=keys=>w.step(1/60,keys,true)
       for(let k=0;k<82;k++)step({forward:1})
       assert.equal(w.prompt,'Read '+line.code+' timetable',[line.code,i,yaw,w.x,w.z,mx,mz,w.prompt])
       assert.equal(w.target,'')
       assert.equal(w.strike(),false)
       assert.equal(w.interact(),'use')
       const text=messages.at(-1)
       assert.ok(text.includes(line.code)&&text.includes(line.calls[i].name))
       if(mode!=='local')assert.ok(text.includes(serviceName[mode]),text+' has no '+mode+' designation')
       assert.ok(text.includes(timetable[i+1].stop.name),'The next stop was not identified')
       for(const k of [i,i+1])assert.ok(text.includes(clock(d.start+timetable[k].due)),text)
       d.start+=31
       assert.equal(w.interact(),'use')
       assert.ok(messages.at(-1).includes(clock(d.start+timetable[i].due)),'Read a stale timetable')
       step({turn:Math.PI})
       assert.ok(!w.prompt.includes('timetable'),'Reading a poster behind the driver')
       w.stop()
       readings++
     }
   }
   w.dispose()
 }
 assert.equal(readings,3*stops)
 console.log(readings,'on-foot readings from both mast faces and behind the shelter, including a midnight return')
}finally{await server.close()}
