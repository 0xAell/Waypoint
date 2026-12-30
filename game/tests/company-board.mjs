import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {quietPage} from './quiet.mjs'

// Walk complete, live bookings through actual doors and seat assignments.
// Reset the vehicle at each mark so this isolates the passenger paths from
// traffic and the separate assisted driving tests.
const server=await createServer({server:{host:'127.0.0.1',port:0,open:false,watch:null,hmr:false},logLevel:'error'})
let browser
try {
  await server.listen()
  browser=await chromium.launch({headless:true,args:['--mute-audio','--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  await p.addInitScript(quietPage)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.stack))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.goto(server.resolvedUrls.local[0]+'?manual&depot')
  await p.waitForFunction(()=>window.waypoint)
  await p.locator('.city-start').click()
  const shifts=[]
  for(const [line,seed] of [[0,150],[0,7],[1,5214],[2,72612],[0,4],[1,14],[2,37074]]){
    const summary=await p.evaluate(async([line,seed])=>{
      const {dock}=await import('/src/manhattan/line.ts')
      const c=waypoint.city
      c.start(line,0,seed)
      const {bus,coach,route,model,stages}=c.duty
      const {company}=coach
      const known=new Set()
      let time=0,guests=0,closest=10,payments=0,turns=0
      const chats=[],setups=[]
      let assisted=0,exit=0,approach=0,leave=0
      const steps=new WeakMap()
      let pivot=0,hand=0,hesitations=0
      const plate=[5214,4,14].includes(seed)
      const step=(open=true)=>{
        coach.step(bus,1/60,time+=1/60,open)
        const access=coach.people.find(p=>p.ticket===company.access)
        if(access){
          const {rider}=access
          if(!rider.fig.extras.cane)throw Error('Access rider arrived empty-handed')
          if(rider.speed>1.5)throw Error('Access rider has to run')
          if(rider.state==='boarding')approach=Math.max(approach,rider.fig.root.position.x)
          if(rider.state==='leaving')leave=Math.max(leave,rider.fig.root.position.x)
          if(rider.state==='leaving'&&rider.fig.root.position.x>1.2){
            if(Math.abs(rider.fig.root.position.z+4.45)>.49)throw Error('Access rider missed the ramp')
            exit++
          }
        }
        const line=company.line
        if(line&&!line.elapsed)chats.push(line.key)
        if(line&&!company.responses.some(q=>q.id===line.id))throw Error('Voice after departure')
        if(company.responses.length!==coach.seated)throw Error('Roster drift')
        const walking=coach.people.filter(p=>!['seated','gone'].includes(p.rider.state))
        for(const {rider:r} of walking){
          const f=r.fig
          if(r.state!=='waiting'&&(r.state!=='boarding'||f.root.position.x<.95))continue
          const wrists=f.sleeves.map(a=>a.wrist.position.clone().applyQuaternion(a.elbow.quaternion)
            .add(a.elbow.position).applyQuaternion(a.upper.quaternion).add(a.upper.position))
          const prev=steps.get(r)
          if(prev){
            if(r.state==='waiting')pivot=Math.max(pivot,f.root.quaternion.angleTo(prev.q)*60)
            if(r.state==='boarding'&&prev.waiting&&prev.pace>.62&&!f.pace)hesitations++
            wrists.forEach((w,j)=>hand=Math.max(hand,w.distanceTo(prev.wrists[j])*60))
          }
          steps.set(r,{q:f.root.quaternion.clone(),pace:f.pace,waiting:r.state==='waiting',wrists})
        }
        const points=walking.map(p=>p.rider.fig.root.getWorldPosition(p.rider.fig.root.position.clone()))
        for(let i=0;i<points.length;i++){
          const a=points[i]
          for(const b of points.slice(i+1))closest=Math.min(closest,Math.hypot(a.x-b.x,a.z-b.z))
        }
      }
      for(let i=0;i<=stages;i++){
        const stop=route.stops[i%stages]
        bus.place(stop,dock(route,stop))
        bus.locked=true
        model.doors=model.doorTarget=1
        model.sync(bus,1/60,0)
        model.cabin.userData.ramp=Number(plate&&(i===company.access.from||i===company.access.to))
        model.root.updateMatrixWorld(true)
        if(i)coach.expect(i,stop)
        step(false)
        for(const r of company.responses){
          const p=coach.people.find(p=>company.person(p.ticket).id===r.id)
          if(!!r.door!==(p.ticket.to<=i))throw Error('Wrong rider getting ready for the curb')
          if(r.door&&r.door.z!==(p.rider.access||p.rider.seat.z< -1.6?-4.45:0))throw Error('Wrong exit')
        }
        const waiting=coach.people.filter(p=>p.rider.state==='waiting')
        if(waiting.some(p=>p.visitor))throw Error('Unmasked guest on pavement')
        for(const p of waiting){
          if(known.has(p.part.name))throw Error('A duplicate rider boarded late in the trip')
          known.add(p.part.name)
        }
        payments+=waiting.length
        coach.open(i)
        let j=0
        while(!coach.clear&&j++<60*60){
          if(!i&&j===97)company.context={position:'aisle',x:0,z:-3.12}
          step()
        }
        if(!coach.clear)throw Error('Boarding stuck at '+i)
        if(coach.boardings-coach.exits!==coach.seated||payments!==coach.boardings)throw Error('Passenger counted twice')
        const seated=coach.people.filter(p=>p.rider.state==='seated')
        const seats=new Set(seated.map(p=>p.rider.seat))
        if(seats.size!==seated.length)throw Error('Duplicate seat')
        for(const p of seated){
          if(p.ticket===company.access){
            if(p.rider.seat.z> -1.6)throw Error('Access rider sent to rear')
            assisted++
          }
          const other=seated.find(q=>q.ticket===company.person(p.ticket).partner)
          if(other&&company.person(p.ticket).id<company.person(other.ticket).id){
            const a=p.rider.seat,b=other.rider.seat
            const distance=Math.hypot(a.x-b.x,a.z-b.z)
            setups.push({at:i,a:p.rider.role,b:other.rider.role,distance,dz:Math.abs(a.z-b.z),row:a.z})
          }
        }
        if(coach.reveal())guests++
        for(const p of seated){
          if(p.visitor){
            if(p.visitor.root.position.distanceTo(p.rider.fig.root.position)>.001||p.visitor.seatPose.row<.99)
              throw Error('A new visitor appeared outside the reserved chair')
            p.watch(true)
            if(p.rider.fig.root.visible||!p.visitor.root.layers.isEnabled(0))throw Error('Double guest')
            const {position}=company.context
            const {x,z}=p.rider.seat
            if(seated.some(n=>n!==p&&n.rider.seat.x*x>0&&n.rider.seat.z===z))
              throw Error('Visitor sharing a narrow bay on '+seed+' at stop '+i)
            company.context.position='aisle'
            if(company.near(x,z)?.name!==p.rider.reservedFor.name)throw Error('Evelyn greeted the wrong face')
            company.context.position=position
            p.watch(false)
            if(!p.rider.fig.root.visible||p.visitor.root.layers.isEnabled(0))throw Error('Visitor on the street')
          }
        }
        if(!i)company.context={position:'wheel'}
        model.doors=model.doorTarget=0
        for(let k=0;k<60*19;k++)step(false)
        turns++
      }
      if(plate?Math.min(approach,leave)<2.56:Math.max(approach,leave)>2.19)
        throw Error('Incorrect contact range '+[seed,plate,approach,leave])
      if(!assisted||!exit)throw Error('Never saw a complete access booking')
      const result={seed,turns,guests,payments,closest,setups,chats,pivot,hand,hesitations,exits:coach.exits,aboard:coach.seated}
      coach.dispose()
      if(company.line||company.responses.length||model.seats.some(s=>s.taken))throw Error('Saloon survived a new shift')
      return result
    },[line,seed])
    shifts.push(summary)
  }
  const pairs=shifts.flatMap(s=>s.setups)
  const drivers=shifts.flatMap(s=>s.chats)
  const guestCount=shifts.reduce((n,s)=>n+s.guests,0)
  console.log('Boardings by seed',shifts.map(({seed,payments,closest,chats})=>[seed,payments,closest.toFixed(2),chats.length]))
  console.log('Partners sharing the ride',pairs.length,'·',guestCount,'guest reveals ·',drivers.length,'spoken takes')
  console.log('Curb pivots',Math.max(...shifts.map(s=>s.pivot)).toFixed(2),'rad/s · hands',Math.max(...shifts.map(s=>s.hand)).toFixed(2),'m/s ·',shifts.reduce((n,s)=>n+s.hesitations,0),'abrupt stops')
  assert.ok(shifts.every(s=>s.pivot<5.5&&s.hand<5&&!s.hesitations),'A waiting rider lurched toward the door')
  assert.ok(shifts.every(s=>s.closest>.4),'Overlapping pedestrian streams')
  assert.ok(guestCount>0)
  assert.ok(shifts.every(s=>s.payments===s.exits&&!s.aboard))
  assert.ok(shifts.at(-1).payments>=60,'The long duty did not reach the late cast')
  assert.ok(pairs.length>=12)
  assert.deepEqual(pairs.filter(q=>q.distance>2.24||q.dz>1.68),[],'Partners would have to shout over several rows')
  assert.ok(pairs.some(q=>q.at===0&&q.row<-.7),'No conversations visible from the saloon camera at departure')
  assert.ok(drivers.includes('shoes1'),'Opening scene with Vera and Leon never played')
  assert.deepEqual(errors,[])
} finally {
  await browser?.close()
  await server.close()
}
