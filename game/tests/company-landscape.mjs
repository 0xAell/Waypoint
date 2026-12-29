import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
  const {Company}=await server.ssrLoadModule('/src/company/company.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const {SeatPose}=await server.ssrLoadModule('/src/bus/seatPose.ts')
  const {bench,deck}=await server.ssrLoadModule('/src/bus/saloon.ts')
  const timings=process.env.COMPANY_TIMINGS??'src/company/recordings.ts'
  const recorded=existsSync(timings)?await server.ssrLoadModule('/'+timings):undefined
  const tickets=Array.from({length:6},(_,i)=>({from:0,to:i===1?1:4,style:2145+i,paid:true}))
  const seats=tickets.map((t,i)=>({x:i%2?-.944:.944,z:bench[Math.floor(i/2)+1],y:deck,vip:true,taken:true,narrow:false}))
  const co=new Company(tickets,seats)
  if(recorded){co.durations=recorded.durations;co.envelopes=recorded.envelopes}
  const people=tickets.map((ticket,i)=>{
    const seat=seats[i]
    const {fig,performance}=tailor(co.person(ticket))
    fig.root.position.set(seat.x,seat.y,seat.z)
    fig.sit=fig.sitTarget=1
    fig.onboard=true
    fig.seatSide=Math.sign(seat.x)
    fig.seatPose=new SeatPose()
    return {ticket,rider:{fig,seat,state:'seated'},performance}
  })
  const times=[]
  const dt=1/20
  function ride(event,seconds,seated=people,setting=''){
    co.clear()
    co.context={position:'wheel',event,rain:true,night:true}
    for(const p of seated)co.seat(p)
    const lines=[]
    let speaking=0
    for(let j=0;j<seconds/dt;j++){
      const t=j*dt
      const inStop=setting==='stop'&&t>24&&t<45
      co.context.blocked=setting==='stop'&&t>=45&&t<48
      co.context.quiet=setting==='quiet'||setting==='missed'&&t<11
      co.context.position=setting==='outside'&&t>19?'street':'wheel'
      const arrival=setting==='stop'&&t>28?1:undefined
      co.step({gLong:0,gLat:0,v:inStop?0:7},dt,t,inStop,arrival)
      const line=co.line
      if(!line)continue
      speaking+=dt
      if(line.soft){
        const actor=seated.find(p=>co.person(p.ticket).id===line.id)
        assert.ok(actor,'A stranger spoke from outside the bus')
        assert.ok(actor.performance.extent<.024,'The second observation repeated the startle')
        assert.ok(!arrival||actor.ticket.to>arrival,'Someone about to alight took the second line')
      }
      if(line.elapsed===0){
        assert.ok(!inStop&&!co.context.blocked,'A voice started over the stop or PA')
        lines.push({...line,at:t})
      }
    }
    assert.ok(speaking<seconds*.24,'The views left too little silence')
    return lines
  }
  for(const [event,span] of [['past',151],['future',151],['snow',169],['space',157]]){
    const lines=ride(event,span)
    const places=lines.filter(l=>l.topic===event)
    assert.equal(places.length,2,event+' needs a second thought')
    const [first,second]=places
    assert.ok(!first.soft&&second.soft)
    assert.notEqual(first.voice,second.voice,'One person narrated the entire trip')
    assert.ok(first.at<3&&second.at>=31&&second.at<43)
    const stories=lines.filter(l=>l.topic!==event)
    assert.ok(stories.length>=4,'No one ever got back to their own conversation')
    assert.ok(stories[0].at>=second.at+27&&stories[0].at<=second.at+39)
    assert.ok(stories.every(l=>!l.soft&&['dance','map','roof'].includes(l.topic)),
      'A weather remark about the original route intruded')
    assert.equal(lines.length,new Set(lines.map(l=>l.key)).size)
    times.push([event,first.voice,second.voice,second.at.toFixed(1),stories[0].at.toFixed(1)])
  }
  const stop=ride('future',90,people,'stop')
  assert.ok(stop.some(l=>l.soft&&l.at>=48&&l.at<54),'The PA delayed a comment indefinitely')
  assert.deepEqual(ride('past',118,people,'quiet'),[])
  assert.ok(!ride('space',90,people,'outside').some(l=>l.soft))
  assert.ok(!ride('snow',90,people,'missed').some(l=>l.soft),'An unheard remark got a reply')
  assert.equal(ride('snow',129,people.slice(0,1)).length,1,'One rider answered their own remark')
  for(const event of ['whales','break','repair','boat','flood','land']){
    const lines=ride(event,85)
    assert.deepEqual(lines.map(l=>l.topic),[event],'A conversation crowded a short incident')
  }
  for(const p of people)p.rider.fig.dispose()
  console.log('Quiet observations and first ordinary conversation',times)
}finally{await server.close()}
