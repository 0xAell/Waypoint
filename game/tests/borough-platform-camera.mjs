import assert from 'node:assert/strict'
import {posted,stops} from './stop-counts.mjs'
import {shift} from './through-harness.mjs'

await shift(async page=>{
 const results=await page.evaluate(async()=>{
   const {THREE:T}=waypoint
   const {services,alignment}=await import('/src/manhattan/line.ts')
   const {choices,patterned,serviceName}=await import('/src/manhattan/patterns.ts')
   const {lights,manifest,run}=await import('/src/manhattan/schedule.ts')
   const {Junctions}=await import('/src/manhattan/signals.ts')
   const {shelter}=await import('/src/borough/shelter.ts')
   const {clock}=await import('/src/manhattan/sheet.ts')
   const lettering=CanvasRenderingContext2D.prototype.fillText
   const drawn=[]
   CanvasRenderingContext2D.prototype.fillText=function(...args){
     drawn.push(args[0])
     return lettering.apply(this,args)
   }
   const lines=[]
   try{
     for(const [n,base] of services.entries())for(const mode of choices){
       const line=patterned(base,mode)
       const route=alignment(line),times=run(line,route,manifest(line,1732,0),n===1?1:3),start=28800+n*3596
       drawn.length=0
       const signs=new Junctions(lights(line,route),line,route,times,start)
       signs.root.updateMatrixWorld()
       let posts=0,high=Infinity,low=Infinity,peak=0,arms=0
       for(const s of route.stops){
         const p=route.at(s),q=route.offset(s+shelter.mast,p.hw+shelter.offset)
         const mast=signs.root.children.find(o=>Math.hypot(o.position.x-q.x,o.position.z-q.z)<.001)
         if(!mast)throw Error('Missing stop pole at '+[line.code,s])
         const g=mast.geometry,a=g.attributes.position
         peak=Math.max(peak,g.index.count/3)
         for(let i=0;i<a.count;i++){
           const x=a.getX(i)+shelter.offset,y=a.getY(i),z=a.getZ(i)
           if(y>2.27)high=Math.min(high,x)
           else if(y>.084)low=Math.min(low,x)
           if(y>.084&&y<=2.27&&z>1.476&&x<1.59)throw Error('Moved the shelter into a boarding lane')
         }
         if(high<.409)throw Error('Flag projects into coach clearance by '+(.409-high).toFixed(3)+' m at '+line.code)
         if(low<.411)throw Error('Mast case projects into bridge plate clearance at '+line.code)
         // Check from the queue, the accessible plate and under the roof.
         for(let k=0;k<34;k++){
           const z=2.146+k*.271
           for(const x of [.538,.841]){
             const at=new T.Vector3(x,.088,z).applyMatrix4(mast.matrixWorld)
             const ray=new T.Raycaster(at,new T.Vector3(0,1,0),0,2.05)
             if(ray.intersectObject(mast).length)throw Error('Blocked passenger lane near '+[line.code,s,x,z])
             arms++
           }
         }
         posts++
       }
       const printed=signs.root.getObjectByName('Shelter timetable')
       const glass=signs.root.getObjectByName('Shelter rear glass')
       if(!printed||!glass)throw Error('Missing route details or transparent panes')
       const map=printed.material.map
       if(mode!=='local'){
         const label=serviceName[mode].toUpperCase()
         if(drawn.filter(x=>x===label).length<2)throw Error(label+' missing from the rear case or the pole')
         const badge={limited:'LTD',rush:'RUSH',request:'REQ'}[mode]
         for(const stop of line.calls)if(!drawn.includes(line.code+' '+badge+'  /  E '+stop.cross+' ST'))
           throw Error('Incorrect '+line.code+' '+mode+' flag at '+stop.name)
         const skipped=base.calls.filter(c=>!line.calls.includes(c))
         for(const stop of skipped)if(drawn.includes(stop.name))throw Error('Limited board shows a skipped stop '+stop.name)
       }
       if(printed.geometry.index.count!==line.calls.length*12||map.image.width*map.image.height>786432)throw Error('Timetable budget')
       if(!glass.material.transparent||glass.material.depthWrite)throw Error('Opaque rear glazing')
       for(const t of times)if(!drawn.includes(clock(start+t.due)))throw Error('Missing time '+[line.code,t.stop.name])
       const version=map.version
       drawn.length=0
       const changed=times.map((t,j)=>({...t,due:t.due+7*j}))
       signs.reprint(changed,start+125)
       if(mode!=='local'&&!drawn.includes(serviceName[mode].toUpperCase()))throw Error('Resume changed service')
       for(const t of changed){
         if(!drawn.includes(clock(start+125+t.due)))throw Error('Old time after reprinting '+[line.code,t.stop.name])
         if(!drawn.includes(t.stop.name))throw Error('Missing stop name '+t.stop.name)
       }
       if(printed.material.map!==map||map.version!==version+1)throw Error('A resume should update the existing sheet')
       const x=map.image.getContext('2d').getImageData(0,0,map.image.width,map.image.height).data
       let dark=0,light=0
       for(let j=0;j<x.length;j+=4){
         if(x[j]<80&&x[j+1]<106)dark++
         if(x[j]>208&&x[j+1]>208)light++
       }
       if(dark<.128*x.length/4||light<.321*x.length/4)throw Error('Route panels lack contrast')
       let freed=0
       for(const object of [map,printed.material,printed.geometry,glass.material,glass.geometry])object.addEventListener('dispose',()=>freed++)
       signs.dispose()
       lines.push({line:line.code,mode,posts,high,low,peak,arms,freed})
     }
   }finally{CanvasRenderingContext2D.prototype.fillText=lettering}
   return lines
 })
 assert.equal(results.reduce((n,item)=>n+item.posts,0),stops)
 for(const item of results){
   assert.equal(item.posts,posted[item.line][item.mode])
   assert.equal(item.freed,5)
   assert.ok(item.peak<2250)
 }
 console.log(results)
})
