import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {createServer} from 'vite'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
 const {lots,at}=await load('borough/addresses')
 const {elevation}=await load('manhattan/line')
 assert.ok(existsSync('src/borough/glass.ts'),'A pane reflects the same painted lines on every block')
 const {glazing}=await load('borough/glass')
 // Independent world-space ray versus the surveyed rings. Verify a sample
 // of angular cells for each tested door, including the oblique walls.
 function nearest(e,u,s,c){
   const p=at(e,u,0)
   const x=e.nz*s+e.nx*c,z=-e.nx*s+e.nz*c
   let depth=102,id=-1
   for(const l of lots){
     if(l.entry===e||Math.abs(l.z-p.z)>(l.id===421?302:192))continue
     const shape=l.outline
     for(let i=0;i<shape.length;i++){
       const v=shape[i],q=shape[(i+1)%shape.length]
       const vx=v.x-p.x,vz=v.z-p.z
       const dx=q.x-v.x,dz=q.z-v.z
       const denom=x*dz-z*dx
       if(denom>-.0001)continue
       const t=(vx*dz-vz*dx)/denom,k=(vx*z-vz*x)/denom
       if(k<0||k>1||t>=depth||t*c<.381)continue
       id=l.id
       depth=t
     }
   }
   return {depth,id}
 }
 const bus={x:159.57,y:23.08,z:-767.39,hx:1.26,hz:5.64,yaw:Math.PI}
 let checked=0,mirrors=0,amount=0,released=0,peak=0,elapsed=0
 const all=process.argv.includes('--all')
 for(const {entry:e} of lots){
   if(!all&&!e.landmark&&e.id%31&&!([926,1280,4].includes(e.id)))continue
   for(const compact of [false,true]){
     const before=performance.now()
     const shader=glazing(e,.18,bus,compact)
     const map=shader.uniforms.skyline.value
     elapsed+=performance.now()-before
     mirrors++
     map.addEventListener('dispose',()=>released++)
     const {width,height,data}=map.image
     assert.ok(width>=128&&height>=4&&data.every(Number.isFinite))
     assert.ok(data.byteLength<=(compact?14336:49152))
     assert.ok(shader.transparent&&!shader.depthWrite)
     peak=Math.max(peak,data.byteLength)
     for(let y=2;y<height;y++)for(let x=0;x<width;x++){
       const base=(x+y*width)*4
       const slot=data[base]
       assert.ok(Number.isInteger(slot)&&slot>=0&&slot<width)
       if(slot){
         const id=data[4*(width+slot)+2]-1,lot=lots[id]
         assert.ok(lot&&id!==e.id)
         assert.ok(Math.abs(data[4*(width+slot)]-elevation(lot.z)+e.y)<.003)
         assert.ok(Math.abs(data[4*(width+slot)+1]-elevation(lot.z)-lot.roof+e.y)<.003)
         amount++
       }
       if((x+7*y+e.id)%(all?391:77))continue
       const angle=Math.PI*((x+.5)/width-.5)
       const origin=e.width*((y-2)/(height-3)-.5)
       const sample=nearest(e,origin,Math.sin(angle),Math.cos(angle))
       const distance=slot?data[base+1]:102
       assert.ok(Math.abs(sample.depth-distance)<.009,'Reflection hit the wrong wall '+JSON.stringify({id:e.id,x,y,distance,sample}))
       checked++
     }
     shader.dispose()
   }
 }
 assert.equal(released,mirrors)
 assert.ok(amount>30000&&checked>700)
 console.log(mirrors,'pane profiles,',checked,'rays,',amount,'wall samples, peak',peak,'bytes and',Math.round(elapsed),'ms in total')
}finally{await server.close()}
