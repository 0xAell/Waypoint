import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {existsSync} from 'node:fs'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try {
  const {scenes,speech,voices}=await server.ssrLoadModule('/src/company/script.ts')
  const {Conversation}=existsSync('src/company/conversation.ts')?await server.ssrLoadModule('/src/company/conversation.ts'):{}
  assert.ok(Conversation,'The bus needs a common clock for conversation')
  const seats=()=>new Map(voices.map((voice,i)=>[voice,{id:i+1,name:voice,x:i%2?-.48:.48,y:1.75,z:1.2*Math.floor(i/2)}]))
  const run=(talk,seconds,options={})=>{
    const lines=[]
    for(let i=0;i<Math.round(60*seconds);i++){
      talk.step(1/60,options)
      if(talk.line?.elapsed===0)lines.push({...talk.line,at:i/60})
    }
    return lines
  }
  // On a real bus an actor can leave in the middle of somebody else's
  // sentence. Neither the missing voice nor its replies may survive it.
  for(const s of scenes){
    const places=seats(),talk=new Conversation(places)
    assert.ok(talk.playScene(s.id))
    run(talk,1)
    assert.equal(talk.line?.key,s.lines[0].key)
    places.delete(s.lines[1].voice)
    run(talk,.1)
    assert.equal(talk.line,null)
    assert.deepEqual(run(talk,15,{hold:true}),[])
    assert.equal(talk.playScene(s.id),false)
  }
  // An old saved manifest can have occupied seats at opposite ends.
  // Keep those seats, but don't try to stage a whispered exchange.
  const apart=seats()
  apart.get('leon').z=4.394
  const distant=new Conversation(apart)
  assert.equal(distant.playScene('shoes'),false)
  assert.ok(run(distant,90).every(l=>l.topic!=='dance'))
  const places=seats(),talk=new Conversation(places)
  talk.durations={shoes1:3.21}
  assert.ok(talk.playScene('shoes'))
  run(talk,.5)
  const v=talk.line
  assert.equal(v?.name,'vera')
  assert.equal(v.duration,3.21)
  assert.equal(v.x,.48)
  const paused=v.elapsed
  talk.step(0,{})
  assert.equal(v.elapsed,paused)
  const rest=run(talk,16,{hold:true})
  assert.deepEqual(rest.map(l=>l.voice),['leon','vera','leon'])
  assert.ok(rest[0].at+.5>=3.21,'Playback overlapped an untrimmed recording')
  assert.ok(rest.every((l,i)=>!i||l.at>rest[i-1].at+rest[i-1].duration))
  assert.equal(talk.playScene('shoes'),true,'Rehearsal can repeat a completed scene')
  run(talk,1)
  run(talk,.1,{quiet:true})
  assert.equal(talk.line,null)
  assert.deepEqual(run(talk,60,{quiet:true}),[])
  const lobby=new Conversation(seats())
  lobby.cue('handover')
  assert.deepEqual(run(lobby,1,{blocked:true}),[])
  const first=run(lobby,1.5)
  assert.equal(first[0]?.topic,'handover')
  lobby.cue('handover')
  assert.deepEqual(run(lobby,10,{hold:true}),[],'Seat spamming queued a second line')
  const switched=new Conversation(seats())
  switched.cue('handover')
  run(switched,.4)
  switched.cancel('handover')
  assert.deepEqual(run(switched,2,{hold:true}),[],'Reclaiming the wheel still triggered a ghost remark')
  const stale=new Conversation(seats())
  stale.cue('whales')
  assert.deepEqual(run(stale,15,{blocked:true}),[])
  assert.deepEqual(run(stale,1,{hold:true}),[],'A long-gone whale interrupted the road')
  const quiet=new Conversation(seats())
  const next=seats()
  next.get('vera').alights=next.get('leon').alights=8
  const beforeStop=new Conversation(next)
  assert.equal(run(beforeStop,12,{arrival:8})[0]?.topic,'map','A pair leaving at the next door started a story on approach')
  const alighting=new Conversation(new Map([['vera',next.get('vera')]]))
  assert.deepEqual(run(alighting,14,{arrival:8}),[],'A passenger about to stand up started talking')
  alighting.cue('greet','vera')
  assert.equal(run(alighting,1,{arrival:8})[0]?.topic,'greet','An alighting rider could no longer greet the driver')
  const natural=run(quiet,260)
  const keys=natural.map(l=>l.key)
  const openers=natural.filter(l=>scenes.some(s=>s.lines[0].key===l.key))
  assert.equal(new Set(openers.slice(0,3).map(l=>l.topic)).size,3,'One pair kept the room to itself')
  for(const kind of ['dance','roof','map']){
    const order=openers.filter(l=>l.topic===kind).map(l=>l.key)
    assert.deepEqual(order,scenes.filter(s=>s.lines[0].topic===kind).slice(0,order.length).map(s=>s.lines[0].key))
  }
  const tide=new Conversation(seats())
  const heard=[]
  for(const topic of ['flood','boat','land','whales','break','repair']){
    tide.cue(topic)
    heard.push(...run(tide,8,{hold:true}).map(l=>l.voice))
  }
  assert.equal(new Set(heard).size,6,'One passenger described every detour')
  tide.cue('greet','vera')
  assert.equal(run(tide,1,{hold:true})[0].voice,'vera','A greeting went to somebody else')

  // A quick greeting can fit between a question and an answer. If the
  // interruption lasts, or the partner leaves, the subject has passed.
  for(const interruption of ['brief','late','exit','quiet']){
    const people=seats(),talking=new Conversation(people)
    assert.ok(talking.playScene('shoes'))
    const question=run(talking,1)
    assert.equal(question[0].key,'shoes1')
    talking.cue('greet','june')
    const aside=run(talking,5,{hold:true})
    assert.equal(aside[0].key,'junegreet')
    assert.ok(aside[0].at+1>=question[0].duration,'A greeting cut a sentence in half')
    if(interruption==='late')run(talking,15,{hold:true})
    if(interruption==='exit')people.delete('leon')
    if(interruption==='quiet')run(talking,.25,{quiet:true})
    const continuation=run(talking,15).filter(l=>l.key.startsWith('shoes'))
    assert.deepEqual(continuation.map(l=>l.key),interruption==='brief'?['shoes2','shoes3','shoes4']:[])
  }
  assert.ok(keys.length>=8,'No one spoke on an ordinary service')
  assert.equal(new Set(keys).size,keys.length,'A spontaneous exchange repeated itself')
  assert.ok(natural.every(l=>speech.some(s=>s.key===l.key&&s.text===l.text)))
  const active=natural.reduce((s,l)=>s+l.duration,0)
  assert.ok(active<260*.36,'Dialogue drowned out the drive')
  assert.ok(natural.some((l,i)=>i&&l.at-natural[i-1].at>19),'No room for quiet')
  console.log('Played all',scenes.length,'setups with one partner leaving mid-line ·',keys.length,'ordinary lines in 260 s ·',Math.round(active),'seconds speaking')
} finally {await server.close()}
