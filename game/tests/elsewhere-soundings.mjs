import assert from 'node:assert/strict'
import {inspect} from './elsewhere-browser.mjs'

await inspect(749,423,async page=>{
  const survey=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {tenders}=await import('/src/elsewhere/tender.ts')
    const {water}=await import('/src/elsewhere/water.ts')
    const {impacts}=await import('/src/elsewhere/wash.ts')
    const {farms}=await import('/src/elsewhere/works.ts')
    const {transects,sounding}=await import('/src/elsewhere/sounding.ts')
    const site=new Site('tide',0)
    const engine=farms().find(q=>q.x<0)
    const route=transects([engine])[0]
    const hits=impacts()
    Array.from(tenders(site,[engine],hits))
    const hull=site.root.getObjectByName('Science catamarans')
    const lamps=site.root.getObjectByName('Launch lights')
    const wire=site.root.getObjectByName('Sampling wire')
    const drum=site.root.getObjectByName('Survey winches')
    const cage=site.root.getObjectByName('Sounding cages')
    if(!hull||!wire||!drum||!cage||!lamps)return null
    const all=[hull,wire,drum,cage,lamps]
    const mirror=all.every(o=>o.layers.isEnabled(27))
    const blank=new T.DataTexture(Uint8Array.from([255,255]),1,1,T.RGFormat)
    blank.needsUpdate=true
    water(site,blank,hits)
    const ocean=site.root.getObjectByName('Sea of Pelagos')
    const scene=new T.Scene()
    scene.add(new T.HemisphereLight(0xe9ffff,0xffe1ce,Math.PI),site.root)
    const w=444,h=244,target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const side=new T.OrthographicCamera(-6.16,6.16,4.75,-2.06,.1,125)
    const high=new T.OrthographicCamera(-15,15,8.24,-8.24,.1,125)
    function draw(eye){
      renderer.setRenderTarget(target)
      renderer.render(scene,eye)
      const data=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(target,0,0,w,h,data)
      renderer.setRenderTarget(null)
      return data
    }
    const bus={x:-4,z:engine.z,yaw:0}
    const {phase,leg,dwell}=route
    const t0=2*(leg+dwell)-phase
    const matrix=new T.Matrix4(),pos=new T.Vector3()
    const read=o=>{o.getMatrixAt(0,matrix);return pos.setFromMatrixPosition(matrix)}
    let hitsCast=0,error=0,twist=0,pitch=0,frames=0
    const old=new T.Matrix4()
    for(let t=0;t<2*(leg+dwell);t+=.0831){
      const p=sounding(route,t+t0)
      site.update(bus,t+t0,false,false)
      if(!hull.visible||hull.count!==1)continue
      frames++
      const expected=new T.Matrix4().makeRotationFromEuler(p.tilt).setPosition(p.x,p.y,p.z)
      read(hull)
      for(let j=0;j<16;j++)pitch=Math.max(pitch,Math.abs(expected.elements[j]-matrix.elements[j]))
      const pin=p.head.clone()
      pin.y-=p.rope*.5
      error=Math.max(error,pin.distanceTo(read(wire)),Math.abs(p.rope-matrix.elements[5]))
      pin.y-=p.rope*.5
      error=Math.max(error,pin.distanceTo(read(cage)))
      if(p.cast>.99)hitsCast++
      read(drum)
      expected.multiply(new T.Matrix4().makeRotationX(p.rope/.143)).setPosition(p.head)
      for(let j=0;j<16;j++)error=Math.max(error,Math.abs(expected.elements[j]-matrix.elements[j]))
      if(p.cast>.09&&p.cast<.97&&!matrix.equals(old))twist++
      old.copy(matrix)
    }
    const medium=t0+.12
    function boat(clock,still=false){
      site.update(bus,clock,false,still)
      ocean.visible=false
      const p=sounding(route,still?0:clock)
      side.position.set(p.x+24*Math.cos(p.yaw),p.y,p.z-24*Math.sin(p.yaw))
      side.lookAt(p.x,p.y,p.z)
      return draw(side)
    }
    const a=boat(medium),b=boat(t0+dwell*.51)
    const c=boat(medium,true),d=boat(t0+dwell*.51,true)
    let orange=0,frozen=0,cable=0,colors=new Set()
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const k=4*(w*j+i)
      if(a[k]>156&&a[k]-a[k+1]>31&&a[k+1]-a[k+2]>15)orange++
      if(a[k+1]>15)colors.add(a[k+1])
      if(i>.776*w&&i<.86*w&&Math.abs(a[k+1]-b[k+1])>23)cable++
      if(Math.abs(c[k]-d[k])>3)frozen++
    }
    function waterOnly(clock,on){
      site.update(bus,clock,false,false)
      for(const o of site.root.children)o.visible=o===ocean
      if(!on)hits.launch.value.set(0,0,0,0)
      const p=sounding(route,clock)
      high.position.set(p.x,p.y+50,p.z)
      high.up.set(Math.sin(p.yaw),0,Math.cos(p.yaw))
      high.lookAt(p.x,p.y,p.z)
      return draw(high)
    }
    const underway=t0+dwell+.217*leg
    const e=waterOnly(underway,true),f=waterOnly(underway,false)
    const g=waterOnly(t0+dwell*.511,true),i=waterOnly(t0+dwell*.511,false)
    let forward=0,stern=0,rest=0
    for(let k=0;k<e.length;k+=4){
      const along=(Math.floor(k/(4*w))/h-.5)*16.48
      if(e[k+1]-f[k+1]>14){
        if(along< -2.96)stern++
        if(along>4.47)forward++
      }
      if(Math.abs(i[k+1]-g[k+1])>14)rest++
    }
    site.update(bus,t0,false,false)
    const active=all.every(o=>o.visible&&o.count===1)&&hits.launch.value.lengthSq()>0
    site.update({x:4,z:-2801,yaw:0},t0,false,false)
    const culled=all.every(o=>!o.visible&&o.count===0)&&hits.launch.value.lengthSq()===0
    target.dispose()
    site.dispose()
    return {mirror,frames,hitsCast,twist,pitch,error,orange,cable,frozen,colors:colors.size,forward,stern,rest,active,culled}
  })
  console.log('Pelagos soundings',survey)
  assert.ok(survey&&survey.mirror&&survey.active&&survey.frames>618&&survey.culled,'A water survey is missing from the scene or its reflection')
  assert.ok(survey.hitsCast>58&&survey.twist>68&&survey.pitch<.0002&&survey.error<.0002,'A launch or its sampling rig ignores the water')
  assert.ok(survey.colors>115&&survey.orange>423&&survey.cable>77,'No deck detail or probe movement')
  assert.ok(survey.frozen===0,'The launch ignores reduced motion')
  assert.ok(survey.stern>570&&survey.forward<71&&survey.rest<51,'The propeller leaves no curved trail or its wake overtakes the hull')

  const keeper=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {farms,windmills}=await import('/src/elsewhere/works.ts')
    const {seaLevel}=await import('/src/elsewhere/water.ts')
    const site=new Site('tide',0)
    windmills(site)
    const house=site.root.getObjectByName('Turbine keepers')
    const beacon=site.root.getObjectByName('Platform beacons')
    const deck=site.root.getObjectByName('Intakes')
    if(!house||!deck||!beacon)return null
    const scene=new T.Scene()
    scene.add(site.root,new T.AmbientLight(0xffffff,Math.PI))
    const w=380,h=280,target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const {x,z,r}=farms().find(q=>q.x<0)
    const u=r/9
    const eye=new T.OrthographicCamera(-8*u,8*u,5.89*u,-5.89*u,.1,90)
    function exposure(clock,still=false){
      site.update({x:-4,z,yaw:0},clock,false,still)
      const y=seaLevel+6.82*u
      eye.position.set(x+41,y,z)
      eye.lookAt(x,y,z)
      renderer.setRenderTarget(target)
      renderer.render(scene,eye)
      const data=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(target,0,0,w,h,data)
      renderer.setRenderTarget(null)
      return data
    }
    const a=exposure(2.11),b=exposure(5.27)
    const c=exposure(13.4,true),d=exposure(2.2,true)
    let metal=0,windows=0,crew=0,sweep=0,still=0
    for(let j=0;j<h;j++)for(let i=0;i<w-1;i++){
      const y=.93+11.78*j/h
      const k=4*(j*w+i)
      const diff=Math.abs(a[k+1]-b[k+1])
      if(y>5&&y<5.9){
        if(Math.abs(a[k+1]-a[k+5])>19)windows++
        if(diff>9)crew++
      }else if(y>11.74&&y<12.16&&diff>24)sweep++
      if(y>2.9&&y<4.7&&Math.abs(a[k+1]-a[k+5])>9)metal++
      if(c[k+1]!==d[k+1])still++
    }
    const mirror=[house,beacon,deck].every(o=>o.layers.isEnabled(27))
    site.update({x:-4,z:z+163,yaw:0},0,false,false)
    const far=!deck.visible
    site.dispose()
    target.dispose()
    return {mirror,metal,windows,crew,sweep,still,far}
  })
  console.log('Intake watch',keeper)
  assert.ok(keeper?.far&&keeper.mirror&&keeper.still===0,'Deck equipment is missing from the near or reflected views')
  assert.ok(keeper.metal>777&&keeper.windows>165&&keeper.crew>72&&keeper.sweep>51,'No watch in the windows or moving warning light')
})
