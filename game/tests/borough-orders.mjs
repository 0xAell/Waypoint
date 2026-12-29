import assert from 'node:assert/strict'
import {createServer} from 'vite'
import * as T from 'three'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const mod=path=>server.ssrLoadModule('/src/'+path+'.ts')
try{
 const {lots}=await mod('borough/addresses')
 const {Room}=await mod('borough/rooms')
 const {orderSlip,offer}=await mod('borough/tray')
 const {furnishing}=await mod('borough/interior')
 const {Builder}=await mod('core/builder')
 const items=new Set()
 let tests=0,readings=0,peak=0,rounds=0
 for(const {entry:e} of lots){
   const r=new Room(e),p=r.shelf,side=Math.sign(p.u)
   if(!process.argv.includes('--all')&&!e.landmark&&items.has(r.host.object))continue
   items.add(r.host.object)
   const {geometry:g,face,center}=offer(r)
   const {w,h,x,y,z}=orderSlip(p)
   const {position}=g.attributes
   const edge=p.u-side*p.hx
   for(let i=0;i<position.count;i++){
     const depth=(edge-position.getX(i))*side,span=position.getZ(i)+p.d
     assert.ok(depth<.258&&depth>-.292&&Math.abs(span)<p.hz,e.name+' · tray crossed its fixture at '+[depth,span])
     assert.ok(position.getY(i)<1.49&&position.getY(i)>.73)
   }
   peak=Math.max(peak,g.index.count/3)
   const tray=new T.Mesh(g)
   const b=new Builder('indexed'),glass=new Builder('indexed')
   furnishing(e,p,b,new Builder('indexed'),glass)
   const shell=b.mesh()
   const meshes=[shell,tray]
   if(!glass.empty)meshes.push(glass.mesh())
   const from=new T.Vector3(edge-side*1.11,1.636,-p.d)
   const direction=new T.Vector3()
   const prove=(goal,slack)=>{
     const range=from.distanceTo(goal)
     direction.subVectors(goal,from).normalize()
     const hit=new T.Raycaster(from,direction,0,range+.079).intersectObjects(meshes,false)[0]
     assert.ok(hit&&hit.object===tray&&Math.abs(hit.distance-range)<slack,
       e.id+' · '+r.host.label+' obscured by '+(hit?.object===shell?'stock':'fitting')+' at '+[...goal.toArray(),hit?.distance-range])
     readings++
   }
   for(const u of [-.44,0,.44])for(const v of [-.42,.42]){
     prove(new T.Vector3(x,y+v*h,z+side*u*w),.003)
   }
   if(face){
     const a=face.print
     prove(new T.Vector3(a.x,a.y,a.z).applyMatrix4(face.matrix),.024)
     rounds++
   }
   assert.ok(center.y>1.12&&center.y<1.39&&Math.abs(center.z+p.d)<.26)
   tests++
   for(const m of meshes)m.geometry.dispose()
 }
 assert.equal(items.size,59)
 assert.ok(tests>=59&&rounds>=38)
 assert.ok(peak<8520)
 console.log(tests,'shelf orders,',items.size,'items,',readings,'rays,',rounds,'readable faces,',peak,'peak triangles')
}finally{await server.close()}
