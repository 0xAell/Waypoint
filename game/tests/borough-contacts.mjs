import assert from 'node:assert/strict'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try{
 const {lots}=await server.ssrLoadModule('/src/borough/addresses.ts')
 const {person}=await server.ssrLoadModule('/src/borough/neighbours.ts')
 const {Room}=await server.ssrLoadModule('/src/borough/rooms.ts')
 const names=new Set(),trades=new Map(),jobs=new Map(),props=new Map(),signs=new Map()
 for(const {entry:e} of lots){
   const p=person(e)
   assert.ok(!names.has(p.name),'Two hosts in the street directory are both called '+p.name)
   names.add(p.name)
   assert.equal(new Room(e).host.name,p.name)
   const acts=trades.get(e.kind)??new Set()
   acts.add(p.action)
   trades.set(e.kind,acts)
   jobs.set(p.action,1+(jobs.get(p.action)??0))
   props.set(p.object,p.action)
   assert.ok(p.label?.length>2&&p.label.length<=13,'Missing shelf label for '+p.object)
   signs.set(p.label,p.object)
   for(const s of [p.action,p.ask,p.reply,p.thanks])assert.ok(s.length>8&&s.length<=58,s)
 }
 assert.equal(names.size,1341)
 assert.ok([...names].every(n=>n.length<=11&&/^\w+ \w+$/.test(n)))
 assert.equal(trades.size,12)
 assert.ok(trades.get('apartment').size>=18)
 assert.ok(Math.max(...jobs.values())<64,'A single errand repeats too often')
 assert.equal(props.size,jobs.size,'A requested object does not identify its own task')
 assert.equal(signs.size,props.size,'An order card could name two different items')
 assert.equal(signs.get('Postcards'),'Post')
 assert.equal(signs.get('Race bib'),'Race')
 assert.equal(signs.get('Program'),'Notes')
 assert.equal(signs.get('Wrench'),'Tools')
 assert.ok(jobs.size>=59)
 console.log(names.size,'distinct contacts,',jobs.size,'tasks,',trades.get('apartment').size,'lobby stories. Peak repetition',Math.max(...jobs.values()))
}finally{await server.close()}
