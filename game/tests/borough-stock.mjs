import assert from 'node:assert/strict'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
 const {Stock}=await load('borough/stock')
 const {Builder}=await load('core/builder')
 const {lots}=await load('borough/addresses')
 const {Room}=await load('borough/rooms')
 const {furnishing}=await load('borough/interior')
 const {daylight,occlusion}=await load('borough/occlusion')
 const {lamps}=await load('borough/ceiling')
 const seen=new Set()
 let rooms=0,pieces=0,screened=0,peak=0,checks=0
 const exhaustive=process.argv.includes('--all')
 for(const {entry:e} of lots){
   const {host,fixtures}=new Room(e)
   const type=e.kind+'-'+fixtures.length
   if(!exhaustive&&!e.landmark&&seen.has(type))continue
   seen.add(type);rooms++
   const batches=Array.from({length:3},()=>new Builder('indexed'))
   // Give the first two materials some unrelated permanent room geometry.
   for(const b of batches.slice(0,2))b.cyl(.25,.43,.91,'#cca696')
   const blocks=new Stock(batches)
   const expectation=batches.map(b=>new Array(b.vertexCount).fill(0))
   for(const p of fixtures){
     blocks.add(p.bit,()=>furnishing(e,p,...batches))
     for(const [k,b] of batches.entries()){
       const data=expectation[k]
       while(data.length<b.vertexCount)data.push(p.bit)
     }
     pieces++
   }
   const geometry=batches.map(b=>b.empty?undefined:b.geometry())
   const originals=geometry.map(g=>g?.index.array.slice())
   blocks.bind(geometry)
   const bits=fixtures.reduce((n,p)=>n|p.bit,0)
   let previous=0
   for(const mark of [bits&0xAAAA,bits&0x5555,bits,bits&0xAAAA,0]){
     const versions=geometry.map(g=>g?.index.version)
     blocks.show(mark)
     for(const [k,g] of geometry.entries()){
       if(!g)continue
       const before=originals[k],now=g.index.array,table=expectation[k]
       assert.equal(before.length,now.length)
       peak=Math.max(peak,now.byteLength)
       let changed=false
       for(let j=0;j<now.length;j++){
         const i=before[j],which=table[i]
         if(which&(mark^previous))changed=true
         if(now[j]!==((which&mark)?0:i))assert.fail('Wrong stock piece at '+[e.id,which,j,mark,k])
       }
       if(changed)assert.ok(g.index.version>versions[k],'No buffer update after a break')
       checks+=now.length
     }
     previous=mark
   }
   for(const g of geometry)g?.dispose()
   // Restoring furniture repaints the same shadow texture, including
   // the height channel. No residual silhouette may stay on the floor.
   const marks=(mask,target)=>occlusion(e,fixtures,mask,host,lamps(e),daylight(e),e.id%2>0,target)
   const map=marks(0),data=map.image.data,copy=data.slice()
   for(const bit of [bits,0]){
     const before=map.version
     assert.equal(marks(bit,map),map)
     assert.equal(map.image.data,data)
     assert.ok(map.version>before)
     if(bit)assert.ok(data.some((v,i)=>v!==copy[i]))
     else assert.deepEqual(data,copy)
     screened++
   }
   map.dispose()
 }
 if(exhaustive)assert.equal(pieces,9464)
 console.log(rooms,'room batches,',pieces,'fixtures,',checks,'indexed corners,',screened,'contact repaints, peak',peak,'bytes')
}finally{await server.close()}
