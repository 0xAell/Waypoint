import assert from 'node:assert/strict'
import {Matrix4,Vector3} from 'three'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
  const {cast}=await server.ssrLoadModule('/src/company/casting.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const {SeatPose}=await server.ssrLoadModule('/src/bus/seatPose.ts')
  const {deck,bench}=await server.ssrLoadModule('/src/bus/saloon.ts')
  const tickets=Array.from({length:114},(_,i)=>({from:0,to:3,style:2145+i,paid:true}))

  const {action}=await server.ssrLoadModule('/src/company/reactions.ts')
  const v=new Vector3(),dt=1/30
  const events=['idle','handover','greet','again','outside','reboard','rough','whales','repair','boat','land','future','idle']
  const worst={}
  for(const part of cast(tickets).values()){
    const {fig:f,performance:act}=tailor(part)
    for(const sign of [-1,1]){
      const seat={x:sign*.944,z:bench[2],y:deck,narrow:false,vip:true,taken:true}
      const q={x:seat.x,y:1.78,z:seat.z,gesture:part.handover.hand,event:'idle',time:0}
      f.sit=f.sitTarget=1
      f.onboard=f.focus=true
      f.root.position.set(seat.x,seat.y,seat.z)
      f.seatSide=sign
      f.seatPose=new SeatPose()
      const context={position:'wheel'}
      const past=new Map()
      const gauge=(joint,angle,j,arm)=>{
        if(worst[joint]?.angle>=angle)return
        worst[joint]={angle,who:part.name,seat:sign,hand:arm.side,j,event:q.event,gesture:q.gesture}
      }
      for(let j=0;j<events.length*112;j++){
        if(j%112===0){
          q.event=events[j/112]
          q.gesture=action(part,q.event)[0]
          q.time=0
          context.position=q.event==='idle'?'wheel':q.event==='outside'?'street':'aisle'
          context.x=q.event==='outside'?2.5:.03
          context.z=q.event==='outside'?-4.4:-2.16
          context.event=j<7*112||q.event==='idle'?'ordinary':q.event
          context.focus=context.event==='whales'?{x:5*Math.sin(j/30),y:3,z:1.21}:undefined
        }
        act.step(f,q,undefined,context,dt,j*dt,null)
        q.time+=dt
        f.swayZ=-.076*Math.sin(j*.044)
        f.swayX=.058*Math.sin(j*.052)
        f.seatPose.share(sign>0,sign<0,dt)
        f.seatPose.follow(f,seat,dt)
        f.update(dt,j*dt)
        if(j<15)continue
        for(const arm of f.sleeves){
          const angle=Math.acos(Math.min(1,Math.max(-1,v.set(0,1,0).applyQuaternion(arm.wrist.quaternion).y)))*180/Math.PI
          const elbow=Math.acos(Math.min(1,Math.max(-1,v.set(0,1,0).applyQuaternion(arm.elbow.quaternion).y)))*180/Math.PI
          gauge('wrist',angle,j,arm)
          gauge('elbow',elbow,j,arm)
          const last=past.get(arm)
          if(last)gauge('turn',arm.wrist.quaternion.angleTo(last)/dt,j,arm)
          past.set(arm,arm.wrist.quaternion.clone())
        }
      }
    }
    f.dispose()
  }
  if(process.env.COMPANY_DETAIL)console.log(worst)
  console.log('Peak wrist',worst.wrist.angle.toFixed(2),'degrees · elbow',worst.elbow.angle.toFixed(2),'degrees · turn',worst.turn.angle.toFixed(2),'rad/s')
  assert.ok(worst.wrist.angle<90,'Wrist folded against a sleeve on '+worst.wrist.who)
  assert.ok(worst.elbow.angle<155,'Forearm folded against a shoulder on '+worst.elbow.who)
  assert.ok(worst.turn.angle<22,'Abrupt wrist turn on '+worst.turn.who)
}finally{await server.close()}
