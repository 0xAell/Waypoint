import assert from 'node:assert/strict'
import {posted,services as sheet} from './stop-counts.mjs'
import {shift} from './through-harness.mjs'

// Use the actual district, including the road builder's poles, park and
// trees. A separate empty render scene keeps the 1,547 physical landing
// checks independent of how many rooms the GPU happens to retain.
await shift(async page=>{
 const all=process.argv.includes('--all')
 const result=await page.evaluate(async all=>{
   const {city,THREE:T}=waypoint
   const {lots,at}=await import('/src/borough/addresses.ts')
   const {Stroll}=await import('/src/borough/stroll.ts')
   const {bounds}=await import('/src/borough/streets.ts')
   const {services,alignment,dock,elevation}=await import('/src/manhattan/line.ts')
   const {choices,patterned}=await import('/src/manhattan/patterns.ts')
   const {BusPhysics}=await import('/src/bus/physics.ts')
   const {Book}=await import('/src/guide/directory.ts')
   const {accessible,excursions}=await import('/tests/borough-grid.mjs')
   city.start(2,0,375)
   const {col}=city.street.district
   const rows=[],faults=[]
   let trips,parkWalk
   for(const base of services)for(const pattern of choices){
     const line=patterned(base,pattern),route=alignment(line)
     const bus=new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},col)
     const d={bus,sky:0,line,coach:{people:[]},model:{doors:1},route,district:{scene:new T.Scene(),col},notice:()=>{}}
     const w=new Stroll(d)
     let berths=0,addresses=0
     const reachable=accessible([...col.all.filter(q=>!q.disabled),...w.platforms,...w.fixtures,...w.shoppers],bounds)
     for(const {id,entry:e} of lots){
       if(reachable(at(e,0,-.77)))addresses++
       else faults.push({code:line.code,pattern,id})
     }
     const offsets=[-4.75,-4,-3,-2,-1,-.5,0,.5,1,2,3,4,4.75]
     for(const [index,s] of route.stops.entries())for(const slide of offsets){
       const t=s+slide
       bus.place(t,dock(route,t))
       const pose=[bus.x,bus.z,bus.yaw]
       if(!w.start()||!w.canBoard)throw Error('Front step blocked at '+[line.code,pattern,index,slide])
       for(let j=0;j<72;j++)w.step(1/60,{forward:.87,right:.301},true,false)
       w.home()
       for(let j=0;j<1100&&w.returning;j++)w.step(1/60,{},true,false)
       if(!w.canBoard||w.returning||w.interact()!=='board')throw Error('Lost berth '+[line.code,pattern,index,slide])
       if(bus.x!==pose[0]||bus.z!==pose[1]||bus.yaw!==pose[2])throw Error('The coach moved')
       w.stop()
       berths++
     }
     rows.push({code:line.code,pattern,berths,addresses,stalls:w.fixtures.length,people:w.shoppers.length})
     if(line.code==='13L'&&pattern==='local'){
       d.index=0
       d.foot={walk:w}
       const selected=new Set([1,5,53,112,273,300,454,553,666,784,813,926,943,1280])
       const addresses=lots.filter(q=>all||q.entry.landmark||selected.has(q.id))
       trips=excursions(w,d,new Book(d),addresses,dock,at)
     }
     if(line.code==='13M'&&pattern==='local'){
       // Hopper Editions lies far past the end of this line. Include
       // the uninterrupted run along the park in both test modes.
       d.index=0
       d.foot={walk:w}
       parkWalk=excursions(w,d,new Book(d),[lots[1311]],dock,at)
     }
     w.dispose()
   }
   return {boxes:col.all.length,rows,faults,trips,parkWalk}
 },all)
 console.log(JSON.stringify(result))
 assert.ok(result.boxes>16000,'The district was missing everyday street furniture')
 assert.deepEqual(result.faults,[])
 assert.equal(result.rows.length,sheet.length)
 assert.equal(new Set(result.rows.map(row=>row.code+row.pattern)).size,sheet.length)
 for(const row of result.rows){
   assert.equal(row.berths,posted[row.code][row.pattern]*13)
   assert.equal(row.addresses,1341)
 }
 assert.ok(result.rows.every(r=>r.people>=260&&r.stalls>=920))
 assert.equal(result.trips.walks,all?1341:22)
 assert.equal(result.parkWalk.walks,1)
 assert.ok(result.parkWalk.longest>1500)
 assert.ok(result.trips.longest>300&&result.trips.total>(all?150000:2000))
},{viewport:{width:780,height:528}})
