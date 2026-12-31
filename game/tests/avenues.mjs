import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { quietPage } from './quiet.mjs'

const server=await createServer({server:{host:'127.0.0.1',port:0,open:false,watch:null,hmr:false},logLevel:'error'})
let browser
try{
  await server.listen()
  browser=await chromium.launch({headless:true,args:['--mute-audio','--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
  const page=await browser.newPage({viewport:{width:1392,height:815}})
  await page.addInitScript(quietPage)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.stack))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  await page.goto(server.resolvedUrls.local[0]+'?manual&depot',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.waypoint).catch(err=>{throw new Error(errors.join('\n')||err.message)})
  await page.keyboard.press('Enter')
  assert.equal(await page.locator('.ms-pick').count(),3,'Default keyboard action must open Manhattan duty')
  await page.locator('[data-city=home]:visible').first().click()
  await page.goto(server.resolvedUrls.local[0]+'?manual&link#13P',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.waypoint)
  assert.equal(await page.locator('.ms-pick[aria-pressed=true][data-city=choose-1]').count(),1,'Direct route link lost')
  await page.locator('[data-city=home]:visible').first().click()
  // Public deep links return to the single Play screen. The independent
  // route selector and its route cards are still available at the depot.
  await page.locator('#hud .wp-play').waitFor({state:'visible'})
  await page.goto(server.resolvedUrls.local[0]+'?manual&depot',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.waypoint)
  await page.locator('#hud .city-start').click()
  assert.equal(await page.locator('.ms-pick').count(),3)
  await page.locator('[data-city=choose-2]').click()
  await page.locator('[data-city=sky-2]').click()
  assert.equal(await page.locator('.ms-panel [data-city=course]').getAttribute('aria-pressed'),'false')
  await page.locator('.ms-panel [data-city=assist]').click()
  await page.locator('[data-city=inspect]').click()
  await page.evaluate(()=>{
    const {city:c,run}=window.waypoint
    const d=c.duty
    const psi=d.model.root.getObjectByName('Reservoir psi')
    const rpm=d.model.root.getObjectByName('Engine rpm')
    const read=(n,max)=>max*(.72-n.rotation.z/Math.PI)/1.44
    if(!psi||!rpm)throw Error('No working air gauge or tachometer')
    if(Math.abs(read(psi,150)-119)>.1)throw Error('Gauge cold start')
    if(d.model.blindLine!=='13L'||d.model.blindText!=='THE LONG RUN')throw Error('Long run missing from the blind')
    for(let i=0;i<4;i++){
      if(!c.check||c.check.index!==i)throw Error('Wrong check')
      c.act('exercise');run(.2)
      if(i<2&&c.street.flashers.lit!==(i===0?-1:1))throw Error('Indicator not visible')
      if(i===2&&d.model.doors<=0)throw Error('Stepwell did not open')
      if(i===3&&d.gear.psi>=114)throw Error('Service brake did not draw air')
      if(d.status!=='parked'||d.coach.seated||!d.bus.locked)throw Error('Boarding during walkaround')
      run(2.1)
      if(Math.abs(read(psi,150)-d.gear.psi)>.09||Math.abs(read(rpm,3000)-d.gear.rpm)>2)throw Error('Instrument readings disagree with vehicle')
      c.act('exercise')
    }
    if(c.check||d.model.doors||d.testBrake||d.turn||d.gear.psi<112)throw Error('Pre-trip reset')
    window.issues=[]
    if(d.time>.04 || !(d.roadTime>8.9))issues.push('Inspection ate into the passenger schedule')
    c.act('pause');c.act('leave');c.act('home')
  })
  await page.locator('#hud .city-start').click()
  await page.locator('[data-city=begin]').click()
  const look=()=>page.evaluate(()=>{
    const {city:c,THREE,run,draw}=waypoint
    run(.51);draw()
    const {camera,model}=c.street
    const q=model.body.getWorldQuaternion(new THREE.Quaternion()).invert()
    return camera.getWorldDirection(new THREE.Vector3()).applyQuaternion(q).x
  })
  for(const [key,direction] of [['BracketLeft',-1],['BracketRight',1]]){
    await page.keyboard.down(key)
    const x=await look()
    await page.keyboard.up(key)
    const center=await look()
    if(x*direction<.8||Math.abs(center)>.05)await page.evaluate(()=>issues.push('Side check or return failed'))
  }
  await page.evaluate(()=>{
    const {city:c,input,run,draw,game}=window.waypoint
    const ok=(yes,msg)=>{if(!yes)throw Error(msg)}
    const a=k=>input.onAction(k)
    const d=c.duty
    Object.assign(window,{c,input,run,draw,game,ok,a})
    ok(d.gear.psi>95&&c.street.flashers,'Air & lamps not fitted')
    d.signal(1);run(.07);ok(c.street.flashers.lit===1,'Right signal not working');d.signal(1)
    ok(!c.steering&&!c.training&&d.sky===2&&d.line.code==='13L','Driver selection lost')
    ok(d.model.head.name==='Evelyn Price'&&d.model.root.getObjectByName('mph'),'Operator or US dial missing')
    input.stick.forward=1;run(1)
    ok(Math.abs(d.bus.v)<.01,'Pulled away before the first boarding')
    a('doors');run(.48);a('doors');run(2)
    ok(d.bus.locked&&d.status==='loading'&&d.coach.seated===0,'Door interlock dropped while boarding')
    run(32,()=>d.status==='approach')
    // The manifest is random and the near-side traffic light may be red
    // when boarding finishes. Start on a fresh green in manual mode.
    input.clear()
    run(70,()=>d.guidance.color==='red')
    run(36,()=>d.guidance.color==='green')
    input.stick.forward=1;run(4)
    ok(d.bus.v>3,'Service cannot leave '+JSON.stringify([d.bus.v,d.bus.brake,d.gear,d.flash,d.guidance,d.crashes,d.status]))
    const dial=d.model.root.getObjectByName('Engine rpm')
    ok(Math.abs(3000*(.72-dial.rotation.z/Math.PI)/1.44-d.gear.rpm)<100&&d.gear.rpm>1080,'Tachometer did not follow engine')
    a('doors');ok(!d.model.doorTarget,'Door opened in motion')
    input.clear();input.stick.back=1;run(5)
    ok(Math.abs(d.bus.v)<.02,'Brake pedal did not hold')
    input.stick.back=0;run(.5);input.stick.back=1;run(1)
    ok(d.bus.backing&&d.bus.v<0,'Fresh reverse press did not engage')
    input.stick.hold=true;input.stick.forward=1;run(.86)
    if(d.bus.backing||Math.abs(d.bus.v)>.02||d.bus.brake<.98||d.bus.throttle>.01)issues.push('Emergency brake lost priority')
    ok(!issues.length,issues.join(' / '))
    input.clear();a('pause')
    const t=d.time
    run(5);ok(d.time===t,'Cab clock running under menu')
    a('pause');a('assist');a('course')
    ok(c.steering&&c.training,'Assist toggles failed')
    a('pause');c.act('leave');c.act('home')
    ok(game.mode==='title'&&!c.duty,'Duty still running after quit')
    ok(c.log.length===0,'Abandoned duty counted')
  })
  for(const [line,weather,seed] of [[2,2,72612],[1,1,5214],[0,0,7]]){
    await page.locator('#hud .city-start').click()
    const state=await page.evaluate(([l,w,s])=>{
       c.start(l,w,s)
       const d=c.duty
       const count=d.boardings.length
       const guest=d.boardings.find(p=>p.guest)
       ok(d.gap.exact,'Misplaced vehicle at start')
       ok(!d.visitor,'Visitor outside the bus')
       for(let i=0;i<4;i++){draw();a('camera');run(.2)}
       return {count,guest,stops:d.timetable.length}
    },[line,weather,seed])
    for(let i=0;i<state.stops;i++){
      await page.evaluate(i=>{
        const d=c.duty
        input.stick.forward=1
        if(i)run(220,()=>d.gap.can)
        input.stick.forward=0
        ok(d.index===i&&d.gap.can,'Bad berth '+i+' '+JSON.stringify([d.index,d.gap,d.crashes]))
        a('doors');run(.3);a('doors')
        run(50,()=>!d.active||d.status==='approach')
        ok(d.status==='approach'||d.status==='finished','Trapped at '+i)
        ok(d.coach.clear||d.coach.waiting>0,'Unsafe interlock release')
        if(i===5||!d.active)draw()
      },i)
    }
    const q=await page.evaluate(()=>{
      const d=c.duty,score=d.score()
      ok(d.coach.exits===score.aboard&&d.coach.seated===0,'Passengers aboard at finish')
      ok(c.log[0].code===score.code,'Duty did not persist')
      ok(game.mode==='paused','Report did not pause')
      const data=score.detail
      ok(data.every(row=>row.meter?.mph>=0&&row.meter?.wait>=0),'Missing stop data')
      ok(data.reduce((n,row)=>n+row.meter.board,0)===score.aboard&&data.at(-1).meter.load===0,'Wrong occupancy in stops')
      ok(data.reduce((n,row)=>n+row.meter.exit,0)===score.aboard,'Missing exits in stops')
      delete score.detail
      return score
    })
    await page.locator('.ms-panel [data-city=timetable]').click()
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator('.ms-panel [data-city=export]').click()])
    const csv=(await import('node:fs')).readFileSync(await download.path(),'utf8')
    assert.equal(csv.trim().split('\n').length,state.stops+1)
    assert.ok(download.suggestedFilename().startsWith('Waypoint-'+q.code+'-'))
    console.log(q)
    assert.equal(q.calls,state.stops)
    assert.equal(q.exact,q.calls)
    assert.equal(q.aboard,state.count)
    assert.equal(!!q.visit,!!state.guest)
    assert.equal(q.crashes+q.red+q.missed+q.tows+q.speeding,0)
    assert.equal(q.rough,0,'A trained run should slow down before triggering a pedestrian emergency brake')
    assert.ok(q.onTime>=q.calls*.68,'Timetable is out of step with the road')
    await page.locator('[data-city=home]').click()
  }
  await page.locator('#hud .city-start').click()
  await page.evaluate(()=>{
    c.start(0,0,7)
    const d=c.duty,t=d.time
    ok(!d.boardings.some(p=>p.guest),'No quiet shift after a visitation')
    a('rear');run(1)
    ok(waypoint.journey.active&&waypoint.journey.phase==='walk','Aisle unavailable')
    draw()
    ok(d.time>t+.9&&d.relief.position==='aisle','Relief did not start behind the Long Aisle')
  })
  await page.locator('.back-cab').click()
  await page.evaluate(()=>{
    run(.4);draw()
    ok(c.live&&game.mode==='drive'&&!waypoint.journey.active,'Failed to resume the original shift')
    ok(c.duty.index===0,'Driver returned to wrong street')
  })
  assert.deepEqual(errors,[])
  console.log('Verified three circuits, interlocks, report, passenger totals, controls and a parked aisle visit.')
} finally {
  await browser?.close()
  await server.close()
}
