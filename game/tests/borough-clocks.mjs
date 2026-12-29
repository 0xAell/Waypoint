import assert from 'node:assert/strict'
import * as T from 'three'
import {createServer} from 'vite'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
 const load=path=>server.ssrLoadModule('/src/'+path+'.ts')
 const {lots}=await load('borough/addresses')
 const {Builder}=await load('core/builder')
 const {finishRoom}=await load('borough/interior')
 const {signboard}=await load('borough/finishes')
 let shops=0,readings=0
 for(const {entry:e} of lots){
   if(e.kind!=='workshop')continue
   const room=new Builder('indexed'),lights=new Builder('indexed')
   room.box(.1,.1,.1,0,[0,.05,-.1]) // Installation can follow another piece.
   const set=finishRoom(e,room,lights)
   assert.equal(typeof set,'function',e.name+' still has fixed wall-clock hands')
   room.box(.1,.1,.1,0,[0,.05,-.2])
   const mesh=room.mesh(),g=mesh.geometry,p=g.attributes.position
   const x0=signboard(e).w*.5,y0=1.855
   const x=x0+.217+.5*Math.min(1.91,e.width*.5-x0-.51)
   const initial=p.array.slice()
   for(const y of [1.21,2.041]){
     const r=Math.min(.387*Math.min(1.91,e.width*.5-x0-.51),.317)
     const ray=new T.Raycaster(new T.Vector3(-x,y+r-.073,-e.depth+1),new T.Vector3(0,0,-1))
     const hit=ray.intersectObject(mesh)[0]
     assert.ok(hit.distance<.703,'Spare tire needs a hook at '+e.id)
   }
   for(const tick of [0,1,13,90,13*3600+14,53880,86399,86400,90000,112476]){
     set(g,tick)
     const before=p.version
     set(g,tick+.999)
     assert.equal(p.version,before,'Fractional seconds re-uploaded the room')
     assert.equal(p.updateRanges.length,1)
     const [{start,count}]=p.updateRanges
     assert.equal(count,36,'Only twelve vertices should move')
     for(let j=0;j<3;j++){
       const i=start/3+j*4
       const u=.5*(p.getX(i)+p.getX(i+1))-x,v=.5*(p.getY(i)+p.getY(i+1))-y0
       const angle=tick*Math.PI*2/[43200,3600,60][j]
       assert.ok(Math.abs(Math.atan2(u,v)-angle)<1e-5||Math.cos(Math.atan2(u,v)-angle)>.9999999999,
         e.id+' incorrect clock reading '+tick+' / '+j)
       const reach=Math.hypot(u,v)
       assert.ok(reach>.08&&reach<.334)
       // Each hand is a front-facing plane, above the ivory face. Aim
       // from the entrance side near the tip, allowing hands to overlap.
       const ray=new T.Raycaster(new T.Vector3(x+u*.91,y0+v*.91,-e.depth+1.2),new T.Vector3(0,0,-1))
       const face=ray.intersectObject(mesh).find(hit=>hit.face.a>=i&&hit.face.a<i+4)
       assert.ok(face,e.id+' a clock hand cannot be seen')
       assert.ok(face.distance<.893)
       readings++
     }
     assert.equal(p.array.slice(0,start).every((v,j)=>v===initial[j]),true)
     assert.equal(p.array.slice(start+count).every((v,j)=>v===initial[start+count+j]),true)
   }
   g.dispose()
   shops++
 }
 assert.equal(shops,43)
 console.log(shops,'workshops,',readings,'clock hands checked on the room batch across midnight')
}finally{await server.close()}
