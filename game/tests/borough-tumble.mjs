import assert from 'node:assert/strict'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/borough/'+name+'.ts')
try{
 const {Tumble}=await load('tumble')
 const {lots}=await load('addresses')
 const {Room}=await load('rooms')
 const {daylight,occlusion}=await load('occlusion')
 const {lamps}=await load('ceiling')
 const names=new Set(),uses=new Set(),shapes=new Set(),cases=new Set()
 let checked=0,frames=0,peak=0,peakAll=0,restored=0,rebounds=0,rooms=0
 const all=process.argv.includes('--all')
 const positions=(s)=>s.geometry.attributes.position.array
 const room=new Room(lots[926].entry),pieces=room.fixtures
 // Hitting or mending another object must not change a flight already in progress.
 const bit=pieces.at(-1).bit,newer=pieces[0].bit,when=new Map([[bit,4.901],[newer,5.089]])
 const alone=new Tumble(room,bit,when,5.121)
 const both=new Tumble(room,bit|newer,when,5.121)
 assert.ok(positions(alone).every((v,i)=>v===positions(both)[positions(both).length-positions(alone).length+i]),
   'An earlier item in the batch changed the flight of a later one')
 alone.geometry.dispose();both.geometry.dispose()
 const verify=(s,e,key,atRest=false)=>{
   const {position:p,normal:n}=s.geometry.attributes
   const v=p.array
   let minX=Infinity,top=-Infinity,maxX=-Infinity,floor=Infinity,front=-Infinity,rear=Infinity
   for(let j=0;j<v.length;j+=3){
     const x=v[j],y=v[j+1],z=v[j+2]
     minX=Math.min(minX,x);maxX=Math.max(maxX,x);floor=Math.min(floor,y)
     top=Math.max(top,y);front=Math.max(front,z);rear=Math.min(rear,z)
   }
   assert.ok(minX>=-e.width*.5-.011&&maxX<=e.width*.5+.011&&front<.01&&rear>=-e.depth-.01,key+' outside the room '+[minX,maxX,rear,front])
   assert.ok(floor>=.003&&top<e.height,key+' vertical extent '+[floor,top])
   if(atRest)assert.ok(top<.543&&floor<.041,key+' above the floor '+[floor,top])
   for(let i=0;i<p.count;i+=41){
     const length=Math.hypot(n.getX(i),n.getY(i),n.getZ(i))
     assert.ok(length>.99&&length<1.01,key+' invalid transformed normal')
   }
   return top
 }
 for(const {entry:e} of lots){
   const r=new Room(e),bits=r.fixtures.reduce((m,p)=>m|p.bit,0)
   const style=e.kind+'-'+r.fixtures.length
   if(!all&&!e.landmark&&uses.has(style))continue
   uses.add(style);rooms++
   const heap=new Tumble(r,bits)
   assert.ok(!heap.moving)
   verify(heap,e,e.id+' full',true)
   const paint=shadows=>occlusion(e,r.fixtures,bits,r.host,lamps(e),daylight(e),e.id%2>0,undefined,shadows)
   const clear=paint(),marked=paint(heap.shadows)
   const src=clear.image.data,dst=marked.image.data
   let stained=0
   for(let i=0;i<src.length;i+=4){
     if(dst[i]<src[i]-8)stained++
     assert.equal(dst[i+1],src[i+1],'Small slivers blocked sunlight')
     assert.ok(dst[i+3]<63||dst[i+3]===src[i+3],'An old cabinet still blocks the wall')
   }
   assert.ok(stained>4,'No contact under the fallen stock at '+e.id)
   clear.dispose();marked.dispose()
   peakAll=Math.max(peakAll,heap.geometry.index.count/3)
   heap.geometry.dispose()
   for(const p of r.fixtures){
     const key=e.id+' '+p.label
     checked++
     const rest=new Tumble(r,p.bit)
     const top=verify(rest,e,key,true)
     const n=rest.geometry.index.count/3
     assert.ok(n>57,key+' disappeared')
     peak=Math.max(peak,n)
     const shape=[rest.geometry.index.count,rest.geometry.attributes.color.count].join('-')
     shapes.add(shape)
     names.add(p.label)
     if(p.part==='case')cases.add(shape)
     const type=[e.kind,p.label,p.part].join('|')
     if(!uses.has(type)){
       uses.add(type)
       const fall=new Tumble(r,p.bit,new Map([[p.bit,18.51]]),18.51)
       assert.ok(fall.moving,key+' cannot move')
       const before=positions(fall).slice()
       assert.ok(verify(fall,e,key)>top+.095,key+' started already on the floor')
       let low=Infinity,bounced=false
       for(let t=1;t<=114;t++){
         fall.tick(18.51+t/60,false)
         const y=verify(fall,e,key+' frame '+t)
         if(t===11)assert.ok(!before.every((v,j)=>v===positions(fall)[j]),key+' frozen in air')
         if(y>low+.012)bounced=true
         low=Math.min(low,y);frames++
       }
       if(bounced)rebounds++
       assert.ok(!fall.moving,key+' still falling')
       const released=fall.geometry.attributes.position.version
       fall.tick(24.1,false)
       assert.equal(fall.geometry.attributes.position.version,released,key+' still uploading geometry')
       const quiet=new Tumble(r,p.bit,new Map([[p.bit,0]]),.14)
       quiet.tick(.14,true)
       assert.ok(!quiet.moving,key+' continued in reduced motion')
       for(const geom of [fall,quiet]){
         for(const channel of ['position','normal','color'])
           assert.deepEqual(geom.geometry.attributes[channel].array,rest.geometry.attributes[channel].array,key+' changed on restore')
         geom.geometry.dispose()
       }
       restored++
     }
     rest.geometry.dispose()
   }
 }
 assert.ok(cases.size>=12&&names.size>=32)
 assert.ok(peak<4050&&peakAll<16500)
 assert.ok(restored>=76&&rebounds>restored*.6)
 if(all)assert.equal(checked,9464)
 console.log({rooms,checked,shapes:shapes.size,names:names.size,cases:cases.size,frames,restored,rebounds,peak,peakAll})
}finally{await server.close()}
