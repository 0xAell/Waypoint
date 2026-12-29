import assert from 'node:assert/strict'
import {shift} from './through-harness.mjs'

await shift(async page=>{
 const result=await page.evaluate(async()=>{
   const {city,renderer,THREE:T}=waypoint
   const {lots,at}=await import('/src/borough/addresses.ts')
   const {approach}=await import('/tests/borough-grid.mjs')
   city.start(2,0,812)
   const d=city.duty,w=d.foot.walk,{district,camera}=city.street
   const {scene}=district
   const target=new T.WebGLRenderTarget(380,240)
   const draw=()=>{
     camera.aspect=380/240
     w.camera(camera)
     scene.updateMatrixWorld()
     renderer.setRenderTarget(target)
     renderer.clear()
     renderer.render(scene,camera)
   }
   const heights=[]
   let retired=0,total=0
   d.model.doors=1
   try{
     for(const id of [0,26,31,47,421]){
       const e=lots[id].entry
       const shop=()=>scene.getObjectByName(e.name+' · '+id)
       const scraps=()=>shop()?.getObjectByName('Loose fittings')
       const step=(keys={},reduced=false)=>w.step(1/60,keys,reduced)
       const skip=(n,reduced=false)=>{for(let j=0;j<n;j++)step({},reduced)}
       const go=t=>{
         for(let j=0;j<390&&Math.hypot(t.x-w.x,t.z-w.z)>.054;j++)
           step({turn:w.yaw-Math.atan2(w.x-t.x,w.z-t.z),forward:1})
       }
       const enter=()=>{
         approach(w,d.bus,e)
         w.interact()
         skip(90)
         if(!w.inside)throw Error('Cannot enter '+id)
         const p=w.room.fixtures.find(p=>p.part==='stand')
         go(at(e,0,p.d));go(at(e,p.u-Math.sign(p.u)*(p.hx+.828),p.d))
         step({turn:w.yaw-Math.atan2(w.x-p.x,w.z-p.z),look:-.381-w.pitch})
         skip(20)
         district.view(w.x,w.z,.016,false)
         draw()
         return p
       }
       const owned=()=>{
         const g=scraps()?.geometry
         if(!g)throw Error('Missing broken stock '+id)
         g.addEventListener('dispose',()=>retired++)
         total++
         return g
       }
       const top=()=>{
         draw()
         const stain=scraps()
         if(!camera.layers.test(stain.layers))throw Error('Lost the batch behind an isolated layer')
         stain.geometry.computeBoundingBox()
         return stain.geometry.boundingBox.max.y
       }
       const p=enter()
       if(w.target!==p.label||!w.strike())throw Error('Could not break '+p.label+' at '+id)
       const heap=owned(),early=top()
       skip(11)
       const middle=top()
       skip(87)
       const late=top()
       if(early<.616||late>.538||early-middle<.026||middle-late<.13)throw Error('The fitting did not fall '+[id,early,middle,late])
       if(scraps().geometry!==heap)throw Error('Allocated a new mesh during the bounce')
       const final=heap.attributes.position.array.slice()
       const matches=()=>{
         const a=scraps().geometry.attributes.position.array
         if(a.length!==final.length||!final.every((v,i)=>v===a[i]))throw Error('Settled pose changed in '+id)
       }
       heights.push([id,early,middle,late])
       w.stop()
       enter()
       owned();matches()
       if(w.interact()!=='use'||scraps())throw Error('Repair did not remove debris')
       step({},true)
       if(!w.strike())throw Error('Unable to break in reduced mode')
       owned();matches()
       if(w.interact()!=='use'||scraps())throw Error('Cannot restore in reduced mode')
       step()
       if(!w.strike())throw Error('Unable to repeat')
       owned()
       skip(9);step({},true)
       matches()
       w.stop()
       if(retired!==total)throw Error('Retained a pile after repair or leaving '+id)
     }
     return {heights,total,retired}
   }finally{renderer.setRenderTarget(null);target.dispose()}
 })
 assert.equal(result.retired,result.total)
 assert.equal(result.heights.length,5)
 console.log(result)
},{viewport:{width:717,height:539}})
