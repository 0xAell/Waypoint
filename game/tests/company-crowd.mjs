import {bodyProfile} from './companySurfaces.mjs'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
  const {Company}=await server.ssrLoadModule('/src/company/company.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const {deck}=await server.ssrLoadModule('/src/bus/saloon.ts')
  const {SeatPose}=await server.ssrLoadModule('/src/bus/seatPose.ts')
  const plans=process.env.COMPANY_PATTERN?.split(',').map(Number)??[0,28,17,23,26,19,40,44,119,244]
  for(const pattern of plans)exercise(pattern)
  function exercise(pattern){
    const rear=pattern%3===2
    // Include the riders at the end of a very busy service without
    // increasing the number on a bench.
    const offset=Math.min(2,Math.floor(pattern/100))*36
    const tickets=Array.from({length:42+offset},(_,i)=>({from:0,to:3,style:2145+i+pattern*317,paid:true}))
    const aboard=tickets.slice(offset)
    const seats=aboard.map((_,i)=>{
      const opposite=(i%4<2?1:-1)*(i%2===pattern%2?.503:.944)
      const x=rear?(i%5-2)*.456:opposite
      const z=-1.991+Math.floor(i/(rear?5:4))*.806
      return {x,y:deck,z,taken:true,vip:false,narrow:false}
    })
    const co=new Company(tickets,seats)
    const players=[]
    const dt=1/30,point=new Vector3()
    const width=86,height=140,scale=95
    let rays=0,hits=0,mm=0,peak=0
    const previous=new Map()
    let outer={x:0},inner={x:1}
    const worst={}
    for(const [i,ticket] of aboard.entries()){
      const part=co.person(ticket)
      const {fig:f,performance:act}=tailor(part,!!process.env.COMPANY_WINTER)
      const seat=seats[i]
      f.sit=f.sitTarget=1
      f.focus=f.onboard=true
      f.seatSide=Math.sign(seat.x)
      f.root.position.set(seat.x,seat.y,seat.z)
      f.seatPose=new SeatPose()
      co.seat({ticket,rider:{fig:f,seat,state:'seated'},performance:act})
      const body=bodyProfile(f,seat,part.name,width,height,scale,rear)
      players.push({f,seat,body,name:part.name})
    }
    Object.assign(co.context,{quiet:true,position:'wheel'})
    for(let j=0;j<=273;j++){
      if(j===41)Object.assign(co.context,{position:'aisle',x:0,z:-2.35})
      if(j===116)Object.assign(co.context,{event:'whales',focus:{x:1.795,y:3.83,z:.362}})
      if(j===175)Object.assign(co.context,{event:'flood',focus:undefined,water:.155})
      if(j===227)Object.assign(co.context,{position:'wheel',event:'ordinary',water:0})
      co.step({gLong:j===208?-4:0,gLat:0},dt,dt*j,false)
      for(const {f,seat} of players){
        f.swayX=.076*Math.cos(j*.074)
        f.swayZ=-.072*Math.sin(j*.088)
        f.seatPose.follow(f,seat,dt,0)
        f.update(dt,j*dt)
        for(const arm of f.sleeves){
          const place=arm.elbow.getWorldPosition(point)
          if(j>20)peak=Math.max(peak,place.distanceTo(previous.get(arm))/dt)
          if(previous.has(arm))previous.get(arm).copy(place)
          else previous.set(arm,place.clone())
        }
      }
      if(j<26||j%13!==0)continue
      for(let i=0;i<players.length-1;i++){
        const left=players[i],right=players[i+1]
        if(left.seat.z!==right.seat.z||Math.abs(left.seat.x-right.seat.x)>.49)continue
        const plane=(left.seat.x+right.seat.x)*.5
        const direction=Math.sign(right.seat.x-left.seat.x)
        left.body.profile(direction,plane,j)
        right.body.profile(-direction,plane,j)
        for(let k=0;k<left.body.depth.length;k++){
          const overlap=left.body.depth[k]+right.body.depth[k]
          if(!Number.isFinite(overlap))continue
          rays++
          if(overlap<=0)continue
          hits++
          const value=Math.round(overlap*1000)
          const key=left.body.kind[k]+' / '+right.body.kind[k]
          mm=Math.max(mm,value)
          if(!worst[key]||value>worst[key].value)worst[key]={value,j,who:[left.name,right.name],seat:[left.seat.x,right.seat.x],
            y:+(.65+Math.floor(k/width)/scale).toFixed(2),z:+(.22-k%width/scale).toFixed(2)}
        }
      }
    }
    for(const {body} of players){
      if(body.outer.x>outer.x)outer=body.outer
      if(body.inner.x<inner.x)inner=body.inner
    }
    console.log('Seat layout',pattern,rays,'adjacent rays ·',hits,'overlap · deepest',mm,'mm · elbows',peak.toFixed(2),'m/s')
    if(process.env.COMPANY_DETAIL)console.log({outer,inner})
    if(process.env.COMPANY_DETAIL)console.log(worst)
    for(const {f} of players)f.dispose()
    assert.ok(rays>100000)
    assert.ok(peak<5.5,'A constrained sleeve jumped sides')
    assert.ok(outer.x<1.185,'A sleeve passed through a window')
    assert.ok(mm<4,'A seated passenger passed through a neighbour')
  }
}finally{await server.close()}
