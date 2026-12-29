import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Mesh,Raycaster,Vector3} from 'three'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
 const {lots}=await server.ssrLoadModule('/src/borough/addresses.ts')
 const {Builder}=await server.ssrLoadModule('/src/core/builder.ts')
 const {frame,elevationOf}=await server.ssrLoadModule('/src/borough/front.ts')
 const {canopy}=await server.ssrLoadModule('/src/borough/journal.ts')
 const draw=(e,detailed,bits=0)=>{
   const b=new Builder('indexed'),lights=new Builder('indexed')
   frame(e,b,bits,detailed,lights)
   const g=b.geometry()
   g.computeBoundingBox()
   const {min,max}=g.boundingBox
   const id=e.name+' · '+e.id
   if(!bits)assert.ok(max.y<e.height+.28&&max.z<1.68&&min.z>-.45,id+' · canopy out of bounds')
   if(!bits)assert.ok(max.x<e.width*.5+.141&&min.x>-e.width*.5-.141,id+' · trim overlaps next lot')
   if(detailed&&!bits){
     const mesh=new Mesh(g)
     const v=new Vector3(0,0,-1)
     for(const u of [-.437,0,.437])for(const y of [.317,1.62,2.017]){
       const beam=new Raycaster(new Vector3(u,y,1.75),v,0,2.147)
       assert.equal(beam.intersectObject(mesh).length,0,id+' · blocked the entrance')
     }
     mesh.material.dispose()
   }
   const results={tri:g.index.count/3,lights:lights.vertexCount}
   g.dispose()
   return results
 }
 const test=lots[926].entry,kinds=[...new Set(lots.map(l=>l.entry.kind))]
 const forms=new Set(),staticForms=new Set(),names=new Set()
 for(const kind of kinds){
   const e={...test,kind}
   const {tri,lights}=draw(e,true)
   forms.add(tri+'-'+lights)
   staticForms.add(draw(e,false).tri)
   const {overhang,h,caption}=elevationOf(e)
   names.add([overhang,h,caption].join('/'))
   assert.ok(draw(e,true,canopy).tri!==tri,kind+' · detached cornice unchanged')
 }
 assert.ok(forms.size>=10,'Every storefront uses the same shell · '+forms.size)
 assert.ok(names.size>=5&&staticForms.size>=5,'Sightlines from the bus should distinguish different trades')
 let peak=0,total=0
 for(const {entry:e} of lots){
   const near=draw(e,true)
   peak=Math.max(peak,near.tri)
   total+=draw(e,false).tri
 }
 assert.ok(peak<=6200,'High detail canopy exceeds geometry budget · '+peak)
 assert.ok(total<lots.length*234,'Distant trim budget · '+total)
 console.log(lots.length,'shops,',forms.size,'distinct near profiles,',names.size,
  'cornice heights and projections, peak',peak,'triangles, static mean',(total/lots.length).toFixed(1))
}finally{await server.close()}
