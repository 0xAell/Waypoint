import assert from 'node:assert/strict'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
  const {Company}=await server.ssrLoadModule('/src/company/company.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const {deck,bench}=await server.ssrLoadModule('/src/bus/saloon.ts')
  const {SeatPose}=await server.ssrLoadModule('/src/bus/seatPose.ts')
  const tickets=Array.from({length:42},(_,i)=>({from:0,to:3,style:2145+i,paid:true}))
  const seats=[-.503,-.944,.944].map(x=>({x,y:deck,z:bench[2],taken:true,vip:true,narrow:false}))
  const co=new Company(tickets,seats)
  const cast=['Alma','Sid','Wes'].map((name,i)=>{
    const ticket=tickets.find(t=>co.person(t).name===name),part=co.person(ticket)
    const {fig:f,performance:act}=tailor(part)
    const seat=seats[i]
    f.root.position.set(seat.x,seat.y,seat.z)
    f.sit=f.sitTarget=1
    f.seatSide=Math.sign(seat.x)
    f.seatPose=new SeatPose()
    f.focus=f.onboard=true
    const member={ticket,rider:{fig:f,seat,state:'seated'},performance:act}
    co.seat(member)
    return {member,act,f,part,seat}
  })
  const [alma,sid]=cast
  const z=seats[0].z
  let time=0
  const tick=(seconds,patch={})=>{
    Object.assign(co.context,patch)
    const samples=[]
    for(let j=0;j<Math.round(seconds*60);j++){
      co.step({gLong:0,gLat:0},1/60,time+=1/60,false)
      for(const {f,seat} of cast){
        f.seatPose.follow(f,seat,1/60,0)
        f.update(1/60,time)
      }
      samples.push({yaw:alma.act.yaw,pitch:alma.act.pitch,street:sid.act.yaw})
    }
    return samples
  }
  tick(2)
  tick(alma.part.delay+2.43/alma.part.tempo,{position:'aisle',x:.08,y:2.047,z})
  assert.ok(alma.act.yaw>.45,'Alma looked into the aisle instead of checking the neighbour at her window')
  tick(5,{z:-3.87})
  const approaching=tick(.91,{x:0,z:z-.131})
  assert.ok(approaching.some(f=>f.yaw<-.48&&f.pitch>.074),'No upward glance at Evelyn approaching the seat')
  const pass=tick(9.5)
  assert.ok(pass.filter(f=>f.yaw<-.43&&f.pitch>.067).length<pass.length*.34,'A stranger stares up at a stationary driver indefinitely')
  assert.ok(co.greet(0,z))
  tick(1.27,{x:0,y:1.657,z:z-.13})
  assert.ok(alma.act.pitch<-.084,'A seated driver is being addressed at standing height')
  co.departing([sid.member])
  tick(2.2,{position:'wheel',x:-.52,y:1.932,z:-4.52})
  tick(alma.part.delay+1.91/alma.part.tempo,{position:'aisle',x:0,y:2.047,z:z-.311})
  assert.ok(alma.act.yaw<-.32,'Alma turned back to the same chair after Sid left it')
  tick(1,{position:'street',x:2.35,y:1.835,z:-4.49})
  tick(1.03,{x:-2.19,z:z-.302})
  assert.ok(alma.act.yaw>.57,'Rider still looking at the entrance after Evelyn passes outside the window')
  tick(.83,{quiet:true,x:-2.4,z})
  assert.ok(alma.act.yaw<.51,'Rider follows someone into an interior')
  const away=tick(4,{quiet:false,x:-14.2,z})
  assert.ok(away.every(f=>f.yaw<.65),'Rider follows a figure through the city from a block away')
  assert.equal(co.line,null)
  co.clear()
  for(const {f} of cast)f.dispose()
  console.log('Glance to a seated neighbour, a passing driver, a seated hello, a departing witness and a nearby sidewalk')
}finally{await server.close()}
