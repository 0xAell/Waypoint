import assert from 'node:assert/strict'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
 const {lots}=await server.ssrLoadModule('/src/borough/addresses.ts')
 const {windowView}=await server.ssrLoadModule('/src/borough/windows.ts')
 const {Builder}=await server.ssrLoadModule('/src/core/builder.ts')
 const {Room}=await server.ssrLoadModule('/src/borough/rooms.ts')
 const {furnishing}=await server.ssrLoadModule('/src/borough/interior.ts')
 const {bent,fixture}=await server.ssrLoadModule('/src/borough/journal.ts')
 let props=0
 for(const {entry:e} of lots){
   const {fixtures,host}=new Room(e)
   const flags=new Set()
   for(const [i,q] of fixtures.entries()){
     assert.ok(q.bit>=fixture&&q.bit<bent&&!flags.has(q.bit),'Unique persistent fixture in '+e.id)
     flags.add(q.bit)
     assert.ok(Math.abs(q.u)+q.hx<=e.width*.5-.098&&q.d>=q.hz&&q.d+q.hz<=e.depth-.1,'Footprint '+e.id)
     if(q.part!=='desk')assert.ok(Math.abs(q.u)-q.hx>=.502,'Center aisle at '+e.id)
     for(const p of fixtures.slice(i+1)){
       const gap=Math.max(Math.abs(p.u-q.u)-p.hx-q.hx,Math.abs(p.d-q.d)-p.hz-q.hz)
       assert.ok(gap>.01,'Furniture collision at '+e.id+' · '+q.part+' and '+p.part)
     }
     props++
   }
   assert.ok(Math.abs(host.u)+host.hx<e.width*.5-.1&&host.d+host.hz<e.depth-.09)
 }
 // Use identical dimensions, id and random seed to isolate trades. Merely
 // changing a sign or tint will not change any of these geometric counts.
 const kinds=[...new Set(lots.map(l=>l.entry.kind))]
 const rooms=[],desks=new Set(),cases=new Set()
 const exhaustive=process.argv.includes('--all')
 const plans=kinds.map(kind=>({...lots[926].entry,kind,test:true}))
 if(exhaustive)plans.push(...lots.map(l=>l.entry))
 let max=0
 for(const e of plans){
   const kind=e.kind+' '+e.id
   const r=new Room(e),g=new Builder('indexed'),clear=new Builder('indexed')
   let triangles=0
   for(const p of r.fixtures){
     const b=new Builder('indexed')
     furnishing(e,p,b,g,clear)
     const geo=b.geometry()
     const count=geo.index.count/3
     if(e.test&&p===r.desk)desks.add(count)
     if(e.test&&p===r.shelf)cases.add(count)
     triangles+=count
     geo.computeBoundingBox()
     const {min,max}=geo.boundingBox
     assert.ok(Number.isFinite(min.x+min.y+min.z+max.x+max.y+max.z))
     assert.ok(min.y>=-.11&&max.y<=e.height+.04,kind+' · '+p.part+' vertical extent '+min.y+' to '+max.y)
     assert.ok(Math.max(max.x,-min.x)<e.width*.5+.04&&min.z>-e.depth&&max.z<.02,kind+' · '+p.part+' outside building')
   }
   if(e.test)rooms.push([e.kind,triangles])
   max=Math.max(max,triangles)
   assert.ok(triangles<=78000,kind+' furniture triangle budget '+triangles)
 }
 const views=[]
 for(const kind of kinds){
   const {pixels}=windowView(kind)
   for(let j=3;j<pixels.length;j+=4)if(pixels[j]!==255)assert.fail('Open pixels behind distant glass in '+kind)
   for(const other of views){
     let different=0
     for(let j=0;j<pixels.length;j+=4)if(Math.abs(other[j]-pixels[j])>14)different++
     assert.ok(different>202,'Missing distinctive stock at the window of '+kind)
   }
   views.push(pixels)
 }
 assert.equal(cases.size,kinds.length,'The same shelving in different stores')
 assert.equal(desks.size,kinds.length,'The same counter in different stores')
 console.log(plans.length,'models, peak',max,'triangles,',props,'non-overlapping physical furnishings and 12 distinct counter and display models',Object.fromEntries(rooms))
}finally{
 await server.close()
}
