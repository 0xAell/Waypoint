import assert from 'node:assert/strict'
import {coach} from './album-listeners-fixture.mjs'

await coach(({board,song,phrase,bench})=>{
  const words=[phrase(13,16.6)]
  // The player's two-second caption adjustment also moves the glance.
  // The marked page stays in her hands until she returns to it.
  const reader=board([['Alma',-.944,4]])
  const shifted=[phrase(15,18.6)]
  let watched=0,raised=0
  for(let i=0;i<210;i++){
    const frame=song(12+i/30,shifted,.17,2)
    const p=reader.tick(frame)
    if(!p)continue
    assert.equal(p.q.listening.kind,'screen')
    assert.ok(frame.cue&&frame.time>=13&&frame.time<16.6,'follow the displayed line after adjustment')
    if(p.q.listening.weight>.87){
      watched++
      if(p.performance.pitch>.15)raised++
    }
    assert.equal(p.q.event,'idle')
    assert.equal(reader.company.line,null)
    assert.equal(p.fig.talk,0)
  }
  assert.ok(watched>25&&raised>20,'Alma never looks up at the mounted television for the phrase')
  reader.end()

  // Ted favours the side glass. In a long instrumental gap his gaze
  // follows the same landmark as the moving bus, briefly, to his right.
  const window=board([['Ted',.944,6]])
  const street=[]
  for(let i=0;i<300;i++){
    const p=window.tick(song(12+i/30))
    if(!p)continue
    assert.equal(p.q.listening.kind,'window')
    if(p.q.listening.weight>.95)street.push(p.performance.yaw+p.performance.gaze+p.performance.twist)
  }
  assert.ok(street.length>36&&street.length<120,'a finite look through the glass')
  assert.ok(street.every(a=>a<-.48)&&street.at(-1)<street[0]-.12,'the landmark passes toward the rear')
  window.end()

  // Compare the same real rigs with and without a rise in loudness.
  // A loud sustained passage by itself must never invent a rhythm.
  for(const [name,kind] of [['Wes','tap'],['Danny','nod'],['Alma','nod']]){
    const solo=board([[name,-.503,4]]),still=board([[name,-.503,4]])
    solo.bus.v=still.bus.v=0
    const actor=solo.cast[0],reference=still.cast[0]
    let foot=0,up=0,nod=0,steps=0
    for(let i=0;i<165;i++){
      const t=12+i/30
      const p=solo.tick(song(t,[],.17+.7*Math.min(1,Math.max(0,(t-13)*3))))
      assert.ok(!still.tick(song(t,[],.87)))
      if(p){
        assert.equal(p.q.listening.kind,kind)
        assert.ok(t>=13.1&&t<14.8)
        steps++
      }
      foot=Math.max(foot,actor.fig.legs[1].pitch-reference.fig.legs[1].pitch)
      const lift=actor.performance.pitch-reference.performance.pitch
      up=Math.max(up,lift)
      nod=Math.max(nod,up-lift)
      assert.equal(actor.fig.legs[0].pitch,reference.fig.legs[0].pitch)
    }
    assert.ok(steps>12&&steps<45,name+' missed the swell')
    if(kind==='tap')assert.ok(foot>.052&&foot<.13&&nod<.02,'one quiet tap')
    else assert.ok(up>.02&&nod>.045&&nod<.15&&foot===0,'a nod without lifting either shoe')
    solo.end()
    still.end()
  }

  // One busy departure. Enter the aisle as the song begins, then keep
  // the same seat. The cast and order must survive a change in tick rate.
  const cues=[]
  for(let start=13;start<110;start+=11)for(const off of [0,3.2])
    cues.push(phrase(start+off,start+off+2.96))
  const perform=hz=>{
    const ride=board([
      ['Alma',-.944,4],['Wes',-.503,4],['Ted',.944,6],['Kit',.503,6],
      ['June',-.944,2],['Ruth',.944,2],['Danny',.503,2],['Gia',-.503,2],
    ])
    Object.assign(ride.context,{position:'aisle',viewing:true,x:-.944,y:1.747,z:4.31})
    const events=[],previous=new Map()
    let last
    for(let i=0;i<100*hz;i++){
      const t=12+i/hz
      const f=song(t,cues,.17+.61*Math.max(0,Math.sin((t-12)*1.12))**5)
      const p=ride.tick(f,1/hz)
      if(p&&p!==last){
        const {name}=p.part,{kind}=p.q.listening
        assert.ok(t>=18,'interrupted the handover')
        assert.notEqual(name,'Gia','interrupted a nap')
        assert.ok(!events.length||t-events.at(-1).time>2.5,'the next rider followed too quickly')
        assert.ok(!previous.has(name)||t-previous.get(name)>=18.99,'one passenger reacting continuously')
        if(kind==='screen')assert.ok(f.cue)
        if(kind==='window')assert.ok(!f.cue)
        events.push({name,kind,time:t})
        previous.set(name,t)
      }
      last=p
    }
    ride.end()
    assert.ok(previous.size>=4&&events.length>=9&&events.length<=18)
    assert.equal(new Set(events.map(p=>p.kind)).size,4)
    return events
  }
  const slower=perform(30),faster=perform(60)
  assert.equal(slower.length,faster.length)
  for(const [i,event] of slower.entries()){
    assert.equal(event.name,faster[i].name)
    assert.equal(event.kind,faster[i].kind)
    assert.ok(Math.abs(event.time-faster[i].time)<.036)
  }
  console.log(slower.length,'separate reactions in 100 s, same cast and order at 30 and 60 Hz')

  // These seats sit ahead of, directly underneath or too far behind
  // the glass. The rear window also has an occupied seat in the way.
  const crowded=board([
    ['Alma',-.49,0],['Danny',.944,1],['Imani',.503,5],['Linn',-.378,8],['Max',.912,10],
    ['Gia',.944,9],['Mira',.944,6],['Sid',-.944,4],['Vera',-.503,4],['Kit',.503,6],
  ])
  crowded.bus.v=0
  crowded.cast.at(-1).member.ticket.guest='mothman'
  crowded.cast.at(-2).part.cane=true
  for(let i=0;i<168;i++)assert.ok(!crowded.tick(song(12+i/30,words)))
  crowded.end()

  // A seated driver can greet the reader. Preserve the normal reply
  // even when the player interrupts a marked page between two ticks.
  const beside=board([['Alma',-.944,4]])
  const {q}=beside.cast[0]
  Object.assign(beside.context,{position:'aisle',viewing:true,x:-.503,y:1.747,z:bench[4]})
  for(let i=0;i<220;i++)beside.tick(null)
  for(let i=0;i<60;i++)beside.tick(song(12+i/30,words))
  assert.ok(q.listening?.weight>.9)
  assert.ok(beside.company.greet(-.503,bench[4]))
  assert.equal(q.event,'greet')
  assert.equal(q.listening,undefined,'the greeting must own the eyes immediately')
  for(let i=0;i<90;i++)assert.ok(!beside.tick(song(14+i/30,words)))
  beside.end()

  // Someone changing places in front of a reader can cover the screen.
  const aisle=board([['Alma',-.944,3]])
  const empty={x:-.944,z:bench[2],taken:false}
  aisle.seats.push(empty)
  for(let i=0;i<60;i++)aisle.tick(song(12+i/30,words))
  assert.ok(aisle.cast[0].q.listening?.weight>.9)
  empty.visitor=true
  assert.ok(!aisle.tick(song(14,words)),'blocked sightline')
  aisle.end()

  // Exercise switches from a live reading pose. Neither an old cue nor
  // a frozen audio clock may keep it alive after an interruption.
  const interruptions={
    town:(r,f)=>{r.context.quiet=false;f.song=null},
    preview:(r,f)=>{f.song.preview=true},
    pause:(r,f)=>{f.song.paused=true},
    platform:r=>{r.context.quiet=false},
    fade:(r,f)=>{f.song.blend=.2},
    seek:(r,f)=>{f.song.time=25},
    reverse:(r,f)=>{f.song.time=13.2},
    change:(r,f)=>{f.song.id='another'},
    interior:r=>{r.context.position='street'},
    reduced:r=>{r.context.reduced=true},
    caution:r=>{r.context.blocked=true},
    detour:r=>{r.context.event='whales'},
    brake:r=>{r.bus.gLong=-3.8},
    handover:r=>{r.context.position='aisle'},
    loading:(r,f)=>{f.open=true},
    arrived:(r,f)=>{f.arrival=3},
    leaving:r=>{r.company.departing([r.cast[0].member])},
    visitor:r=>{r.cast[0].fig.seatPose.passing=.7},
  }
  for(const [label,interrupt] of Object.entries(interruptions)){
    const ride=board([['Alma',-.944,4]])
    const {q}=ride.cast[0]
    for(let i=0;i<60;i++)ride.tick(song(12+i/30,words))
    assert.ok(q.listening?.weight>.9,label+' needs an active listener')
    const step={song:song(14,words)}
    interrupt(ride,step)
    ride.tick(step.song,1/30,step.open,step.arrival)
    assert.equal(q.listening,undefined,label)
    if(label==='brake')assert.equal(q.event,'rough')
    if(label==='handover')assert.equal(q.event,'handover')
    ride.end()
  }
  const stalled=board([['Alma',-.944,4]])
  for(let i=0;i<60;i++)stalled.tick(song(12+i/30,words))
  assert.ok(stalled.cast[0].q.listening)
  for(let i=0;i<20;i++)stalled.tick(song(14,words))
  assert.equal(stalled.cast[0].q.listening,undefined)
  stalled.end()
  console.log(Object.keys(interruptions).length,'interruptions and a stalled clock released the seated listener')

  // Quiet also covers walking inside an address. A preview can have
  // timed words, and a stopped disc can still have a fading last frame.
  // None of these should recruit someone even briefly on a new cue.
  for(const [position,quiet,flags] of [
    ['street',true,{}],['wheel',true,{preview:true}],['wheel',false,{}],
    ['wheel',true,{paused:true}],['wheel',true,{blend:.15}],
  ]){
    const ride=board([['Alma',-.944,4]])
    Object.assign(ride.context,{position,quiet})
    for(let i=0;i<270;i++){
      const frame=song(12+i/30,words,i<50?.17:.88)
      assert.ok(!ride.tick(Object.assign(frame,flags)))
    }
    ride.end()
  }

  // The same gap gives no window cue through somebody else's head.
  const blocked=board([['Ted',.503,6],['Gia',.944,6]])
  for(let i=0;i<180;i++)assert.ok(!blocked.tick(song(12+i/30)))
  blocked.end()
})
