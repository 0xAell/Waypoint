// One clock and the real Company, wardrobe, eyes and seated skeletons.
// All cue bounds and dynamics here are synthetic. No disc or renderer.
import assert from 'node:assert/strict'
import {createServer} from 'vite'

export async function coach(run){
  const server=await createServer({
    configFile:false,logLevel:'error',appType:'custom',optimizeDeps:{noDiscovery:true},
    server:{middlewareMode:true,ws:false,hmr:false,watch:null},
  })
  try{
    const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
    const {Company}=await load('company/company')
    const {tailor}=await load('company/wardrobe')
    const {edges}=await load('company/objects')
    const {bench,deck}=await load('bus/saloon')
    const {SeatPose}=await load('bus/seatPose')
    const {FIFTH,latitude,elevation}=await load('manhattan/line')
    const {screens}=await load('album/saloon/screens')
    const {buildFrame}=await load('album/clock')
    const track={id:'test',number:117,title:'Next stop',titleEn:'Next stop',artist:''}
    const place={name:'Fifth Avenue',accent:'#ffdf99'}
    const song=(time,cues=[],energy=.17,adjust=0)=>buildFrame(
      track,{cues,timing:'timed'},[255*energy],{time,duration:240,paused:false,preview:false},place,adjust)
    const phrase=(start,end)=>({start,end,text:'Next stop'})
    function board(people,winter=false){
      const tickets=Array.from({length:42},(_,i)=>({from:0,to:3,style:2145+i,paid:true}))
      const seats=people.map(([,x,row])=>({x,y:deck,z:bench[row],taken:true,vip:row>0&&row<5,narrow:row===0}))
      const company=new Company(tickets,seats)
      const cast=people.map(([name],i)=>{
        const ticket=tickets.find(t=>company.person(t).name===name)
        assert.ok(ticket,'missing '+name)
        const part=company.person(ticket),seat=seats[i]
        const {fig,performance}=tailor(part,winter)
        fig.onboard=fig.focus=true
        fig.sit=fig.sitTarget=1
        fig.seatSide=Math.sign(seat.x)
        fig.root.position.set(seat.x,seat.y,seat.z)
        fig.seatPose=new SeatPose()
        const member={ticket,rider:{fig,seat,state:'seated'},performance,exit:{x:1.2,z:0}}
        company.seat(member)
        return {member,seat,fig,part,performance,q:company.responses[i]}
      })
      const context=company.context
      context.quiet=true
      const bus={v:8,gLong:0,gLat:0,yaw:0,x:FIFTH,z:latitude(88),y:0}
      let t=0
      const tick=(frame,dt=1/30,open=false,arrival)=>{
        t+=dt
        context.song=frame
        bus.z-=bus.v*dt
        bus.y=elevation(bus.z)
        company.step(bus,dt,t,open,arrival)
        for(const {fig,seat} of cast){
          fig.seatPose.follow(fig,seat,dt)
          fig.update(dt,t)
        }
        const listeners=cast.filter(p=>p.q.listening)
        assert.ok(listeners.length<=1,'ordinary riders began to move in unison')
        return listeners[0]
      }
      const end=()=>{
        company.clear()
        for(const {fig} of cast)fig.dispose()
      }
      return {company,cast,seats,bus,context,tick,end}
    }
    await run({board,song,phrase,bench,deck,screens,edges})
  }finally{await server.close()}
}
