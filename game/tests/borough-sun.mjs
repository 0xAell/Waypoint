import assert from 'node:assert/strict'
import * as T from 'three'
import {createServer} from 'vite'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
 const load=path=>server.ssrLoadModule('/src/'+path+'.ts')
 const {lots,at}=await load('borough/addresses')
 const {elevation}=await load('manhattan/line')
 const {Forecast}=await load('manhattan/daylight')
 const {daylight,occlusion}=await load('borough/occlusion')
 const {roomFinish,lamps}=await load('borough/light')
 const {Room}=await load('borough/rooms')
 const {windowSill}=await load('borough/portico')
 const f=new Forecast(),source=new T.DirectionalLight('#ffdeb2',2.49)
 f.start(3,8*3600,927)
 const first=daylight(lots[926].entry,f.solar)
 assert.ok(Math.abs(first.z+f.solar.x/f.solar.y)<.00001,'The low winter sun shines from the sunset side')
 const {Exposure}=await load('borough/sunline')
 const all=process.argv.includes('--all')
 const addresses=all?lots:lots.filter(({id,entry:e})=>id%19===0||e.landmark||id===926)
 const blocks=lots.map(l=>{
   const {outline}=l
   const x=outline.map(p=>p.x),z=outline.map(p=>p.z)
   return {i:l.id,y:elevation(l.z)+l.roof,outline,
     a:Math.min(...x),b:Math.max(...x),c:Math.min(...z),d:Math.max(...z)}
 })
 // Independent 3D ray from a spot on the window plane. Stop at the
 // highest ray reaching through a wall before it passes above its roof.
 function ray(e,u){
   const start=at(e,u,0)
   const x=f.solar.x/f.solar.y,z=f.solar.z/f.solar.y
   let hit=-1
   for(const block of blocks){
     const top=block.y-e.y
     if(top<hit)continue
     const farX=start.x+x*(top-hit),farZ=start.z+z*(top-hit)
     if(block.a>Math.max(start.x,farX)||block.b<Math.min(start.x,farX)||
       block.c>Math.max(start.z,farZ)||block.d<Math.min(start.z,farZ))continue
     let p=block.outline.at(-1)
     for(const q of block.outline){
       const a=q.x-p.x,b=q.z-p.z,divisor=x*b-z*a
       const dx=p.x-start.x,dz=p.z-start.z
       p=q
       if(Math.abs(divisor)<1e-11)continue
       const s=(dx*z-dz*x)/divisor
       if(s<0||s>1)continue
       const rise=(dx*b-dz*a)/divisor
       if(rise>.000001&&top-rise>hit)hit=top-rise
     }
   }
   return Math.min(e.height+1,hit)
 }
 let tested=0,blocked=0,full=0,both=0,allLight=0,clipped=0,edges=0
 for(const [sky,h] of [[0,15],[0,15.85],[0,17],[1,18.5],[2,23.6],[3,8],[3,9.43],[3,10]]){
   f.start(sky,h*3600,3)
   for(const {entry:e} of addresses){
     const sun=new Exposure(e,{solar:f.solar,source})
     const aim=sun.direction.clone().applyAxisAngle(new T.Vector3(0,1,0),e.yaw).normalize()
     assert.ok(aim.distanceTo(f.solar)<1e-8,e.id+' / '+h+' interior aimed at a different sun')
     assert.equal(sun.update(),false)
     const {roofline}=sun
     if(sun.direction.z<=.05)continue
     if(roofline.every(n=>n>2.656))blocked++
     else if(roofline.every(n=>n<0))full++
     else both++
     for(let i=0;i<roofline.length;i++){
       const x=e.width*(i/(roofline.length-1)-.5)
       const expected=ray(e,x)
       assert.ok(Math.abs(roofline[i]-expected)<1e-4,e.id+' / '+h+' / '+i+' expected '+expected+', got '+roofline[i])
       tested++
       if(i>0&&i%2){
         const m=(roofline[i-1]+roofline[i])*.5,mid=ray(e,x-.5*e.width/(roofline.length-1))
         if(Math.abs(m-mid)>.29)edges++
         if((m<1.55)!==(mid<1.55))clipped++
         allLight++
       }
     }
   }
 }
 assert.ok(blocked>0&&full>0&&both>0)
 assert.ok(clipped<allLight*.023,'Visible shadow error between sampled points')
 const e=lots[926].entry,r=new Room(e)
 f.start(0,15*3600,7)
 const sun=new Exposure(e,{solar:f.solar,source})
 const paint=roomFinish(e,r.fixtures,0,0,r.host,false,sun)
 try{
   const v=paint.uniforms
   assert.equal(v.sun.value,sun.direction)
   assert.equal(v.shadeLine.value,sun.roofline)
   assert.equal(v.beam.value,sun.beam)
   assert.equal(v.opening.value.x,windowSill(e))
   const last=sun.beam.clone()
   source.intensity*=.3
   assert.equal(sun.update(),false)
   assert.ok(Math.abs(sun.beam.r/last.r-.3)<.0001,'Clouds have no effect indoors')
   let paints=0
   const raw=sun.direction.clone()
   for(let i=1;i<=7200;i++){
     f.advance(i/60)
     if(sun.update())paints++
     assert.ok(raw.distanceTo(sun.direction)>1e-8)
   }
   assert.ok(paints>0&&paints<10,'Sunlight should refresh its floor map only as needed')
   // Direct lighting can change without moving the contact patches of
   // fallen stock or the floor shadows from the lamps.
   for(const id of [51,43,56,9,926,421,117]){
     const room=new Room(lots[id].entry),entry=room.entry
     const bits=room.shelf.bit
     const chips=[{u:.245,d:1.7,hx:.153,hz:.149,h:.21}]
     const full=()=>occlusion(entry,room.fixtures,bits,room.host,lamps(entry),daylight(entry,f.solar),
       id%2===0,undefined,chips)
     const texture=full()
     f.start(id%3?3:0,(id%3?8.65:16.1)*3600,19)
     const check=full()
     occlusion(entry,room.fixtures,bits,room.host,[],daylight(entry,f.solar),id%2===0,texture,undefined,'sun')
     assert.ok(texture.image.data.every((n,j)=>n===check.image.data[j]),'Recasting sunlight lost existing shadows')
     texture.dispose()
     check.dispose()
   }
   console.log(addresses.length,'openings × eight suns,',tested,'world rays,',blocked,'in shade,',full,'clear,',
     both,'partial,',clipped,'/',allLight,'between-sample shadow changes,',edges,'near edges,',paints,'repaints in two minutes')
 }finally{paint.dispose()}
}finally{await server.close()}
