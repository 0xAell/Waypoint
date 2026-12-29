import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {createServer} from 'vite'

const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try {
  const {cast}=await server.ssrLoadModule('/src/company/casting.ts')
  const {tailor}=await server.ssrLoadModule('/src/company/wardrobe.ts')
  const {speech}=await server.ssrLoadModule('/src/company/script.ts')
  const timings=process.env.COMPANY_TIMINGS??'src/company/recordings.ts'
  const recorded=existsSync(timings)?await server.ssrLoadModule('/'+timings):undefined
  const tickets=Array.from({length:6},(_,i)=>({from:0,to:3,style:2145+i,paid:true}))
  const people=cast(tickets)
  const castByVoice=new Map([...people.values()].map(person=>[person.voice,{person,...tailor(person)}]))
  let serial=0
  const play=(take,envelope,duration=1)=>{
    const {fig:f,performance:act,person}=castByVoice.get(take.voice)
    const q={name:person.name,id:person.id,x:-.503,y:1.77,z:1.232,gesture:person.handover.hand,reaction:'',event:'idle',time:0}
    const line={...q,...take,serial:++serial,duration,elapsed:0}
    const frames=[]
    const n=Math.round(60*duration)
    f.focus=true
    for(let j=0;j<n;j++){
      line.elapsed=duration*j/n
      const t=17.256+line.elapsed
      act.step(f,q,undefined,{position:'wheel'},duration/n,t,line,envelope)
      f.update(duration/n,t)
      assert.equal(f.lips.active,true,'Speaking actor uses an arbitrary sine jaw')
      const {jaw,rounding,teeth}=f.lips
      assert.ok(jaw>=0&&jaw<=1&&rounding>=-1&&rounding<=1&&teeth>=0&&teeth<=1,'Out of range at '+take.key)
      frames.push({jaw,rounding,teeth,visible:f.portrait.lips.centre.scale.y})
    }
    act.step(f,q,undefined,{position:'wheel'},1/60,17.256+duration,null)
    f.update(1/60,17.256+duration)
    assert.ok(!f.lips.active,'A rider kept speaking after '+take.key)
    return frames
  }
  const sample=(text,...args)=>play({voice:'june',key:'sample'+serial,text,topic:'solo',direction:''},...args)
  const sustained=[.63,.78,.74,.78,.83,.89,.75]
  const middle=frames=>frames[Math.floor(frames.length/2)]
  assert.ok(middle(sample('Mmmm',sustained)).jaw<.08,'Bilabial should close the lips')
  assert.ok(middle(sample('Oh',sustained)).rounding>.53,'Oh needs rounded lips')
  assert.ok(middle(sample('See',sustained)).rounding<-.4,'Smile vowel did not spread')
  assert.ok(sample('Fifths',sustained).some(v=>v.teeth>.5),'Sibilants and labiodentals need teeth')
  const gate=Array.from({length:100},(_,i)=>i<14||i>=84||i>=42&&i<57?0:.72)
  const hush=sample('Oh, hello again.',gate,2)
  assert.ok(hush.slice(0,12).concat(hush.slice(53,64),hush.slice(106)).every(v=>!v.jaw&&!v.teeth),
    'Leading, internal or trailing silence moved the mouth')
  assert.ok(hush.slice(17,46).some(v=>v.jaw>.25))
  assert.ok(hush.some(v=>v.visible>.4),'No movement reached the mouth mesh')
  assert.ok(sample('Hello.',[0,0,0]).every(v=>v.jaw===0&&v.teeth===0))
  assert.deepEqual(sample('You know?').map(({jaw})=>jaw),sample('You know?').map(({jaw})=>jaw))
  let shapes=0,takes=0
  for(const take of speech){
    const duration=.5+.32*take.text.split(/\s+/).length
    const versions=[[undefined,duration],[gate,duration]]
    if(recorded){
      const {durations,envelopes}=recorded
      assert.ok(envelopes[take.key]?.length&&durations[take.key]>0,'Missing clip '+take.key)
      versions.push([envelopes[take.key],durations[take.key]])
    }
    for(const [env,seconds] of versions){
      const frames=play(take,env,seconds)
      assert.ok(frames.some(f=>f.jaw>.24),'No vowels at '+take.key)
      assert.ok(frames.some(f=>f.jaw<.12),'No closures at '+take.key)
      assert.ok(frames.some(f=>Math.abs(f.rounding)>.15||f.teeth>.25),'No articulation at '+take.key)
      shapes+=frames.length
      takes++
    }
  }
  for(const {fig} of castByVoice.values())fig.dispose()
  console.log('Lip shapes',shapes,'frames ·',takes,'takes with and without amplitude data')
} finally {await server.close()}
