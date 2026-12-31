import assert from 'node:assert/strict'
import {Scene} from 'three'
import {createServer} from 'vite'
import {approach} from './borough-grid.mjs'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
 const {services,alignment,elevation}=await server.ssrLoadModule('/src/manhattan/line.ts')
 const {BusPhysics}=await server.ssrLoadModule('/src/bus/physics.ts')
 const {Colliders}=await server.ssrLoadModule('/src/world/colliders.ts')
 const {Stroll}=await server.ssrLoadModule('/src/borough/stroll.ts')
 const {lots}=await server.ssrLoadModule('/src/borough/addresses.ts')
 const {Rng}=await server.ssrLoadModule('/src/core/math.ts')
 const {addBuildings}=await server.ssrLoadModule('/src/borough/streets.ts')
 const route=alignment(services[2]),col=new Colliders()
 addBuildings(col)
 const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
 const d={bus,sky:0,coach:{people:[]},model:{doors:1},route,district:{scene:new Scene(),col},notice:()=>{}}
 const failed=[]
 let total=0,rise=0,speed=0
 const all=process.argv.includes('--all')
 const cases=new Set([14,53,75,85,92,101,131,267,300,481,568,716,744,768,813,828,926,939,943,1044,1170,1280])
 for(const mode of ['sides','intact','damage']){
   const w=new Stroll(d)
   for(const {id,entry:e} of lots){
     if(!all&&!cases.has(id)&&!e.landmark)continue
     for(const side of [-1,1]){
       total++
       approach(w,bus,e)
       const dt=side===1?1/60:1/40
       const step=(input={})=>{
         const {x,y,z}=w
         w.step(dt,input,!!(id%2),!(id%3))
         speed=Math.max(speed,Math.hypot(w.x-x,w.z-z)/dt)
         rise=Math.max(rise,Math.abs(w.y-y)/dt)
       }
       if(mode==='sides'){
         for(let j=0;j<Math.floor(e.width*.413/(1.98*dt));j++)step({right:side})
         // A person standing in front of the window gets the greeting.
         // Keep walking until the glass or the door is in view.
         if(w.prompt.startsWith('Talk to ')){
           assert.equal(w.interact(),'use')
           for(let j=0;j<48&&w.prompt.startsWith('Talk to ');j++)step({right:-side})
         }
       }
       assert.equal(w.interact(),'use',e.name+' · '+mode+' · entry prompt')
       for(let j=0;j<340&&!w.inside;j++)step()
       for(let j=0;j<43&&w.inside;j++)step()
       if(!w.inside){
         failed.push({id,side,mode,issue:'entry'})
         w.stop();continue
       }
       if(mode!=='sides'){
         // Same reproducible walk, once with the original room and once
         // with fixtures or panes removed and restored along the way.
         const rng=new Rng(19918+id*13798+57*side)
         for(let j=0;j<13;j++){
           const a=rng.range(-1.2,1.2),n=Math.floor(rng.range(12,71))
           step({turn:a})
           const input={forward:1,right:rng.range(-.75,.75),run:rng.chance(.68)}
           for(let k=0;k<n;k++){
             step(input)
             if(k%29!==0||mode!=='damage')continue
             if(w.target&&rng.chance(.41))w.strike()
             if(w.prompt.startsWith('Put back')&&rng.chance(.56))w.interact()
           }
         }
       }
       w.home()
       for(let i=0;i<2400&&w.returning;i++)step()
       if(!w.canBoard||w.returning)failed.push({id,side,mode,issue:'return'})
       else if(w.interact()!=='board')failed.push({id,side,mode,issue:'board'})
       w.stop()
     }
   }
   w.dispose()
 }
 console.log(total,'walks, peak speed',speed.toFixed(3),'m/s, peak rise',rise.toFixed(3),'m/s')
 assert.equal(failed.length,0,failed.length+' routes failed · '+JSON.stringify(failed.slice(0,15)))
 assert.ok(speed<4.63&&rise<5.24,'Motion jumped across a corner or step')
}finally{await server.close()}
