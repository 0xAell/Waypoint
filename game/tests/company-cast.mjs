import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {existsSync} from 'node:fs'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try {
  const {manifest}=await server.ssrLoadModule('/src/manhattan/schedule.ts')
  const {services}=await server.ssrLoadModule('/src/manhattan/line.ts')
  const {pairs}=await server.ssrLoadModule('/src/company/script.ts')
  const {cast}=existsSync('src/company/casting.ts')?await server.ssrLoadModule('/src/company/casting.ts'):{cast:()=>new Map()}
  const {action}=await server.ssrLoadModule('/src/company/reactions.ts')
  const earliest=new Set()
  let trips=0,voices=0,stops=0,pairRides=0
  for(let seed=1;seed<=600;seed++){
    const line=services[seed%3],list=manifest(line,seed,Number(seed%5===0))
    const players=cast(list)
    assert.equal(players.size,list.length,'Every booked fare needs an identity before boarding')
    const names=[...players.values()]
    assert.equal(new Set(names.map(v=>v.id)).size,list.length)
    assert.equal(new Set(names.map(v=>v.name)).size,list.length,'Same name twice on '+line.code+' seed '+seed)
    assert.equal(new Set(names.map(v=>v.handover.reaction)).size,list.length,'A reaction was reused later in the trip')
    const speaking=list.filter(t=>players.get(t).voice)
    assert.equal(speaking.length,6,'Missing regular on '+line.code+' seed '+seed)
    assert.equal(new Set(speaking.map(t=>players.get(t).voice)).size,6)
    assert.ok(speaking.every(t=>!t.guest),'A special guest was cast in a street conversation')
    assert.equal(speaking.filter(t=>t.from===0).length>=2,true)
    earliest.add(players.get(speaking[0]).voice)
    for(const pair of pairs){
      const [a,b]=pair.map(key=>speaking.find(t=>players.get(t).voice===key))
      assert.ok(Math.max(a.from,b.from)<Math.min(a.to,b.to),'Conversation partners never meet')
      assert.equal(players.get(a).partner,b)
      assert.equal(players.get(b).partner,a)
      pairRides+=Math.min(a.to,b.to)-Math.max(a.from,b.from)
    }
    const again=cast(structuredClone(list))
    assert.deepEqual([...again.values()],names,'An identical save changed the cast')
    for(let index=0;index<line.calls.length;index++){
      const on=list.filter(t=>t.from<=index&&t.to>index).map(t=>players.get(t))
      assert.equal(new Set(on.map(r=>r.name)).size,on.length)
      assert.equal(new Set(on.map(r=>r.handover.reaction)).size,on.length)
      voices+=Number(on.some(p=>p.voice));stops++
    }
    trips++
  }
  assert.ok(earliest.size>=3,'Every seed opened with the same cast')
  // These are the three rehearsal calls in docs/company.md. A previous
  // overnight visitor changes which manifest draws a random number.
  for(const [i,seed] of [13,1,4].entries()){
    for(const rest of [0,1]){
      const list=manifest(services[0],seed,rest),parts=cast(list)
      const first=list.filter(t=>!t.from).map(t=>parts.get(t).voice).filter(Boolean)
      assert.deepEqual(first,pairs[i],'Wrong opening cast for rehearsal '+seed+' after rest '+rest)
    }
  }
  const crowd=Array.from({length:33},()=>({from:0,to:2,style:23,paid:true}))
  const guests=[...cast(crowd).values()]
  assert.equal(new Set(guests.map(c=>c.name)).size,33)
  assert.equal(new Set(guests.map(c=>c.handover.reaction)).size,33)
  assert.equal(new Set(guests.map(c=>c.look)).size,33,'Repeated style made body doubles')
  // Keep the same activities in booking order on long services.
  // Four random bookings per call plus dispatch and museum extras.
  const capacity=Math.max(...services.map(s=>s.calls.reduce((n,c,i)=>n+4+(!i?2:
    Number(['The Met','Guggenheim','Grand Army Plaza'].includes(c.name))),0)))
  const full=[...cast(Array.from({length:114},(_,i)=>({from:0,to:3,style:i+4173,paid:true}))).values()]
  assert.ok(full.length>=capacity)
  const quiet=full.filter(p=>!p.voice)
  for(let i=36;i<quiet.length;i++)assert.equal(quiet[i].activity,quiet[i-36].activity)
  const hello=p=>action(p,'greet')[0]
  const choices=new Set(full.map(hello))
  assert(choices.size>=8,'A hello takes account of the rider and what is in their hands')
  for(const p of full){
    if(p.activity==='cup')assert.equal(hello(p),'raise')
    if(p.activity==='reader')assert.equal(hello(p),'fold')
    if(p.activity==='nap')assert.equal(hello(p),'brow')
    if(p.voice==='leon')assert.equal(hello(p),'salute')
    if(p.voice==='kit')assert.equal(hello(p),'point')
  }
  const second=p=>action(p,'again')[0]+'/'+p.again.then
  assert.equal(new Set(full.map(second)).size,full.length,'A repeat handover reused a gesture and glance')
  for(const p of full){
    assert.notEqual(second(p),p.handover.hand+'/'+p.handover.then,'The same response twice from '+p.name)
  }
  for(const key of [p=>p.name,p=>p.handover.reaction,p=>p.handover.hand+'/'+p.handover.then,p=>action(p,'again')[1]]){
    const values=full.map(key)
    assert.equal(new Set(values).size,full.length,'Duplicate '+values.find((v,i)=>values.indexOf(v)!==i))
  }
  console.log(full.length,'identities and reaction pairs ·',capacity,'bookings at most')
  console.log('Passengers from',trips,'manifests ·',Math.round(100*voices/stops)+'% of route segments with a regular ·', (pairRides/trips).toFixed(2),'segments per duty shared by conversation partners')
} finally {await server.close()}
