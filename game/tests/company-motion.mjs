import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Vector3} from 'three'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try {
  const {cast}=await server.ssrLoadModule('/src/company/casting.ts')
  const {action}=await server.ssrLoadModule('/src/company/reactions.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const {SeatPose}=await server.ssrLoadModule('/src/bus/seatPose.ts')
  const {bench,deck}=await server.ssrLoadModule('/src/bus/saloon.ts')
  const tickets=Array.from({length:114},(_,i)=>({from:0,to:3,style:2145+i,paid:true}))
  const people=cast(tickets),stats={},peaks=[]
  const dt=1/60
  for(const person of people.values()){
    const {fig:f,performance:act}=tailor(person)
    const previous=new Map()
    const sign=person.id%2?1:-1
    const seat={x:sign*.944,y:deck,z:bench[2],taken:true,vip:true,narrow:false}
    const q={id:person.id,name:person.name,x:seat.x,y:1.78,z:seat.z,gesture:person.handover.hand,reaction:'',event:'idle',time:0}
    f.root.position.set(seat.x,seat.y,seat.z)
    f.seatPose=new SeatPose()
    f.onboard=true
    f.sit=f.sitTarget=1
    f.seatSide=sign
    const context={position:'wheel'}
    const change=(event,gesture)=>{q.event=event;q.gesture=gesture;q.time=0}
    for(let j=0;j<658;j++){
      if(j===61){change('handover',person.handover.hand);context.position='aisle';context.x=0;context.z=-2.15}
      if(j===171)change('greet','wave')
      if(j===224)change('rough','brace')
      if(j===279){change('flood','lift');context.event='flood';context.water=.149}
      if(j===382){change('return',action(person,'return')[0]);context.event='ordinary';context.water=0}
      if(j===421)change('again',action(person,'again')[0])
      act.step(f,q,undefined,context,dt,dt*j,null)
      q.time+=dt
      f.seatPose.follow(f,seat,dt,0)
      f.update(dt,dt*j)
      f.root.updateMatrixWorld(true)
      const record=(name,bone)=>{
        if(!bone)return
        const loc=new Vector3().setFromMatrixPosition(bone.matrixWorld)
        const prev=previous.get(bone)
        if(prev&&j>34){
          const speed=prev.distanceTo(loc)/dt
          if(speed>(stats[name]?.speed??0))stats[name]={name:person.name,event:q.event,j,speed:+speed.toFixed(3)}
          if(speed>6)peaks.push([person.name,name,j,+speed.toFixed(2),q.event])
        }
        previous.set(bone,loc)
      }
      for(const arm of f.sleeves){
        record('elbow',arm.elbow)
        record('wrist',arm.wrist)
      }
      record('head',f.head)
      record('item',f.extras.item)
      record('pencil',f.extras.pencil)
    }
    f.dispose()
  }
  console.log('Fastest contacts in m/s',stats)
  if(process.env.COMPANY_DETAIL)console.log(peaks.slice(0,40),peaks.length)
  assert.ok(stats.wrist.speed<5.5,'Sudden jump at the wrist')
  assert.ok(stats.elbow.speed<5.5,'Sudden jump at the elbow')
  assert.ok(stats.item.speed<2.7,'An object snapped into place')
} finally {await server.close()}
