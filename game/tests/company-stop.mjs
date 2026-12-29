import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try {
  const {Company}=await server.ssrLoadModule('/src/company/company.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const {SeatPose}=await server.ssrLoadModule('/src/bus/seatPose.ts')
  const {bench,deck}=await server.ssrLoadModule('/src/bus/saloon.ts')
  const tickets=Array.from({length:42},(_,i)=>({from:0,to:3,style:4421+i,paid:true}))
  const seats=tickets.map((_,i)=>({x:i%2?-.944:.944,y:deck,z:bench[1+i%8],taken:true,vip:false,narrow:false}))
  const co=new Company(tickets,seats)
  const people=tickets.map((ticket,i)=>{
    const part=co.person(ticket)
    const {fig,performance}=tailor(part)
    const seat=seats[i]
    fig.root.position.set(seat.x,seat.y,seat.z)
    fig.onboard=fig.focus=true
    fig.sit=fig.sitTarget=1
    fig.seatSide=Math.sign(seat.x)
    fig.seatPose=new SeatPose()
    const exit={x:1.24,z:seat.z< -1.6?-4.45:0}
    const member={ticket,rider:{fig,seat,state:'seated'},performance,exit}
    co.seat(member)
    return {member,part,fig,act:performance,seat,look:0,sleep:0}
  })
  Object.assign(co.context,{position:'wheel',quiet:true})
  const dt=1/30
  const axis=new Vector3()
  let t=0,fold=0
  const coffee=new Set(),watches=new Set()
  const tick=(s,arrival)=>{
    for(let i=0;i<Math.round(s/dt);i++){
      co.step({gLong:0,gLat:0},dt,t+=dt,false,arrival)
      for(const p of people){
        const {fig,act,seat}=p
        fig.seatPose.follow(fig,seat,dt)
        fig.update(dt,t)
        if(arrival===3){
          p.look=Math.min(p.look,act.yaw)
          if(p.look<-.54)p.first??=t
          for(const arm of fig.sleeves)fold=Math.min(fold,axis.set(0,1,0).applyQuaternion(arm.wrist.quaternion).y)
        }
        if(arrival===2)p.sleep=Math.max(p.sleep,act.lids)
        if(co.context.event==='future'&&arrival===2){
          if(p.part.activity==='cup'&&fig.extras.item.position.y>.52)coffee.add(p)
          if(p.part.activity==='watch'&&act.pitch<-.35&&fig.extras.dial.getWorldPosition(axis).y>1.392)watches.add(p)
        }
      }
    }
  }
  tick(9.4,2)
  assert.ok(!co.responses.some(r=>r.door),'Passengers gathered their things one stop too early')
  assert.ok(people.some(p=>p.sleep>.9),'The sleep check needs a sleeping passenger')
  tick(6,3)
  const saw=people.filter(p=>p.look<-.54)
  assert.equal(saw.length,people.length,'Some alighting riders never checked the curb')
  const turns=saw.map(p=>p.first).sort((a,b)=>a-b)
  assert.ok(turns.at(-4)-turns[3]>1.63,'The whole bus turned to look at the same instant')
  const awake=people.filter(p=>p.part.activity==='nap'&&p.sleep>.9)
  assert.ok(awake.every(p=>p.act.lids<.33),'A sleeper missed a stop')
  const items=people.filter(p=>p.fig.extras.item)
  for(const {part,fig} of items)assert.ok(fig.extras.item.position.z>-.313,part.name+' left an object out on the lap')
  assert.ok(fold>=0,'An alighting passenger folded a wrist against a sleeve')
  const front=co.responses.filter(r=>r.door?.z<0)
  assert.equal(front.length,seats.filter(s=>s.z< -1.6).length,'Riders looked toward the wrong exit')
  const alighting=people.slice(0,3)
  co.departing(alighting.map(p=>p.member))
  tick(1)
  assert.equal(co.responses.filter(r=>r.door).length,3,'Riders waiting for a turn at the door forgot their exit')
  co.missed(3)
  tick(.2)
  assert.ok(co.responses.slice(3).every(r=>r.event==='miss'&&!r.door),'A missed stop left a false departure cue')
  // A ride through a different century still has a timetable. Once
  // the first surprise wears off, people drink, check the time and
  // gather their things at the same stop as on any other night.
  co.clear()
  for(const p of people)co.seat(p.member)
  co.context.event='future'
  tick(39,2)
  for(const p of people)p.look=0
  tick(7,3)
  assert.ok(items.every(p=>p.fig.extras.item.position.z>-.313),'A detour made everyone forget their belongings')
  assert.equal(people.filter(p=>p.look<-.54).length,people.length,'A departing passenger missed the curb on a detour')
  assert.ok(coffee.size>=2&&watches.size>=3,'Everyday activities stopped for an entire visit')
  for(const {fig} of people)fig.dispose()
  console.log(saw.length,'curb checks ·',awake.length,'sleepers up ·',items.length,'items gathered · both doors ·',coffee.size,'drinks and',watches.size,'watches on a detour')
} finally {await server.close()}
