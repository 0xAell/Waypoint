import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
  const {cast}=await server.ssrLoadModule('/src/company/casting.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const {SeatPose}=await server.ssrLoadModule('/src/bus/seatPose.ts')
  const {deck,bench}=await server.ssrLoadModule('/src/bus/saloon.ts')
  const tickets=Array.from({length:114},(_,i)=>({from:0,to:3,style:2145+i,paid:true}))
  const seen=new Vector3(),eye=new Vector3(),front=new Vector3(),up=new Vector3()
  const at=new Vector3(),base=new Vector3(),dt=1/30
  let cases=0,readable=0,checks=0,error=0
  const lost=[]
  for(const part of cast(tickets).values()){
    if(part.activity!=='watch')continue
    const {fig:f,performance:act}=tailor(part)
    const {dial,hour,minute,second}=f.extras
    assert.ok(dial)
    for(const sign of [-1,1]){
      const seat={x:sign*.944,z:bench[2],y:deck,narrow:false,vip:true,taken:true}
      const q={x:seat.x,y:1.78,z:seat.z,gesture:part.handover.hand,event:'idle',time:0}
      f.sit=f.sitTarget=1
      f.onboard=f.focus=true
      f.root.position.set(seat.x,seat.y,seat.z)
      f.seatSide=sign
      f.seatPose=new SeatPose()
      const context={position:'wheel'}
      let best=-1,sky=-1,glance=1,see=0
      for(let j=0;j<960;j++){
        const t=j*dt
        context.clock=(sign===1?86397:39175)+t
        if(j===772){
          q.event='handover'
          q.time=0
          Object.assign(context,{position:'aisle',x:.032,z:-3.21})
        }
        act.step(f,q,undefined,context,dt,t,null)
        q.time+=dt
        f.swayZ=.046*Math.sin(t*2.276)
        f.seatPose.follow(f,seat,dt)
        f.update(dt,t)
        f.root.updateMatrixWorld(true)
        for(const [hand,period] of [[hour,43200],[minute,3600],[second,60]]){
          const expected=(period===60?Math.floor(context.clock):context.clock)*Math.PI*2/period
          const difference=hand?hand.rotation.z-expected:Infinity
          error=Math.max(error,Math.abs(Math.atan2(Math.sin(difference),Math.cos(difference))))
          checks++
        }
        dial.getWorldPosition(at)
        f.hips.getWorldPosition(base)
        if(at.y-base.y<.216)continue
        eye.set(0,.013,-.16).applyMatrix4(f.head.matrixWorld)
        seen.copy(eye).sub(at).normalize()
        front.set(0,0,-1).transformDirection(dial.matrixWorld)
        up.set(0,1,0).transformDirection(dial.matrixWorld)
        const angle=seen.dot(front)
        best=Math.max(best,angle)
        sky=Math.max(sky,up.y)
        glance=Math.min(glance,act.pitch)
        if(angle>.68&&up.y>.21&&act.pitch<-.343)see++
      }
      cases++
      if(process.env.COMPANY_DETAIL)console.log(part.name,sign,best.toFixed(2),sky.toFixed(2),glance.toFixed(2),see)
      if(see>14)readable++
    }
    // Sid and Jack do a quick check and then acknowledge the conductor.
    // Compare against the same passenger reading the dial without the nod.
    for(const event of ['handover','again']){
      const action=part[event]
      if(action.hand!=='watch'||action.then!=='nod')continue
      const plain=tailor({...part,[event]:{...action,then:'still'}})
      const seat={x:.944,z:bench[2],y:deck,narrow:false,vip:true,taken:true}
      const q={x:seat.x,y:1.78,z:seat.z,gesture:'watch',event,time:0}
      const context={position:'aisle',x:.032,z:-3.21}
      let travel=0,held=0
      for(let j=0;j<190;j++){
        const t=j*dt
        q.time=t
        for(const [actor,performance] of [[f,act],[plain.fig,plain.performance]]){
          actor.sit=actor.sitTarget=actor.seatSide=1
          actor.onboard=actor.focus=true
          actor.root.position.set(seat.x,seat.y,seat.z)
          actor.seatPose??=new SeatPose()
          performance.step(actor,q,undefined,context,dt,t,null)
          actor.seatPose.follow(actor,seat,dt)
          actor.update(dt,t)
        }
        const age=(q.time-part.delay)*part.tempo
        if(age>(event==='again'?.87:1.4))travel=Math.max(travel,plain.performance.pitch-act.pitch)
        if(age<.45||act.pitch>-.32)continue
        dial.getWorldPosition(at)
        f.hips.getWorldPosition(base)
        if(at.y-base.y>.216)held++
      }
      if(travel<.054||held<6)lost.push({name:part.name,event,travel,held})
      plain.fig.dispose()
    }
    f.dispose()
  }
  console.log(cases,'watch checks ·',readable,'raised and readable ·',checks,'hands at duty time')
  assert.ok(error<1e-6,'The watch is stuck or shows the wrong duty time')
  assert.ok(cases>5&&readable===cases,'A raised watch could not be read from its owner’s seat')
  assert.deepEqual(lost,[],'Checking the hour and nodding must both be visible')
}finally{await server.close()}
