import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {createServer} from 'vite'

// Isolate the dialogue clock from traffic variation. Follow the published
// timetables, including boarding and a short PA hold, with the actual
// generated bookings and no sound output.
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try {
  const {services,alignment}=await server.ssrLoadModule('/src/manhattan/line.ts')
  const {manifest,run}=await server.ssrLoadModule('/src/manhattan/schedule.ts')
  const {scenes}=await server.ssrLoadModule('/src/company/script.ts')
  const {cast}=await server.ssrLoadModule('/src/company/casting.ts')
  const {Conversation}=await server.ssrLoadModule('/src/company/conversation.ts')
  const {bench}=await server.ssrLoadModule('/src/bus/saloon.ts')
  const timings=process.env.COMPANY_TIMINGS??'src/company/recordings.ts'
  const durations=existsSync(timings)?(await server.ssrLoadModule('/'+timings)).durations:{}
  const plans=services.map(line=>run(line,alignment(line)).map(r=>r.due))
  const first=new Map(scenes.map(s=>[s.lines[0].key,s.id]))
  const last=new Map(scenes.map(s=>[s.lines.at(-1).key,s.id]))
  const finishes=new Set()
  const count=600,dt=.1
  let drive=0,talking=0,begun=0,complete=0,stories=0,voices=0
  for(let seed=1;seed<=count;seed++){
    const line=services[seed%3],plan=plans[seed%3]
    const tickets=manifest(line,seed,0),parts=cast(tickets)
    const regulars=tickets.filter(t=>parts.get(t).voice)
    const occupied=new Map(),chat=new Conversation(occupied)
    chat.durations=durations
    const topics=new Set(),heard=new Set(),lines=new Set()
    let seconds=0
    for(let i=0;i<plan.length-1;i++){
      const interval=plan[i+1]-plan[i]
      const boarding=regulars.filter(t=>t.from===i)
      const open=8+Math.trunc(tickets.filter(t=>t.to===i||t.from===i).length*1.7)
      for(const t of regulars)if(t.to===i)occupied.delete(parts.get(t).voice)
      for(let step=0;step<interval/dt;step++){
        const sec=step*dt
        for(const [index,t] of boarding.entries())if(step===(6+index*2)/dt){
          const p=parts.get(t)
          occupied.set(p.voice,{id:p.id,name:p.name,x:index?-.5:.5,y:1.4,z:bench[p.row],alights:t.to})
        }
        const hold=sec<open,blocked=!hold&&sec<open+2.4
        chat.step(dt,{hold,blocked,rain:seed%3===0,night:seed%4===0,arrival:interval-sec<15.5?i+1:undefined})
        if(!chat.line)continue
        const {voice,topic,key,elapsed,duration}=chat.line
        assert.ok(occupied.has(voice),'An absent voice spoke on seed '+seed)
        seconds+=dt
        if(!elapsed){
          assert.ok(!blocked,'A reply started over the PA')
          assert.ok(!lines.has(key),'Repeated '+key)
          lines.add(key)
          heard.add(voice)
          if(first.has(key)){begun++;topics.add(topic)}
        }
        if(last.has(key)&&elapsed+dt>=duration){complete++;finishes.add(last.get(key))}
      }
    }
    assert.ok(seconds/plan.at(-1)<.34,'Not enough silence on seed '+seed)
    drive+=plan.at(-1)
    talking+=seconds
    voices+=heard.size
    stories+=topics.size
  }
  assert.equal(finishes.size,scenes.length,'Some scene endings can never be heard')
  assert.ok(talking/drive>.11&&talking/drive<.25)
  assert.ok(complete/begun>.99,'Approaching a stop broke up too many exchanges')
  assert.ok(voices>count*6*.98&&stories>count*3*.98,'The same performers kept missing out')
  console.log(count,'timetables ·',voices,'regulars heard ·',complete,'of',begun,'scenes complete ·',(100*talking/drive).toFixed(1)+'% speaking')
} finally {await server.close()}
