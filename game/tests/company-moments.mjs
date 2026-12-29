import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createServer} from 'vite'
import {bodyProfile} from './companySurfaces.mjs'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try {
  const {Company}=await server.ssrLoadModule('/src/company/company.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const {SeatPose}=await server.ssrLoadModule('/src/bus/seatPose.ts')
  const {deck,bench}=await server.ssrLoadModule('/src/bus/saloon.ts')
  const {edges}=await server.ssrLoadModule('/src/company/objects.ts')
  const tickets=Array.from({length:42},(_,i)=>({from:0,to:3,style:76534+i,paid:true}))
  const seats=[-.944,.944,.503,-.503].map(x=>({x,y:deck,z:bench[6],taken:false}))
  const co=new Company(tickets,seats)
  const cast=new Map(tickets.map(t=>[co.person(t).name,t]))
  const dt=1/30,bus={v:7,gLong:0,gLat:0}
  const warm=process.env.COMPANY_WINTER==='1'
  const worst={}
  const record=(key,n,name)=>{
    if(!worst[key]||worst[key].n<n)worst[key]={name,n}
  }
  const notes=[]
  let rays=0
  function run(kind,first,second,reverse=false,cut='',beside=false){
    co.clear()
    co.context={position:'wheel'}
    for(const seat of seats)seat.taken=false
    const add=(name,i)=>{
      const ticket=cast.get(name),part=co.person(ticket)
      const {fig,performance}=tailor(part,warm),seat=seats[i]
      fig.root.position.set(seat.x,deck,seat.z)
      fig.seatSide=Math.sign(seat.x)
      fig.onboard=fig.focus=true
      fig.sit=fig.sitTarget=1
      fig.seatPose=new SeatPose()
      seat.taken=true
      const member={ticket,rider:{fig,seat,state:'seated'},performance,exit:{x:1,z:0}}
      co.seat(member)
      const body=beside?bodyProfile(fig,seat,name,92,143,96):null
      return {part,member,body,f:fig,seat,a:performance,q:co.responses.at(-1),turn:0,lift:0,smile:0,raised:0}
    }
    const pair=[add(first,reverse?1:0),add(second,beside?(reverse?2:3):(reverse?0:1))]
    const all=cut==='blocked'?[...pair,add('Gia',2)]:pair
    const previous=new Map()
    const [p,q]=pair
    const direction=reverse?1:-1
    let start=0,end=0,look=1,shown=0,checks=0,frames=0
    const tick=(j,open=false,b=bus,arrival)=>{
      co.step(b,dt,dt*j,open,arrival)
      for(const {f,seat} of all){
        f.swayX=.049*Math.cos(dt*j)
        f.swayZ=.064*Math.sin(dt*j*1.74)
        f.seatPose.follow(f,seat,dt)
        f.update(dt,dt*j)
        f.root.updateMatrixWorld(true)
      }
    }
    for(let j=0;j<930;j++){
      if(cut==='still')tick(j,false,{...bus,v:0})
      else if(cut==='pa'){co.context.blocked=true;tick(j)}
      else if(j<90)tick(j,true)
      else tick(j)
      assert.ok(!co.line,'A wordless scene asked the mixer for a line')
      const m=p.q.moment
      assert.equal(!!q.q.moment,!!m,'One half continued alone')
      if(!m){
        if(start){end=dt*j;break}
        continue
      }
      assert.ok(j>300,'The seats had no time to settle')
      if(!start)start=dt*j
      frames++
      // A stop announcement can delay the start of a gesture. A
      // passenger holding a photo needn't drop it in mid-sentence.
      if(!cut)co.context.blocked=m.time>2.2&&m.time<3.4
      assert.equal(m.kind,kind)
      assert.equal(m.other,q.q.id)
      assert.equal(q.q.moment.other,p.q.id)
      const mark=(point,key,name)=>{
        const v=point.getWorldPosition(new Vector3())
        if(previous.has(point))record(key,v.distanceTo(previous.get(point))/dt,name)
        previous.set(point,v)
      }
      for(const r of pair){
        const {a,f,part}=r
        assert.equal(f.talk,0,'The other passenger mouthed an unheard line')
        r.turn=Math.max(r.turn,a.yaw*(r===p?direction:-direction))
        r.lift=Math.max(r.lift,a.pitch)
        r.smile=Math.max(r.smile,a.smile)
        for(const sleeve of f.sleeves){
          mark(sleeve.wrist,'wrist',part.name)
          mark(sleeve.elbow,'elbow',part.name)
          const tilt=new Vector3(0,1,0).applyQuaternion(sleeve.wrist.quaternion).y
          record('bend',Math.acos(Math.min(1,Math.max(-1,tilt)))*180/Math.PI,part.name)
        }
        const item=f.extras.item
        if(!item)continue
        const edge=edges[part.activity]
        const aHand=f.sleeves.find(a=>a.side===(edge.hand??(part.look%2?1:-1)))
        const palm=new Vector3(-aHand.side*(edge.round?.036:.027),-.059,edge.round?0:-.015)
        const corner=item.localToWorld(new Vector3(aHand.side*edge.half,edge.y,edge.z??0))
        record('grip',aHand.wrist.localToWorld(palm).distanceTo(corner),part.name)
        if(part.activity==='cup'&&!r.raised&&item.position.y>.41&&item.position.z<-.285)r.raised=m.time
        if(m.time>2.92&&m.time<3.1&&(kind==='photo'&&r===p||kind==='toast')){
          const height=item.getWorldPosition(new Vector3()).y
          assert.ok(height>f.head.getWorldPosition(new Vector3()).y-.216,part.name+' kept the gesture below the seat rail')
        }
      }
      if(beside&&j%4===0){
        const plane=.5*(p.seat.x+q.seat.x)
        p.body.profile(-direction,plane,j)
        q.body.profile(direction,plane,j)
        for(let i=0;i<p.body.depth.length;i++){
          const overlap=p.body.depth[i]+q.body.depth[i]
          if(!Number.isFinite(overlap))continue
          rays++
          record('overlap',overlap,first+' and '+second)
        }
      }
      if(kind==='photo'&&m.time>2.67&&m.time<3.55){
        const item=p.f.extras.item
        const target=q.f.head.getWorldPosition(new Vector3()).sub(item.getWorldPosition(new Vector3())).normalize()
        const print=new Vector3(0,0,1).transformDirection(item.matrixWorld)
        look=Math.min(look,print.dot(target))
        shown++
      }
      if(kind==='clock'&&m.time>1.97&&m.time<3.16){
        const face=p.f.extras.dial
        const dial=face.getWorldPosition(new Vector3())
        const eye=new Vector3(0,.013,-.16).applyMatrix4(p.f.head.matrixWorld)
        const normal=new Vector3(0,0,-1).transformDirection(face.matrixWorld)
        if(eye.y-dial.y<.245&&p.a.pitch<-.26&&normal.dot(eye.sub(dial).normalize())>.58)checks++
      }
      if(cut&&m.time>2.83){
        if(cut==='handover')co.context={position:'aisle',x:0,z:-3}
        if(cut==='event')co.context.event='flood'
        if(cut==='quiet')co.context.quiet=true
        if(cut==='reduced')co.context.reduced=true
        if(cut==='leave')co.departing([p.member])
        if(cut==='reset')co.clear()
        if(cut==='leave'||cut==='reset')assert.ok(!q.q.moment)
        else for(let k=1;k<=24;k++){
          tick(j+k,cut==='open',cut==='brake'?{...bus,gLong:-4}:bus,cut==='arrival'?3:undefined)
          for(const r of pair)for(const sleeve of r.f.sleeves){
            mark(sleeve.wrist,'interrupted',r.part.name+' '+cut)
            mark(sleeve.elbow,'interrupted',r.part.name+' '+cut)
          }
        }
        assert.ok(!p.q.moment&&!q.q.moment,cut+' left an orphaned exchange')
        break
      }
    }
    const finish=()=>{co.clear();for(const r of all)r.f.dispose()}
    if(cut==='blocked'||cut==='pa'||cut==='still'){
      assert.equal(start,0,'Started when '+cut)
      return finish()
    }
    assert.ok(start,first+' and '+second+' never looked up')
    if(cut)return finish()
    assert.ok(end-start>4.7&&end-start<8)
    notes.push([kind,first,p.turn,q.turn,p.lift,q.lift,p.smile,q.smile,look,p.raised,q.raised,checks,frames])
    for(const r of pair)assert.ok(r.turn>.46&&r.smile>.272,r.part.name+' did not look up and smile')
    if(kind==='photo')assert.ok(look>.57&&shown>14,'The other rider saw the back of the photo')
    if(kind==='view')assert.ok(p.lift>.17&&q.lift>.12,'They never followed the same sight')
    if(kind==='clock')assert.ok(checks>16,'The wearer never read the dial')
    if(kind==='toast')assert.ok(p.raised>0&&q.raised>p.raised+.29,'The cups rose in lockstep')
    for(let j=1;j<450;j++){
      co.step(bus,.2,end+j*.2,false)
      assert.ok(!p.q.moment&&!q.q.moment,'The same people repeated a scene')
    }
    finish()
  }
  for(const reverse of [false,true]){
    run('photo','Ruth','Em',reverse)
    run('photo','Ari','Danny',reverse)
    run('photo','Ari','Danny',reverse,'',true)
    run('photo','Bess','Leo',reverse,'',true)
    run('clock','Jack','Asha',reverse)
    run('view','Wes','Alma',reverse)
    run('toast','Nora','Mira',reverse)
    run('toast','Nora','Zoe',reverse,'',true)
  }
  const cuts=['handover','event','quiet','reduced','brake','arrival','open','leave','reset','blocked','pa','still']
  for(const cut of cuts)
    run('photo','Bess','Em',false,cut)
  console.log(notes.length,'silent pairs ·',notes.reduce((n,p)=>n+p.at(-1),0),'frames ·',cuts.length,'interruptions or obstructions ·',rays,'rays',worst)
  assert.ok(worst.interrupted.n<4.8)
  assert.ok(rays>100000&&worst.overlap.n<.004,'A sleeve crossed into a neighbouring seat')
  assert.ok(worst.grip.n<.002&&worst.bend.n<96&&worst.wrist.n<3.17&&worst.elbow.n<3.17)
}finally{await server.close()}
