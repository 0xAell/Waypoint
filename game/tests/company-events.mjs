import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try {
  const {Company}=await server.ssrLoadModule('/src/company/company.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const {SeatPose}=await server.ssrLoadModule('/src/bus/seatPose.ts')
  const {bench,deck}=await server.ssrLoadModule('/src/bus/saloon.ts')
  const tickets=Array.from({length:114},(_,i)=>({from:0,to:3,style:2145+i,paid:true}))
  const seats=tickets.map((_,i)=>({x:i%2===0?-.503:.503,y:deck,z:bench[2],taken:true,vip:true,narrow:false}))
  const co=new Company(tickets,seats)
  const people=tickets.map((ticket,i)=>{
    const {fig,performance}=tailor(co.person(ticket))
    const seat=seats[i]
    fig.root.position.set(seat.x,seat.y,seat.z)
    fig.onboard=true
    fig.sit=fig.sitTarget=1
    fig.seatSide=Math.sign(seat.x)
    fig.seatPose=new SeatPose()
    const member={ticket,rider:{fig,seat,state:'seated'},performance}
    co.seat(member)
    return {name:co.person(ticket).name,f:fig,act:performance,seat}
  })
  let time=0
  const tick=(seconds,changes)=>{
    Object.assign(co.context,changes)
    for(let j=0;j<Math.round(seconds*30);j++){
      co.step({gLong:0,gLat:0},1/30,time+=1/30,false)
      assert.equal(co.line,null)
      for(const {f,seat} of people){
        f.seatPose.follow(f,seat,1/30,0)
        f.update(1/30,time)
      }
    }
  }
  const count=predicate=>people.filter(predicate).length
  const gestures=()=>new Set(co.responses.map(q=>q.gesture)).size
  tick(1.8,{quiet:true,position:'wheel'})
  tick(2,{event:'whales',focus:{x:-2.14,y:3.22,z:-2.35}})
  assert.ok(count(p=>p.act.yaw>.28&&p.act.pitch>.133)>98,'Whale off the left side unnoticed')
  tick(1,{focus:{x:2.14,y:3.22,z:-2.35}})
  assert.ok(count(p=>p.act.yaw<-.28)>98,'Passengers did not follow an overhead crossing')
  tick(3)
  assert.ok(count(p=>p.act.yaw<-.25)>60,'Everyone forgot the animal mid-flight')
  tick(.7,{focus:{x:.944,y:3.22,z:2.35}})
  const crossing=people.map(p=>p.act.yaw)
  tick(.6,{focus:{x:-.12,y:3.22,z:2.35}})
  assert.ok(count(p=>p.act.yaw<-.25)>81,'Heads snapped across the aisle while the whale passed directly behind')
  for(let i=0;i<23;i++){
    const previous=people.map(p=>p.act.yaw)
    tick(1/30,{focus:{x:-3.1,y:3.22,z:.866}})
    assert.ok(people.every((p,j)=>Math.abs(previous[j]-p.act.yaw)<.169),'Neck turned too abruptly as the whale emerged')
  }
  assert.ok(people.filter(({act},i)=>crossing[i]<0&&act.yaw>.17).length>28,'Heads never turned back to the window')
  tick(1,{focus:undefined,event:'ordinary'})
  const loc=b=>b.getWorldPosition(new Vector3())
  const feet=()=>people.map(({f})=>f.legs.map(l=>loc(l.shoe).y))
  const dry=feet()
  tick(2.6,{event:'flood',water:.16})
  assert.ok(gestures()>=5,'Every passenger uses the same flood pose')
  const wet=feet()
  for(const [i,{f,name}] of people.entries()){
    for(const side of [0,1]){
      const d=wet[i][side]-dry[i][side]
      assert.ok(d>.026&&d<.163,name+' did not protect a shoe '+d)
      const z=loc(f.legs[side].shoe).z
      assert.ok(z>seats[i].z-.51&&z<seats[i].z-.1,name+' put a foot through a seat')
    }
  }
  tick(5.4,{event:'boat',water:.131})
  assert.ok(feet().every(([y],i)=>y-dry[i][0]>.025),'A foot came down mid-voyage')
  for(const {name,f} of people)if(f.extras.item){
    assert.ok(loc(f.extras.item).y>1.266,name+' lowered a fragile object while afloat')
  }
  tick(2.7,{event:'land',water:0})
  assert.ok(feet().every(([y],i)=>Math.abs(y-dry[i][0])<.021),'Passengers still had their feet up on dry land')
  for(const event of ['break','repair','past','future','snow','space']){
    tick(1.7,{event})
    assert.ok(co.responses.every(r=>r.event===event))
    assert.ok(gestures()>=4,'Uniform gesture at '+event)
    assert.ok(people.every(p=>Number.isFinite(p.act.yaw+p.act.pitch+p.act.smile)))
  }
  tick(2,{event:'ordinary',position:'aisle',x:0,z:-3})
  const first=co.responses.map(q=>q.reaction)
  tick(2,{position:'wheel'})
  tick(1.6,{position:'aisle'})
  assert.ok(co.responses.every((q,i)=>q.event==='again'&&q.reaction!==first[i]))
  assert.equal(new Set(co.responses.map(q=>q.reaction)).size,people.length,'Identical reactions on the second handoff')
  const freeMotion=people.map(p=>Math.abs(p.act.yaw)+Math.abs(p.act.pitch)+Math.abs(p.act.raise))
  tick(2,{position:'wheel',reduced:true})
  tick(1.6,{position:'aisle'})
  const total=a=>a.reduce((v,w)=>v+w,0)
  const reduced=people.map(p=>Math.abs(p.act.yaw)+Math.abs(p.act.pitch)+Math.abs(p.act.raise))
  assert.ok(total(reduced)<.72*total(freeMotion),'Reduced motion did not soften the same reactions')
  tick(2,{position:'wheel',reduced:false})
  const seen=new Set()
  const extra=['tilt','peek','sigh']
  const looks=tickets.map(t=>co.person(t).again.then)
  for(let j=0;j<104;j++){
    tick(1/30,{position:'aisle'})
    for(const [i,{act:a}] of people.entries()){
      const look=looks[i]
      if(look==='tilt'&&Math.abs(a.tilt)>.086&&Math.abs(a.arch)>.64||
        look==='peek'&&a.lean<-.094&&a.raise>.48||
        look==='sigh'&&a.lids>.49&&a.pitch<-.025)seen.add(i)
    }
  }
  assert.equal(seen.size,looks.filter(k=>extra.includes(k)).length,'A returning glance was missing in the face')
  // Start each sleeper in the middle of a nap. They should open their
  // eyes, then give the new driver two distinct blinks.
  let sleepy=0
  for(const [i,{name,f,act,seat}] of people.entries()){
    const part=co.person(tickets[i])
    if(part.activity!=='nap'||part.handover.then!=='blink')continue
    sleepy++
    const q={x:seat.x,y:1.78,z:seat.z,gesture:part.handover.hand,event:'handover',time:0}
    const phase=(11-f.seed*3.8)%27+27
    let open=false,blinks=0
    for(let j=0;j<260;j++){
      q.time=j/60
      act.step(f,q,undefined,{position:'aisle'},1/60,phase/part.tempo+q.time,null)
      const age=(q.time-part.delay)*part.tempo
      if(j===0)assert.ok(act.lids>.9,name+' was awake already')
      if(age>2.6)break
      if(act.lids<.18)open=true
      if(open&&act.lids>.81){blinks++;open=false}
    }
    assert.equal(blinks,2,name+' did not blink after waking')
  }
  assert.ok(sleepy>=4)
  co.clear()
  for(const {f} of people)f.dispose()
  console.log('114 roles followed a moving focus · 228 shoes came back to ground · 10 excursions and a second takeover')
} finally {await server.close()}
