import assert from 'node:assert/strict'
import * as T from 'three'
import {createServer} from 'vite'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
 const {lots,at}=await load('borough/addresses')
 const {Builder}=await load('core/builder')
 const {Room}=await load('borough/rooms')
 const {host,staff}=await load('borough/host')
 const {finishRoom,furnishing}=await load('borough/interior')
 const uniforms=new Set(),badges=new Set(),hats=new Set(),clerks=new Set()
 let rooms=0,characters=0
 for(const {entry:e} of lots)if(e.landmark){
   const r=new Room(e),{desk,shelf}=r
   rooms++
   const b=new Builder('indexed')
   furnishing(e,desk,b,new Builder('indexed'),new Builder('indexed'))
   const mesh=b.mesh()
   badges.add(mesh.geometry.index.count)
   for(const x of [-.174,0,.174])for(const y of [.71,.787,.86]){
     const hit=new T.Raycaster(new T.Vector3(x,y,-desk.d+2),new T.Vector3(0,0,-1),0,2.1).intersectObject(mesh,false)[0]
     assert.ok(hit&&hit.point.z<-desk.d+desk.hz+.054,e.name+' · the counter hides its name badge')
   }
   mesh.geometry.dispose()
   const panel=new Builder('indexed'),lights=new Builder('indexed')
   finishRoom(e,panel,lights)
   const wall=[panel.mesh(),lights.mesh()]
   for(const q of r.fixtures.filter(v=>v.part==='case'||v.part==='display')){
     for(let j=-3;j<=3;j++)for(const y of [.189,.718,1.397,1.734]){
       if(y>q.h)continue
       const direction=new T.Vector3(Math.sign(q.u),0,0)
       const p=new T.Vector3(0,y,-q.d+j*q.hz/3)
       const hit=new T.Raycaster(p,direction,0,11).intersectObjects(wall,false)[0]
       assert.ok(hit&&hit.distance>Math.abs(q.u)+q.hx+.009,e.name+' · a pier projects through the '+q.label)
     }
   }
   wall.forEach(m=>m.geometry.dispose())
   if(e.kind==='hotel'){
     const casework=new Builder('indexed')
     furnishing(e,shelf,casework,new Builder('indexed'),new Builder('indexed'))
     const geo=casework.geometry()
     const {color:c,position:p}=geo.attributes
     const tone=new T.Color(e.id===1308?'#294d84':'#7b2042')
     let matches=0
     for(let j=0;j<c.count;j++){
       if(Math.abs(c.getX(j)-tone.r)+Math.abs(c.getY(j)-tone.g)+Math.abs(c.getZ(j)-tone.b)>.0001)continue
       assert.ok(Math.abs(shelf.d+p.getZ(j))<.413&&p.getY(j)>.159+(shelf.h-.143)/3&&p.getY(j)<1.356,'The errand item must be visible on the middle shelf')
       matches++
     }
     assert.ok(matches>17,e.name+' · the '+r.host.object+' is missing from the luggage')
     geo.dispose()
   }
 }
 assert.equal(badges.size,rooms,'The two hotel lobbies share the same counter')
 for(const {entry:e} of lots)if(e.landmark){
   const r=new Room(e),{look}=staff(r)
   uniforms.add(look.coat)
   hats.add(look.hat)
   clerks.add(r.host.name)
   assert.deepEqual(staff(new Room(e)).look,look)
   for(const offset of [-.37,.37]){
     const figure=host(r),mesh=figure.anchor.getObjectByProperty('isSkinnedMesh',true)
     assert.ok(mesh)
     assert.ok(mesh.skeleton.bones.includes(figure.actor.pupils),e.name+' · no eyes behind the counter')
     for(const [talk,startled,reduced] of [[0,0,false],[1,0,false],[0,2.47,false],[1,0,true]]){
       r.startled=startled
       r.speaking=talk
       figure.update(12.73,at(e,r.desk.u+offset,r.desk.d-1.1),reduced)
       figure.anchor.updateMatrixWorld(true)
       mesh.skeleton.update()
       assert.ok(mesh.skeleton.boneMatrices.every(Number.isFinite))
     }
     mesh.geometry.dispose()
     figure.dispose()
     characters++
   }
 }
 assert.equal(rooms,8)
 assert.equal(clerks.size,rooms)
 assert.equal(uniforms.size,rooms,'Repeated uniform')
 assert.ok(hats.size>=4,'The landmark hosts have the same silhouettes')
 console.log(rooms,'desks,',uniforms.size,'uniforms,',characters,'fully rigged staff in four poses')
}finally{await server.close()}
