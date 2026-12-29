import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {shift} from './through-harness.mjs'
import {mountAtlas} from './album-world-browser.mjs'

// Run locally under the muted duty harness. E.g.
// ROUTE=1 DRIVE=3 WIDTH=682 REDUCED=1 node tests/album-world-routes.mjs 1 45 68 119
// WARM=0 skips the cloud and jumps directly from one live world to the next.
// PARKED=1 holds the timetable, traffic and cab still to isolate GPU use.
const option=(key,fallback)=>Number(process.env[key]??fallback)
const route=option('ROUTE',0),sky=option('SKY',0)
const width=option('WIDTH',896),height=option('HEIGHT',Math.round(width*9/16))
const parked=!!option('PARKED',0)
const warm=option('WARM',parked?0:24),drive=option('DRIVE',0)
assert(!(drive&&parked),'Travelling and parked modes are mutually exclusive')
const reduced=!!option('REDUCED',0),eco=!!option('ECO',0)
const angle=process.env.ANGLE||'left'
const evidence=resolve(process.env.ALBUM_ROUTES||'captures/album-world-routes')
const captures=(process.env.SNAP||'').split(',').map(Number)
const numbers=process.argv.slice(2).map(Number)
if(!numbers.length)numbers.push(1,9,21,45,47,68,75,85,90,101,104,111,118,119,1)
const timing=(list)=>{
  const q=list.slice().sort((a,b)=>a-b)
  return [.5,.95,1].map(f=>Math.round((q[Math.floor((q.length-1)*f)]||0)*100)/100)
}
await mkdir(evidence,{recursive:true})
await shift(async page=>{
  const available=await mountAtlas(page,{angle,route,sky,settings:{reduced,eco}})
  assert(numbers.every(n=>available.includes(n)),'Unknown track')
  if(!warm)assert(numbers.every((n,i)=>n!==numbers[i-1]),'Choose different neighbours for rapid switches')
  const start=await page.evaluate(({parked,prime})=>{
    const {city:c,renderer,run,draw,THREE:T}=waypoint
    const duty=c.duty,D=duty.district
    const {worlds}=atlas
    if(window.speechSynthesis)throw Error('Speech synthesis must be disabled')
    const active=new Set(D.col.all.filter(box=>!box.disabled))
    const visible=new Set(D.sky.group.children.filter(o=>o.visible))
    const record=(a)=>[...a.color.toArray(),a.intensity]
    const light=()=>[...record(D.sky.sun),...record(D.sky.hemi),...D.sky.hemi.groundColor.toArray(),
      D.sky.night,D.sky.fog.density,...D.sky.fog.color.toArray()]
    const counts=()=>({geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,
      programs:renderer.info.programs.length})
    const owner=duty.voyage.landscape
    const enter=owner.update
    let signals=0,ms=0
    owner.update=function(...args){
      const now=performance.now()
      enter.apply(this,args)
      ms+=performance.now()-now
      signals++
    }
    function tick(frame){
      atlas.frame=frame
      signals=ms=0
      const start=performance.now()
      if(parked)duty.voyage.view(0,c.small,c.settings.reduced)
      else run(1/60)
      const at=performance.now()
      draw()
      const end=performance.now()
      if(!signals||renderer.getContext().isContextLost())throw Error('Duty or renderer stopped')
      if(light().some(v=>!Number.isFinite(v)))throw Error('Bad light vector')
      if(frame&&frame.blend>=.5){
        if(!worlds.ready||!worlds.substituted||D.scenery.visible||D.weather.group.visible)
          throw Error('Missing world '+frame.id)
        if(worlds.world.site.small!==c.small||worlds.world.reduced!==c.settings.reduced)
          throw Error('Quality setting changed')
      }else if(worlds.substituted||!D.scenery.visible||!D.weather.group.visible)
        throw Error('Missing city')
      return {ms,simulation:at-start,render:end-at}
    }
    function home(){
      if(worlds.visibility!==1||worlds.ready||worlds.substituted||D.scene.getObjectByName('Crosswind'))
        throw Error('Incomplete city restoration')
      if(D.sky.group.children.some(o=>o.visible!==visible.has(o)))throw Error('Unrestored sky')
      const missing=Array.from(active).filter(b=>b.disabled&&!b.breakable)
      if(missing.length)throw Error('Dormant contacts after return '+missing.length)
    }
    function contacts(){
      const matrix=new T.Matrix4(),seen=new Set()
      const root=worlds.world.site.root
      const key=(x,z)=>Math.fround(x)+','+Math.fround(z)
      for(const mesh of root.children){
        if(!mesh.visible||!mesh.isInstancedMesh||!(/^(Guide posts|Waste baskets|Hydrants|Kerb lamp)/).test(mesh.name))continue
        for(let i=0;i<mesh.count;i++){
          mesh.getMatrixAt(i,matrix)
          const e=matrix.elements
          seen.add(key(e[12],e[14]))
        }
      }
      let checked=0
      for(const b of active){
        const distance=Math.hypot(duty.bus.x-b.x,duty.bus.z-b.z)
        if(distance>50||b.disabled)continue
        if(!seen.has(key(b.x,b.z)))throw Error('Invisible street contact '+[b.x,b.z,b.hx,b.hz,b.surface])
        checked++
      }
      if(!checked)throw Error('No nearby posts')
      return checked
    }
    // Track the exact per-visit resources. District residents and traffic
    // may upload their own meshes after moving to a different stop.
    function expectRelease(){
      const {root,maps,materials,preview}=worlds.world.site
      const resources=new Set([...maps,...materials])
      const mark=o=>{
        if(o.geometry)resources.add(o.geometry)
        if(o.isInstancedMesh)resources.add(o)
        if(o.material)for(const m of [].concat(o.material))resources.add(m)
      }
      root.traverse(mark)
      mark(D.scene.getObjectByName('Crosswind'))
      if(preview)resources.add(preview)
      const n=resources.size
      for(const o of resources)o.addEventListener('dispose',()=>resources.delete(o))
      return ()=>{
        if(resources.size||root.parent||root.children.length)throw Error('Visit leaked '+[...resources].map(o=>o.name||o.type).join(', '))
        return n
      }
    }
    Object.assign(atlas,{counts,contacts,expectRelease,tick,home})
    tick(null)
    // The native signal banks and passengers first upload when a
    // different sun or reflective surface brings them into view.
    // Prime those exact views before comparing the parked duty totals.
    for(const number of prime){
      const p=atlas.places.find(p=>p.number===number)
      const duration=p.duration||230
      for(const progress of [.12,.57,.96]){
        tick({id:p.id,number,duration,progress,time:progress*duration,blend:1,energy:0,preview:true})
      }
      const release=expectRelease()
      tick(null)
      release()
    }
    home()
    return {route:duty.line.code,small:c.small,reduced:c.settings.reduced,eco:c.settings.eco,sky:duty.sky,
      position:[duty.bus.x,duty.bus.z],active:active.size, ...counts()}
  },{parked,prime:parked?[...new Set(numbers)]:[]})
  assert.equal(start.route,['13M','13P','13L'][route])
  assert.equal(start.sky,sky)
  assert.equal(start.reduced,reduced)
  assert.equal(start.eco,eco)
  if(width<760||eco)assert(start.small)
  console.log('begin',JSON.stringify(start))
  const samples=[]
  for(const [index,number] of numbers.entries()){
    const result=await page.evaluate(({index,number,warm,drive,capture})=>{
      const {worlds,places,tick,counts,contacts,expectRelease,home}=atlas
      const {city:c,renderer:r,run}=waypoint,d=c.duty
      const p=places.find(p=>p.number===number)
      const duration=p.duration||230
      const frame={number,id:p.id,duration,progress:0,time:0,blend:0,paused:false,energy:0,preview:true,
        artist:'Fixture',title:'Dawn',titleEn:'Dawn',timing:'missing',accent:p.accent,destination:p.name,cue:null,next:null}
      const approach=[],away=[]
      const start=performance.now()
      let ready=-1
      if(warm){
        for(let i=0;i<warm;i++){
          frame.blend=.42*i/warm
          frame.time=i/60
          frame.progress=frame.time/duration
          approach.push(tick(frame))
          if(ready<0&&worlds.ready)ready=i
        }
        for(const blend of [.43,.49,.5,.57,.75]){
          frame.blend=blend
          approach.push(tick(frame))
          if(blend===.5&&worlds.visibility!==0)throw Error('Exposed transition')
        }
      }
      frame.blend=1
      let released=0
      for(const progress of [.12,.57,.96,.57]){
        frame.progress=progress
        frame.time=progress*duration
        frame.paused=progress===.96
        away.push(tick(frame))
        if(atlas.previous){
          released=atlas.previous()
          atlas.previous=null
        }
      }
      const known=worlds.world
      if(worlds.visibility!==1||known.place!==p)throw Error('Stale world')
      const checked=contacts(),time=performance.now()-start
      const stats={...counts(),draws:r.info.render.calls,triangles:r.info.render.triangles}
      const data=capture?r.domElement.toDataURL('image/jpeg',.9).split(',')[1]:null
      if(drive){frame.paused=true;run(drive)}
      atlas.previous=expectRelease()
      if(warm){
        for(const blend of [.68,.51,.47,.21,0]){
          frame.blend=blend
          approach.push(tick(frame))
        }
        tick(null)
        home()
        released=atlas.previous()
        atlas.previous=null
      }
      return {index,number,ready,approach,away,checked,released,time,stats,data,position:[d.bus.x,d.bus.z],
        distance:d.relief.metres,stops:d.index,clock:d.roadTime,crashes:d.crashes,after:counts()}
    },{index,number,warm,drive,capture:captures.includes(number)})
    const {data,...record}=result
    samples.push(record)
    if(data)await writeFile(resolve(evidence,index+'-'+number+'.jpg'),Buffer.from(data,'base64'))
    console.log(number,record.ready,record.checked,record.released,Math.round(record.time),record.after.geometries,record.after.textures,record.after.programs)
  }
  const end=await page.evaluate(()=>{
    const {worlds,places,tick,counts,expectRelease,home}=atlas
    tick(null)
    home()
    const released=atlas.previous?.()??0
    // Abandon construction and precompilation at several points.
    let aborted=0
    for(let i=1;i<=4;i++){
      const p=places.find(q=>q.number===[1,21,68,119][i-1])
      const frame={id:p.id,number:p.number,duration:120,progress:0,time:0,blend:.08,energy:0,preview:true}
      for(let n=0;n<i;n++)tick(frame)
      const release=expectRelease()
      tick(null)
      home()
      aborted+=release()
    }
    worlds.dispose()
    worlds.dispose()
    home()
    return {...counts(),released,aborted}
  })
  const warmFrames=samples.flatMap(s=>s.approach)
  const away=samples.flatMap(s=>s.away)
  const summary={
    trips:samples.length,checked:samples.reduce((sum,s)=>sum+s.checked,0),
    released:samples.reduce((sum,s)=>sum+s.released,0)+end.released,aborted:end.aborted,
    readyIndex:timing(samples.map(s=>s.ready)),completeAt42:warm?samples.filter(s=>s.ready>=0).length:0,
    approachMs:timing(warmFrames.map(f=>f.ms)),worldMs:timing(away.map(f=>f.ms)),
    renderMs:timing(away.map(f=>f.render)),perWorldMs:timing(samples.map(s=>s.time)),
    draws:timing(samples.map(s=>s.stats.draws)),triangles:timing(samples.map(s=>s.stats.triangles)),
    distance:samples.at(-1).distance,crashes:samples.at(-1).crashes,stops:samples.at(-1).stops
  }
  await writeFile(resolve(evidence,'route.json'),JSON.stringify({angle,width,height,warm,drive,parked,start,summary,end,samples},null,2))
  console.log('end',JSON.stringify(end))
  console.log(JSON.stringify(summary))
  if(parked){
    const gpu=info=>[info.geometries,info.textures,info.programs]
    assert.deepEqual(gpu(end),gpu(start),'Graphics resources survived the return to the parked city')
    const visits=new Map()
    for(const s of samples){
      const values=gpu(s.stats)
      if(visits.has(s.number))assert.deepEqual(values,visits.get(s.number),'Resource change at '+s.number)
      visits.set(s.number,values)
    }
  }
  assert.equal(summary.crashes,0)
  if(drive*numbers.length>25&&['left','right'].includes(angle))assert(summary.distance>0)
},{viewport:{width,height}})
