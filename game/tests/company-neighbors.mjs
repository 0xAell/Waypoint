import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
  const {Company}=await server.ssrLoadModule('/src/company/company.ts')
  const {scenes}=await server.ssrLoadModule('/src/company/script.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const {SeatPose}=await server.ssrLoadModule('/src/bus/seatPose.ts')
  const {bench,deck}=await server.ssrLoadModule('/src/bus/saloon.ts')
  const timings=process.env.COMPANY_TIMINGS??'src/company/recordings.ts'
  const tickets=Array.from({length:42},(_,i)=>({from:0,to:3,style:8734+i,paid:true}))
  const seats=Array.from({length:8},(_,i)=>({x:i%2?.503:-.503,y:deck,z:bench[Math.floor(i/2)+2],taken:true,vip:true,narrow:false}))
  const company=new Company(tickets,seats)
  if(existsSync(timings))company.durations=(await server.ssrLoadModule('/'+timings)).durations
  const cast=tickets.map(ticket=>({ticket,part:company.person(ticket)}))
  const select=fn=>cast.find(p=>fn(p.part))
  const kinds=new Set(),responded=[],smiles=[]
  const exercises=['cup','reader','rest','watch','photo','transfer','phone']
  const quiet=['kitchen','dryer','pin']
  const dt=1/30
  let moved=0,cut=0
  const perform=(scene,index,mode)=>{
    company.clear()
    company.context={position:'wheel'}
    const members=[]
    const add=({ticket,part},n)=>{
      const {fig,performance}=tailor(part),seat=seats[n]
      fig.root.position.set(seat.x,seat.y,seat.z)
      fig.seatSide=Math.sign(seat.x)
      fig.onboard=true
      fig.sit=fig.sitTarget=1
      fig.seatPose=new SeatPose()
      const m={ticket,part,performance,rider:{fig,seat,state:'seated'}}
      members.push(m)
      company.seat(m)
      return m
    }
    const voices=[...new Set(scene.lines.map(l=>l.voice))]
    voices.forEach((v,i)=>add(select(a=>a.voice===v),i+2))
    // One interested neighbour. The other two are asleep or would have
    // to turn all the way around to see who is talking.
    const listener=mode!=='alone'&&add(select(a=>a.activity===exercises[index%exercises.length]),4)
    add(select(a=>a.activity==='nap'),5)
    add(select(a=>a.activity==='rest'&&a!==listener?.part),0)
    assert.ok(company.playScene(scene.id))
    const keys=new Set()
    let noticed=false,expression=0,eyes=0,stop=0
    for(let j=0;j<660;j++){
      const now=dt*j
      company.step({gLong:0,gLat:0},dt,now,true)
      const line=company.line
      if(line)keys.add(line.key)
      const glances=company.responses.filter(r=>r.overheard)
      assert.ok(glances.length<=1,'A whole row turned at once')
      const q=glances[0]
      if(stop){
        assert.ok(!q,'An interrupted look outlasted the handover')
        if(++stop===16)break
      }
      if(q){
        assert.equal(q.id,listener?.part.id,'The pair, a sleeper or a seat facing away turned')
        assert.equal(listener.rider.fig.talk,0,'A third voice spoke over the scene')
        const a=listener.performance
        if(q.overheard.time>.48){
          noticed=true
          kinds.add(q.overheard.kind)
          expression=Math.max(expression,a.smile)
          eyes=Math.max(eyes,Math.abs(a.yaw)+Math.abs(a.gaze)+Math.abs(a.pitch)+Math.abs(a.focus))
          if(mode==='cut'){
            company.context={position:'aisle',x:0,z:-4}
            stop=1
            cut++
          }
          if(mode==='reset'||mode==='leave'){
            if(mode==='reset')assert.ok(company.playScene('coats'))
            else company.departing(members.slice(0,2))
            assert.equal(q.overheard,undefined,'The listener followed a previous speaker')
            stop=1
            cut++
          }
        }
      }
      for(const m of members){
        const {fig:f,seat}=m.rider
        f.seatPose.follow(f,seat,dt)
        f.update(dt,now)
      }
    }
    if(!mode){
      assert.deepEqual([...keys],scene.lines.map(l=>l.key),'A third party changed the conversation')
      if(noticed){
        responded.push(scene.id)
        if(expression>.33)smiles.push(scene.id)
        if(eyes>.46)moved++
      }
    }
    for(const m of members)m.rider.fig.dispose()
  }
  scenes.forEach((s,i)=>perform(s,i))
  perform(scenes[0],1,'alone')
  perform(scenes[0],1,'cut')
  perform(scenes[0],1,'reset')
  perform(scenes[0],1,'leave')
  console.log(responded.length,'public asides ·',kinds.size,'reactions ·',smiles.length,'smiles ·',moved,'turned')
  assert.deepEqual(responded,scenes.filter(s=>!quiet.includes(s.id)).map(s=>s.id))
  assert.ok(moved>=9&&kinds.size>=5&&smiles.length>=7,'No response in the listener’s face')
  assert.equal(cut,3)
}finally{await server.close()}
