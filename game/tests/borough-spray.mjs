import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Group} from 'three'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/borough/'+name+'.ts')
try{
 const {lots}=await load('addresses')
 const {Room}=await load('rooms')
 const {fixtureContact}=await load('aim')
 const {Damage}=await load('damage')
 const {Fragments}=await load('fragments')
 const seen=new Set(),spray=new Fragments(new Group())
 let result,checked=0,bounces=0
 const damage=new Damage({break(){}},{burst:s=>result=s})
 const material={
   'pastry case':'glass','wheel stand':'metal','lamp table':'wood','mail rack':'paper',
   'sewing table':'fabric','fruit crates':'fruit','bench':'fabric','stool':'wood','pot':'pot',
 }
 const close=(a,b)=>Math.abs(a-b)<.0001
 for(const {entry:e} of lots){
   const r=new Room(e)
   for(const p of r.fixtures)for(const turn of [0,.5,1,1.5]){
     const angle=p.yaw+Math.PI*turn,nx=Math.sin(angle),nz=Math.cos(angle)
     const side=turn%1!==0
     const width=side?p.hz:p.hx,depth=side?p.hx:p.hz
     const x=p.x+nx*depth+nz*width*.742,z=p.z+nz*depth-nx*width*.742
     const eye={x:x+nx*.85,z:z+nz*.85}
     const contact=fixtureContact(p,e.y,{eye,s:nx,c:nz,level:e.y,slope:(p.h*.67-1.636)/.85})
     result=undefined
     const hit=damage.strike({room:r,piece:p,aim:{contact},broken:false},false)
     assert.ok(hit&&result,'No debris at '+e.id)
     const s=result
     assert.ok(close(s.x,x)&&close(s.z,z)&&close(s.y,e.y+p.h*.67),'Wrong impact at '+e.id)
     assert.ok(close(s.nx,nx)&&close(s.nz,nz),e.name+' sends debris across the wrong face '+p.label+' '+turn)
     assert.ok(s.bounds&&close(s.bounds.left,-width*1.742)&&close(s.bounds.right,width*.258),'Wrong face span at '+e.id)
     assert.ok(s.bounds.high<=e.y+p.h+.01&&s.bounds.low>=e.y,'Invalid vertical extent')
     if(material[p.label])assert.equal(s.substance,material[p.label],p.label)
     assert.equal(hit.glass,s.substance==='glass','Wrong cue')
     checked++
     if(seen.has(s.substance))continue
     seen.add(s.substance)
     spray.clear();spray.burst(s)
     assert.ok(spray.chunks.length>=12)
     for(const chip of spray.chunks){
       const u=(chip.x-p.x)*nz-(chip.z-p.z)*nx
       assert.ok(Math.abs(u)<=width+.001&&chip.y>=e.y&&chip.y<=e.y+p.h+.01)
       assert.ok(close((chip.x-p.x)*nx+(chip.z-p.z)*nz,depth),'Chip outside face')
     }
     for(let j=0;j<122;j++){
       spray.update(1/60)
       for(const chip of spray.chunks){
         assert.ok([chip.x,chip.y,chip.z,chip.vy,chip.angle].every(Number.isFinite)&&chip.y>=e.y)
         if(chip.y<e.y+.07)bounces++
       }
     }
     assert.equal(spray.chunks.length,0)
   }
 }
 assert.equal(checked,9464*4)
 assert.ok(seen.size>=7&&bounces>400)
 spray.dispose()
 console.log(checked,'oriented fitting surfaces,',seen.size,'substances,',bounces,'shallow rebounds')
}finally{await server.close()}
