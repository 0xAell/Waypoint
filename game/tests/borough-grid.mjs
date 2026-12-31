// Rasterise oriented collision walls with a 35 cm pedestrian margin, then
// flood from Fifth Avenue. Adjacent spans are visited once per scan line.
export function accessible(boxes,{west,north,east,south}){
 const scale=4,xmin=west,zmin=north,w=(east-xmin)*scale,h=(south-zmin)*scale
 const field=new Uint8Array(w*h)
 const grid=({x,z})=>Math.round((x-xmin)*scale)+w*Math.round((z-zmin)*scale)
 for(const {x,z,yaw,hx,hz} of boxes){
   const s=Math.sin(yaw),c=Math.cos(yaw)
   const dx=(hx+.38)*Math.abs(c)+(hz+.38)*Math.abs(s)
   const dz=(hx+.38)*Math.abs(s)+(hz+.38)*Math.abs(c)
   for(let i=Math.max(1,Math.ceil((x-dx-xmin)*scale));i<w-1&&i<=(x+dx-xmin)*scale;i++)
     for(let j=Math.max(1,Math.ceil((z-dz-zmin)*scale));j<h-1&&j<=(z+dz-zmin)*scale;j++){
       const u=i/scale+xmin-x,v=j/scale+zmin-z
       if(Math.abs(c*u-s*v)<hx+.35&&Math.abs(s*u+c*v)<hz+.35)field[i+j*w]=1
     }
 }
 for(let i=0;i<w;i++)field[i]=field[i+(h-1)*w]=1
 for(let i=0;i<h;i++)field[i*w]=field[i*w+w-1]=1
 const queue=[grid({x:0,z:-900})]
 while(queue.length){
   let a=queue.pop()
   if(field[a])continue
   while(!field[a-1])a--
   let up=false,down=false
   while(!field[a]){
     field[a]=2
     const u=!field[a-w],d=!field[a+w]
     if(u&&!up)queue.push(a-w)
     if(d&&!down)queue.push(a+w)
     up=u;down=d;a++
   }
 }
 return point=>field[grid(point)]===2
}

// A synthetic stand immediately outside each address isolates the crossing.
// A few such poses put the sill itself through a service shelter. In those
// cases shift the stand to the inside of the bench, still outside the shop.
// Actual route berths are checked independently by borough-access.
export function approach(walk,bus,e,range=.93){
  // If all three centred stands put a folded leaf through the
  // shelter post, pull forward or back by one short step.
  for(const [offset,shift] of [[range,0],[.49,0],[1.18,0],[range,.36],[range,-.36]]){
    bus.x=bus.z=0
    bus.yaw=e.yaw+Math.PI/2
    const out=bus.toWorld(2.21,0,-4.38-shift)
    bus.x=e.x+offset*e.nx-out.x;bus.z=e.z+offset*e.nz-out.z
    if(walk.start())return
  }
  throw Error('No unobstructed landing outside '+e.name)
}

// Replay the turn points in the pocket guide. This is test input for a
// static city, with the full street layout but no moving traffic. In play
// the driver chooses when and where it is safe to cross.
export function excursions(w,d,book,addresses,dock,at){
 const {bus,route}=d
 const dt=1/24
 let longest=0,walks=0,total=0,ticks=0
 const step=controls=>{
   const x=w.x,y=w.y,z=w.z
   w.step(dt,controls,true,true)
   ticks++
   if(Math.hypot(w.x-x,w.z-z)>4.5*dt||Math.abs(w.y-y)>4.92*dt)
     throw Error('Unsteady step near '+[x,z])
 }
 for(const {entry:e} of addresses){
   const i=book.preview(e).call
   const s=route.stops[i%route.stops.length]
   bus.place(s,dock(route,s))
   if(!w.start())throw Error('No landing from stop '+i)
   const path=book.preview(e)
   if(!path.steps.length)throw Error('No itinerary to '+e.name)
   for(const p of [...path.steps,at(e,0,-.8)]){
     // Some directions follow the park for over 800 m without a
     // turn. Keep the timeout proportional to the distance to travel.
     const budget=120+Math.hypot(w.x-p.x,w.z-p.z)/(2*dt)
     let slow=0
     for(let j=0;;j++){
       const len=Math.hypot(w.x-p.x,w.z-p.z)
       if(len<.038)break
       const turn=w.yaw-Math.atan2(w.x-p.x,w.z-p.z)
       const x=w.x,z=w.z
       step({turn,forward:Math.min(1,len/(4.36*dt)),run:true})
       slow=Math.hypot(w.x-x,w.z-z)<.007?slow+1:0
       if(slow>6||j>budget)throw Error('Blocked on the way to '+e.name+' at '+[x,z])
     }
   }
   step({turn:w.yaw-e.yaw})
   if(w.interact()!=='use')throw Error('Missed the doorway at '+e.name)
   for(let j=0;j<96&&!w.inside;j++)step({})
   if(!w.inside||w.current!==e)throw Error('Did not enter '+e.name)
   for(let j=0;j<48;j++)step({})
   w.home()
   for(let j=0;j<2400+path.distance/(2*dt)&&w.returning;j++)step({})
   if(w.returning||!w.canBoard||w.interact()!=='board')throw Error('Lost route back from '+e.name)
   w.stop()
   walks++
   total+=path.distance
   longest=Math.max(longest,path.distance)
 }
 return {walks,ticks,longest,total}
}
