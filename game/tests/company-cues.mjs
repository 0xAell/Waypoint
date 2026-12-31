import assert from 'node:assert/strict'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try {
  const {Company}=await server.ssrLoadModule('/src/company/company.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const {SeatPose}=await server.ssrLoadModule('/src/bus/seatPose.ts')
  const {bench,deck}=await server.ssrLoadModule('/src/bus/saloon.ts')
  const tickets=Array.from({length:8},(_,i)=>({from:0,to:3,style:1438+i,paid:true}))
  const seats=tickets.map((_,i)=>({x:i%2===0?-.503:.503,y:deck,z:bench[Math.floor(i/2)+2],taken:true,vip:true,narrow:false}))
  const company=new Company(tickets,seats)
  const members=tickets.map((ticket,i)=>{
    const {fig,performance}=tailor(company.person(ticket))
    const seat=seats[i]
    fig.root.position.set(seat.x,seat.y,seat.z)
    fig.onboard=true
    fig.sit=fig.sitTarget=1
    fig.seatSide=Math.sign(seat.x)
    fig.seatPose=new SeatPose()
    return {ticket,rider:{fig,seat,state:'seated'},performance}
  })
  const set=(group,restored=false)=>{
    company.clear()
    company.context={position:'wheel'}
    for(const m of group){m.rider.state='seated';company.seat(m,restored)}
  }
  const front=members.slice(0,2),next=members.slice(2,4)
  const step=1/30
  let clock=0,lines=[]
  const run=(seconds,c={},open=false,b={gLong:0,gLat:0})=>{
    Object.assign(company.context,c)
    for(let j=0;j<Math.round(seconds/step);j++){
      company.step(b,step,clock+=step,open)
      const line=company.line
      if(line&&line.elapsed===0)lines.push({key:line.key,topic:line.topic,time:clock})
      for(const m of members){
        if(m.rider.state!=='seated')continue
        const {fig:f,seat}=m.rider
        f.seatPose.follow(f,seat,step,0)
        f.update(step,clock)
      }
    }
    return lines
  }
  const aisle={position:'aisle',x:0,z:seats[0].z}
  const wheel={position:'wheel',x:-.47,z:-4.43}
  const find=i=>company.responses.find(r=>r.id===company.person(tickets[i]).id)
  // A passenger sitting across the aisle should not answer instead.
  set(front)
  run(.15,{...aisle,yaw:-Math.PI/2,quiet:true})
  assert.equal(company.near(0,aisle.z).id,find(1).id,'Facing right selected the rider behind me')
  assert.ok(company.greet(0,aisle.z))
  assert.equal(find(1).event,'greet')
  assert.equal(company.greet(0,aisle.z),false)
  run(.3,{yaw:Math.PI/2})
  assert.equal(company.near(0,aisle.z).id,find(0).id)
  assert.ok(company.greet(0,aisle.z))
  assert.equal(company.near(0,99),undefined)
  run(5,{position:'street'})
  assert.ok(company.responses.every(r=>r.event==='outside'))
  run(.1,aisle)
  assert.ok(company.responses.every(r=>r.event==='reboard'))
  run(.2,wheel)
  assert.ok(company.responses.every(r=>r.event==='return'))
  run(38)
  assert.deepEqual(lines,[],'An inaudible handoff replayed after a quiet period')
  // A finger on the left can single out a person across the aisle even
  // when the head is still facing right. Invalid picks must not fall back.
  set(front)
  run(.28,{...aisle,yaw:-Math.PI/2,quiet:true})
  assert.equal(company.greet(0,aisle.z,tickets[5]),false)
  assert.equal(company.greet(0,aisle.z-2.12,tickets[0]),false)
  assert.ok(company.greet(0,aisle.z,tickets[0]))
  assert.equal(find(0).event,'greet')
  assert.notEqual(find(1).event,'greet')
  company.departing(front)
  assert.equal(company.greet(0,aisle.z,tickets[1]),false)
  // Taking the wheel back at once must cancel an unsaid reaction. It
  // should leave room for an actual handoff seconds later.
  set(front)
  run(.23,aisle)
  run(1.5,wheel)
  assert.deepEqual(lines,[],'Too early to welcome someone back')
  run(4,aisle)
  assert.equal(lines[0]?.topic,'handover')
  assert.ok(!lines[0].key.endsWith('2'))
  run(5,wheel,true)
  run(13,{},true)
  run(4,aisle,true)
  assert.ok(company.responses.every(q=>q.event==='again'))
  assert.equal(lines.filter(l=>l.topic==='handover').length,2)
  assert.ok(lines.filter(l=>l.topic==='handover')[1].key.endsWith('2'))
  run(17,wheel,true)
  company.departing(front)
  for(const m of front)m.rider.state='leaving'
  for(const m of next)company.seat(m)
  run(3,aisle,true)
  assert.ok(company.responses.every(q=>q.event==='handover'))
  assert.equal(lines.at(-1).topic,'handover')
  assert.ok(!lines.at(-1).key.endsWith('2'),'New passengers remembered a handoff they never saw')
  set(front)
  lines=[]
  run(.55,{favor:tickets[1],asked:true})
  assert.equal(find(1).event,'asked')
  assert.equal(find(0).event,'idle')
  run(2,{helped:true})
  assert.equal(find(1).event,'thanks')
  assert.equal(lines[0].topic,'thanks')
  set(front,true)
  lines=[]
  run(6,{favor:tickets[1],asked:true,helped:true})
  assert.equal(find(1).event,'idle')
  assert.deepEqual(lines,[],'A restored favor earned a duplicate thank-you')
  set(front)
  lines=[]
  run(8,wheel,true,{gLong:-4.1,gLat:0})
  assert.equal(find(1).event,'rough')
  assert.ok(find(1).time>7,'One continuous stop launched multiple jolts')
  run(.2,wheel)
  run(.1,{},true,{gLong:0,gLat:3.4})
  assert.ok(find(0).time<.15,'A distinct swerve was not noticed')
  set(front)
  lines=[]
  run(.2,{...aisle,blocked:true,event:'whales'})
  assert.ok(company.responses.every(q=>q.event==='handover'),'A simultaneous event hid the takeover')
  run(1,{blocked:false})
  assert.equal(lines[0]?.topic,'handover')
  for(const m of members)m.rider.fig.dispose()
  console.log('Aisle facing, silence, repeat and first relief, favor restore, cornering and competing cues passed')
} finally {await server.close()}
