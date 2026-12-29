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
  let count=0,contacts=0,interrupted=0,level=1,worst=0,peak=0
  const dt=1/60,hole=new Vector3(),lip=new Vector3(),up=new Vector3(),here=new Vector3()
  for(const part of cast(tickets).values()){
    if(part.activity!=='cup')continue
    for(const x of [-.944,.944,-.503,.503]){
      const {fig:f,performance:act}=tailor(part)
      const cup=f.extras.item
      const seat={x,z:bench[2],y:deck,narrow:false,vip:true,taken:true}
      const q={x,y:1.78,z:seat.z,gesture:part.handover.hand,event:'idle',time:0}
      f.sit=f.sitTarget=1
      f.onboard=f.focus=true
      f.root.position.set(seat.x,seat.y,seat.z)
      f.seatSide=Math.sign(x)
      f.seatPose=new SeatPose()
      const context={position:'wheel'}
      const past=new Map()
      let total=0,first=1,release=0,closest=1
      for(let j=0;j<548;j++){
        const t=(56-f.seed*3.8)/part.tempo+j*dt
        const phase=(t*part.tempo+f.seed*3.8)%24
        // In the aisle seats, interrupt the sip halfway through.
        if(Math.abs(x)<.6&&phase>11.82&&q.event==='idle'){
          q.event='handover'
          q.time=0
          Object.assign(context,{position:'aisle',x:.05,z:-3.217})
        }
        act.step(f,q,undefined,context,dt,t,null)
        q.time+=dt
        f.swayZ=.083*Math.sin(t*2.691)
        f.swayX=-.096*Math.cos(t*2.67)
        f.seatPose.share(x>.7||x<0&&x>-.7,x<-.7||x>0&&x<.7,dt)
        f.seatPose.follow(f,seat,dt)
        f.update(dt,t)
        f.root.updateMatrixWorld(true)
        if(j<40)continue
        hole.set(0,.083,.035).applyMatrix4(cup.matrixWorld)
        lip.set(0,-.085,-.189).applyMatrix4(f.head.matrixWorld)
        const gap=hole.distanceTo(lip)
        if(q.event==='idle'){
          closest=Math.min(closest,gap)
          if(gap<.005)total++
        }else{
          if(q.time<.1)first=Math.min(first,gap)
          if(q.time>.82)release=Math.max(release,gap)
        }
        if(phase>16||phase<9.14){
          const tilt=up.set(0,1,0).transformDirection(cup.matrixWorld).y
          level=Math.min(level,tilt)
        }
        for(const bone of [cup,...f.sleeves.flatMap(a=>[a.wrist,a.elbow])]){
          bone.getWorldPosition(here)
          const last=past.get(bone)
          if(last)peak=Math.max(peak,here.distanceTo(last)/dt)
          past.set(bone,here.clone())
        }
      }
      if(Math.abs(x)<.6){
        if(first<.005&&release>.126)interrupted++
      }else{
        if(total>=21)count++
        worst=Math.max(worst,closest)
      }
      if(process.env.COMPANY_DETAIL)console.log(part.name,x,total,'contact frames',Math.round(1000*closest),'mm · interruption',Math.round(first*1000),Math.round(release*1000))
      contacts+=total
      f.dispose()
    }
  }
  console.log(count,'sips ·',contacts,'contacts · largest gap',Math.round(worst*1000),'mm ·',interrupted,'interrupted · upright',level.toFixed(3),'· peak',peak.toFixed(2),'m/s')
  assert.equal(count,18,'The sip never reached the lip')
  assert.equal(interrupted,18,'The hot cup stayed at the face through a handover')
  assert.ok(level>.988,'A cup tipped while held low')
  assert.ok(peak<5.5,'A hand snapped away from the cup')
}finally{await server.close()}
