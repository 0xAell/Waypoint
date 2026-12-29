import assert from 'node:assert/strict'
import * as T from 'three'
import {createServer} from 'vite'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
 const load=path=>server.ssrLoadModule('/src/'+path+'.ts')
 const {lots,at}=await load('borough/addresses')
 const {daylight}=await load('borough/occlusion')
 const {CoachShade}=await load('borough/coachShade')
 const {Forecast}=await load('manhattan/daylight')
 const {coachwork}=await load('bus/coachwork')
 const {Builder}=await load('core/builder')
 const {BUS}=await load('bus/physics')
 const kit={paint:new Builder('indexed'),metal:new Builder('indexed'),dark:new Builder('indexed')}
 coachwork(kit)
 const material=new T.MeshBasicMaterial({side:T.DoubleSide})
 const root=new T.Group(),body=new T.Group(),shell=kit.paint.mesh(material)
 root.add(body)
 body.add(shell)
 const model={body,stepwells:{front:1,rear:1}}
 const ray=new T.Raycaster(),forecast=new Forecast()
 let above=0,below=0,clear=0,misses=0,leaks=0,through=0,passes=0,rays=0
 for(const [id,sky,hour,range] of [[43,3,8.64,6.94],[56,3,8.1,7.66],[67,3,9.31,6.21],[31,0,15.69,3.6]]){
   forecast.start(sky,hour*3600,17)
   const e=lots[id].entry,sun=daylight(e,forecast.solar)
   const shade=new CoachShade(e)
   const bus={x:-400,y:e.y-.197,z:10,yaw:0,hx:BUS.width*.5,hz:BUS.length*.5,pitch:0,roll:0}
   assert.equal(shade.update(sun,bus,model),false,'A distant bus casts a shadow')
   for(const [u,angle] of [[0,Math.PI*.5],[3.3,Math.PI*.5],[-5.8,-1.27],[4.67,1.89],[.46,-1.55]]){
     const p=at(e,u,-range)
     bus.x=p.x
     bus.z=p.z
     bus.yaw=e.yaw+angle
     bus.pitch=u*.0026
     bus.roll=u*.002
     root.position.set(p.x,bus.y,p.z)
     root.rotation.set(bus.pitch,bus.yaw,bus.roll,'YXZ')
     body.position.set(.007,-.052,0)
     body.rotation.set(.005,0,.016)
     root.updateMatrixWorld()
     const visible=shade.update(sun,bus,model)
     const stable=shade.line.slice()
     assert.equal(shade.update(sun,bus,model),visible)
     assert.deepEqual(shade.line,stable)
     const count=shade.line.length/3
     for(let k=0;k<count;k++){
       const edge=at(e,e.width*(k/(count-1)-.5),0)
       const high=shade.line[k*3],mid=shade.line[k*3+1],half=shade.line[k*3+2]
       const hit=height=>{
         ray.ray.origin.set(edge.x,e.y+height,edge.z)
         ray.ray.direction.copy(forecast.solar)
         rays++
         return ray.intersectObject(shell).length>0
       }
       if(!visible||high<0){
         if(hit(.39))leaks++
         clear++
         continue
       }
       if(hit(high+.072))leaks++
       above++
       if(!hit(high-.161))misses++
       below++
       if(half>.075&&mid>.12){
         if(!hit(mid))passes++
         through++
       }
     }
   }
   const rear=at(e,0,19)
   bus.x=rear.x;bus.z=rear.z
   assert.equal(shade.update(sun,bus,model),false,'Moving behind the wall did not remove the projection')
   const wall=at(e,0,1.8)
   bus.x=wall.x;bus.z=wall.z;bus.yaw=e.yaw+Math.PI*.5
   assert.equal(shade.update(sun,bus,model),false,'A bus behind the window plane casts a shadow')
 }
 console.log({rays,above,below,clear,leaks,misses,through,passes})
 assert.ok(above>700&&clear>85&&through>51)
 assert.equal(leaks,0,'The roof sits above its shadow')
 assert.ok(misses<below*.029,'Shadow extends past the end of the shell')
 assert.ok(passes>through*.93,'Light passed through sheet metal')
 shell.geometry.dispose()
 material.dispose()
}finally{await server.close()}
