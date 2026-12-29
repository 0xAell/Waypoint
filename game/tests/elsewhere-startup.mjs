import assert from 'node:assert/strict'
import {inspect} from './elsewhere-browser.mjs'

await inspect(724,408,async page=>{
  const report=await page.evaluate(async()=>{
    const {city,renderer,THREE:T}=window.waypoint
    const {Landscape,destinations}=await import('/src/elsewhere/landscape.ts')
    const {elevation}=await import('/src/manhattan/line.ts')
    const check=(ok,why)=>{if(!ok)throw Error(why)}
    city.start(2,1,328)
    const d=city.duty,D=d.district,b=d.bus,cam=city.street.camera
    const m=new Landscape(D)
    const scene=D.scene
    const ordinary=scene.children.length
    cam.position.set(b.x-.89,elevation(b.z)+4.7,b.z-14)
    cam.lookAt(b.x,elevation(b.z)+2.58,b.z+6)
    cam.updateMatrixWorld(true)
    const target=new T.WebGLRenderTarget(316,176,{type:T.HalfFloatType})
    const scratch=new T.WebGLRenderTarget(4,4)
    const memory=()=>[renderer.info.memory.geometries,renderer.info.memory.textures,renderer.info.programs.length]
    let clock=22
    function frame(place,phase,eco=false,draw=true,restored=false){
      clock+=.074
      renderer.shadowMap.enabled=!eco
      D.update(b,1/60,clock,eco,restored)
      m.update(place,phase,b,clock,eco,restored)
      check(m.place===place,'The destination changed while preparing '+place)
      check(m.substituted===(phase>=.5)&&D.scenery.visible!==m.substituted,'Two eras at once or an incomplete world')
      renderer.setRenderTarget(scratch)
      renderer.shadowMap.needsUpdate=true
      const draws=renderer.info.render.calls,fog=scene.fog
      m.render(renderer,cam,eco)
      check(scene.fog===fog,'Preparation changed the active weather')
      if(restored)check(renderer.info.render.calls>draws,'Restoring a frozen clock lost the lake reflection')
      check(renderer.getRenderTarget()===scratch&&renderer.shadowMap.needsUpdate,'Preparation stole a target or the shadow update')
      renderer.setRenderTarget(null)
      if(draw){
        if(!eco)renderer.setRenderTarget(target)
        renderer.render(scene,cam)
        renderer.setRenderTarget(null)
      }
      if(!place){
        check(scene.children.length===ordinary,'A cancelled departure left its scenery behind')
        return 0
      }
      const site=scene.getObjectByName(destinations[place])
      check(site&&site.visible===m.substituted,'A hidden visit lost its root')
      return site.children.length
    }
    frame(null,0)
    frame(null,0,true)
    frame(null,0)
    // Observe only programs created by compile during a hidden visit.
    // Resolving locations on the visible draw would leave a driver stall.
    const programs=new Set(),resolved=new Set()
    const compile=renderer.compile
    renderer.compile=function(...args){
      const queue=this.info.programs,from=queue.length
      const result=compile.apply(this,args)
      for(const shader of queue.slice(from)){
        const first=shader.getUniforms
        programs.add(shader)
        shader.getUniforms=function(){
          resolved.add(this)
          this.getUniforms=first
          return first.call(this)
        }
      }
      return result
    }
    const results=[]
    for(const [i,place] of Object.keys(destinations).entries()){
      const eco=i%2===1
      programs.clear();resolved.clear()
      const atHome=memory()
      const first=frame(place,.001,eco)
      const steps=new Set([first])
      for(let k=1;k<=47;k++){
        const f=k/96
        steps.add(frame(place,f*f*(3-2*f),eco,k%7===2))
        if(k%3===0)await new Promise(requestAnimationFrame)
      }
      const before=memory()
      const ready=frame(place,.49,eco)
      const warmed=resolved.size,pending=programs.size-warmed
      let casters=0,cold=0
      if(!eco)scene.getObjectByName(destinations[place]).traverse(o=>{
        const depth=o.customDepthMaterial
        if(!depth||!o.castShadow)return
        casters++
        const key=depth.customProgramCacheKey()
        depth.customProgramCacheKey=()=>key
        const original=depth.onBeforeCompile
        depth.onBeforeCompile=function(...args){cold++;return original.apply(this,args)}
      })
      const whole=frame(place,.5,eco)
      frame(place,1,eco)
      const active=memory()
      frame(null,0,eco)
      const free=memory()
      results.push({place,eco,first,steps:steps.size,ready,whole,warmed,pending,casters,cold,atHome,before,active,free})
      // A departure may be called off at any point in the bank.
      frame(place,.001,eco)
      frame(place,.013,eco)
      frame(place,.029,eco)
      frame(null,0,eco)
      check(memory().join()===free.join(),'Cancelling partway retained resources for '+place+' '+[...free,'to',...memory()])
      // A restored shift can start inside a fully visible destination.
      check(frame(place,1,eco)===whole,'A resumed journey exposed a half-built world')
      frame(null,0,eco)
      check(memory().join()===free.join(),'Repeated visits accumulated resources for '+place+' '+[...free,'to',...memory()])
    }
    renderer.compile=compile
    frame('alpine',1,false,true,true)
    const before=cam.clone()
    const loss=renderer.getContext().getExtension('WEBGL_lose_context')
    window.resetOnPass={loss,frame,m,target,scratch,cam,before}
    loss?.loseContext()
    return {results,canLose:!!loss}
  })
  console.table(report.results)
  for(const result of report.results){
    const {place,first,steps,ready,whole}=result
    if(!result.eco)assert.ok(result.casters>=2&&result.cold===0,place+' deferred wind and fabric shadows until the swap')
    assert.ok(whole>15&&first<whole/3&&steps>=3,'Departure built '+place+' in a single frame')
    assert.equal(ready,whole,place+' was still building in the middle of the crossing')
    const {atHome,before,active,free,warmed,pending}=result
    // This first view includes the full row of tinted facade instances.
    // Their shadow variant used to link only after the street appeared.
    if(place==='past')assert.equal(active[2],before[2],'Historic street linked a program on arrival')
    assert.ok(warmed>=5&&warmed>=pending,place+' left first-use program setup for the swap')
    assert.ok(before[2]-atHome[2]>=Math.max(5,(active[2]-free[2])*.55),place+' deferred shader compilation until the swap')
    assert.ok(before[1]-atHome[1]>=Math.max(2,(active[1]-free[1])*.62),place+' deferred its maps until the swap')
  }
  if(report.canLose){
    await page.waitForSelector('#problem:not([hidden])')
    await page.evaluate(()=>window.resetOnPass.loss.restoreContext())
    await page.waitForSelector('#problem[hidden]',{state:'attached'})
  }
  await page.evaluate(()=>{
    const {loss,m,frame,target,scratch,cam,before}=window.resetOnPass
    cam.copy(before)
    if(!m.substituted||!frame('alpine',1,false,true,!!loss))throw Error('A graphics interruption stranded the bus')
    frame(null,0)
    m.dispose()
    scratch.dispose()
    target.dispose()
    delete window.resetOnPass
  })
})
