import assert from 'node:assert/strict'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=name=>server.ssrLoadModule('/src/borough/'+name+'.ts')
try{
 const {Counter}=await load('conversation')
 const {lots,at}=await load('addresses')
 const {Room}=await load('rooms')
 const {door,canopy}=await load('journal')
 const follow=new Map(),lines=new Set(),places=new Set(),discovery=new Set()
 for(const {entry:e} of lots){
   const r=new Room(e),host=r.host
   const conversation=new Counter()
   const say=(bits=0,weather=0,coach=at(e,0,-7.1),clock=33005)=>conversation.reply(r,bits,weather,clock,coach)
   assert.equal(say(),host.ask)
   r.favor='asked'
   assert.ok(say().includes(r.shelf.u<0?'left':'right'),'Wrong way to look for the shelf at '+e.id)
   assert.match(say(r.shelf.bit),/repair|fix|put back/i)
   r.favor='ready'
   assert.equal(say(),host.thanks)
   r.favor='done'
   const after=say()
   assert.notEqual(after,host.thanks)
   follow.set(host.object,after)
   assert.ok(say(r.shelf.bit).includes(r.shelf.label),'Did not notice the broken '+r.shelf.label)
   assert.ok(/door|entrance|glass|frame/.test(say(door)))
   assert.match(say(),/better|back|fixed|repair|clear|safe/i)
   const visitor=new Room(e)
   visitor.favor='done'
   const seen=new Set([after])
   for(let j=0;j<4;j++){
     const next=conversation.reply(visitor,0,3,31500,at(e,0,-6.78))
     assert.ok(next.length<=68&&next.length>13,next)
     assert.ok(!/[0-9][123]th\b/.test(next),'Incorrect street name · '+next)
     assert.ok(!seen.has(next),'Repeating at '+e.name+' · '+next)
     if(j===0)assert.match(next,/March|wheel|bus|driver|coach/)
     if(j===1)places.add(next)
     if(j===2)assert.ok(/salt|cold|ice|winter|mittens|snow|coat|slush/i.test(next),'Out of season · '+next)
     seen.add(next)
     lines.add(next)
   }
   if(e.landmark)discovery.add([...seen][2])
   assert.equal(visitor.favor,'done')
   const awning=say(canopy)
   assert.ok(!/glass/.test(awning),'Spoke of glass when only the awning was damaged.')
   for(const point of [at(e,0,4),at(e,0,-101),at(e,e.width*4+14,-5)]){
     const chat=new Counter()
     chat.reply(visitor,0,1,79500,point)
     const second=chat.reply(visitor,0,1,79500,point)
     assert.ok(!/Mr|March|wheel|ghost/.test(second),'Saw the coach through a wall')
   }
 }
 assert.equal(follow.size,59)
 assert.equal(new Set(follow.values()).size,59)
 assert.ok([...follow.values()].every(q=>q.length<65&&q.length>13))
 assert.equal(discovery.size,8)
 assert.ok(places.size>=24)
 assert.ok(lines.size>55)
 console.log(follow.size,'errand follow-ups,',lines.size,'conversation lines,',places.size,'places,',discovery.size,'landmark details')
}finally{await server.close()}
