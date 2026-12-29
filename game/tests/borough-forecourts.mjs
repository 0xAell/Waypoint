import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {DoubleSide,MeshBasicMaterial,Raycaster,Vector3} from 'three'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
 const mod=name=>server.ssrLoadModule('/src/'+name+'.ts')
 const {at,lots,halls}=await mod('borough/addresses')
 const {Builder}=await mod('core/builder')
 const {elevation}=await mod('manhattan/line')
 const {streetLevel}=await mod('borough/streets')
 const {elevationOf}=await mod('borough/awning')
 assert.equal(elevationOf(lots[1308].entry).cut,'marquee','Hotel marquee should come off with the facade')
 const {forecourt,plantCourts}=await mod('borough/forecourts')
 const {openHall}=await mod('borough/aperture')
 const {Group}=await import('three')
 const material=new MeshBasicMaterial({side:DoubleSide})
 const spans={165:4.8,248:14.39,283:6.7,421:13,660:3.97,728:12,879:14.39,1308:6.36}
 const ray=new Raycaster(),labels=[],totals=[]
 let clear=0,treads=0,trees=0,shrubs=0
 const shoot=(g,here,to)=>{
   ray.set(new Vector3(...here),new Vector3(...to))
   return ray.intersectObject(g,true)[0]
 }
 for(const {id,entry:e} of lots.filter(l=>l.entry.landmark)){
   const hall=halls[id],atHome=elevation(hall.z)
   const b=new Builder('indexed'),light=new Builder('indexed')
   forecourt(id,b,light,labels)
   const g=new Group()
   g.add(b.mesh(material),light.mesh(material))
   openHall(g,hall)
   const count=g.children.reduce((s,m)=>s+m.geometry.index.count/3,0)
   totals.push(count)
   assert.ok(count>168,e.name+' has no architectural approach')
   for(const m of g.children){
     for(const p of Object.values(m.geometry.attributes))assert.ok(p.array.every(Number.isFinite))
   }
   for(const u of [-.87,-.466,0,.466,.87])for(let d=.82;d<spans[id];d+=.151){
     const p=at(e,u,-d),y=streetLevel(p.x,p.z)-atHome
     const front=hall.front+d
     ray.far=1.941
     const hit=shoot(g,[hall.offset+u,y+.161,front],[0,1,0])
     assert.ok(!hit,[e.name,'blocked',u,d,hit?.distance].join(' '))
     clear++
   }
   // The central mosaics follow each measured stair. Both hotels have a
   // carpet falling away with the terrain beyond the entrance plate.
   if(id===421||e.kind==='hotel'){
     const positions=id===421?Array.from({length:21},(_,i)=>13.6-.568*i-.279-hall.front):[.954,1.99,2.71]
     for(const u of [-.759,0,.759])for(const d of positions){
       const p=at(e,u,-d),y=streetLevel(p.x,p.z)-atHome
       ray.far=.18
       const hit=shoot(g,[hall.offset+u,y+.18,hall.front+d],[0,-1,0])
       assert.ok(hit&&hit.distance>.154,[e.name,'unfitted strip',u,d,hit?.distance].join(' '))
       treads++
     }
   }
   const route=labels.filter(l=>l.id===id)
   assert.equal(route.length,e.kind==='hotel'?0:id===421?2:1,e.name)
   for(const {x,y,z,direction} of route){
     assert.equal(direction,Math.sign(hall.offset-x),e.name+' arrow points away from door')
     ray.far=2.941
     assert.ok(!shoot(g,[x,y,z+2.942],[0,0,-1]),e.name+' raised lettering obscured')
   }
   for(const m of g.children)m.geometry.dispose()
 }
 plantCourts({
   tree(x,z,r,garden){
     const id=z<-1800?248:879,e=lots[id].entry
     const y=Math.abs(z-halls[id].z)
     assert.ok(garden&&r>=.86&&r<=1.24)
     assert.ok(Math.abs(x-e.x+7.03)<.001&&Math.min(Math.abs(y-8.28),Math.abs(y-19.28))<.001)
     trees++
   }
 },{
   shrub(x,z,r,ink){
     assert.ok(Number.isFinite(x+z+r)&&ink&&r>0&&r<1.6)
     const h=z<-1800?halls[248]:halls[879]
     assert.ok(Math.abs(z-h.z)>1.9&&Math.abs(z-h.z)<25.9&&x<h.x-1.08&&x>h.x-13.42)
     shrubs++
   }
 })
 const total=totals.reduce((a,b)=>a+b)
 assert.equal(trees,8)
 assert.ok(shrubs>=40)
 assert.ok(total<20000,'Too many additional triangles '+[total,...totals])
 material.dispose()
 console.log(clear,'clear paths and',treads,'graded inlays,',labels.length,'signs,',trees,'street maples,',shrubs,'shrubs.',total,'triangles',totals)
}finally{await server.close()}
