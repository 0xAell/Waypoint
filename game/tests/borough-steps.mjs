import assert from 'node:assert/strict'
import {Scene} from 'three'
import {createServer} from 'vite'
import {approach} from './borough-grid.mjs'
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
try{
 const {services,alignment,elevation}=await load('manhattan/line')
 const {Stroll}=await load('borough/stroll')
 const {BusPhysics}=await load('bus/physics')
 const {Colliders}=await load('world/colliders')
 const {addBuildings}=await load('borough/streets')
 const {lots,local}=await load('borough/addresses')
 const {finishes,floors}=await load('borough/finishes')
 const route=alignment(services[2]),col=new Colliders()
 addBuildings(col)
 const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
 const duty={bus,sky:0,coach:{people:[]},model:{doors:1},route,district:{scene:new Scene(),col},notice:()=>{}}
 const w=new Stroll(duty)
 const floorSet=new Set(),cues=new Set()
 let steps=0,rugs=0
 for(const {entry:e} of lots){
   if(!e.landmark&&e.id%11!==0)continue
   const style=finishes(e)
   floorSet.add(style.floor)
   duty.sky=e.id%3
   w.cue=(cue,power)=>{
     if(!['wood','water','stone','cloth'].includes(cue))return
     const {u,d}=local(e,w)
     const onRug=style.rug>0&&e.depth>4.63&&e.width>3.162&&Math.abs(u)<Math.min(e.width*.193,1.213)&&d>.474&&d<e.depth-2.217
     const floor=['parquet','boards'].includes(style.floor)?'wood':'stone'
     const outside=duty.sky===1?'water':'stone'
     assert.equal(cue,w.inside?(onRug?'cloth':floor):outside,e.name+' · '+style.floor+' at '+d.toFixed(3)+' m')
     assert.ok(power>0&&power<=1)
     if(cue==='cloth'){rugs++;assert.ok(power<=.51)}
     steps++;cues.add(cue)
   }
   approach(w,bus,e)
   for(let i=0;i<139;i++)w.step(1/60,{forward:1,run:i>55})
   w.stop()
 }
 assert.equal(floorSet.size,floors.length)
 assert.equal(cues.size,4)
 assert.ok(rugs>36&&steps>500)
 console.log(steps,'steps on',floorSet.size,'floors,',rugs,'soft carpet steps and both pavement conditions')
 w.dispose()
}finally{await server.close()}
