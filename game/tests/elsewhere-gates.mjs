import assert from 'node:assert/strict'
import {inspect} from './elsewhere-browser.mjs'

await inspect(688,466,async page=>{
  const park=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {park}=await import('/src/elsewhere/park.ts')
    const {elevation}=await import('/src/manhattan/line.ts')
    const site=new Site('past',0)
    const world=new T.Scene()
    world.background=new T.Color(0x3b4868)
    world.fog=new T.FogExp2(0xaaa39b,.0023)
    world.add(site.root,new T.AmbientLight(0xf7fcff,Math.PI))
    for(const _ of park(site,[],()=>{})){}
    const w=272,h=174
    const view=new T.OrthographicCamera(-18,18,11.5,-11.5,.01,129)
    const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const draw=()=>{
      renderer.setRenderTarget(target)
      renderer.render(world,view)
      const bytes=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(target,0,0,w,h,bytes)
      renderer.setRenderTarget(null)
      return bytes
    }
    const changed=(a,b)=>{
      let count=0
      for(let j=0;j<a.length;j+=4)if(Math.abs(a[j]-b[j])>7)count++
      return count
    }
    const rows=[]
    for(const z of [-2874.7,-1407.65,-896]){
      const bus={x:-4,z,yaw:0}
      const y=elevation(z)
      view.position.set(-5,y+9.5,z-1.1)
      view.lookAt(-29,y+4.9,z)
      site.update(bus,6.31,false,false)
      const fields=['Exposed schist','Autumn thickets','Roadside sedges']
      const layers=fields.map(name=>site.root.getObjectByName(name)).filter(Boolean)
      const show=o=>{o.visible=true}
      const hide=o=>{o.visible=false}
      const plan=name=>{
        const o=site.root.getObjectByName(name)
        return Array.from({length:o.count},(_,i)=>{
          const m=new T.Matrix4()
          o.getMatrixAt(i,m)
          return new T.Vector3().setFromMatrixPosition(m)
        })
      }
      const steps=plan('Granite piers')
      const hung=plan('Walk lanterns').some(p=>Math.abs(p.z-z)<149&&!steps.some(k=>p.distanceTo(k)<.004))
      const base=draw()
      const effect=layers.map(o=>{
        hide(o)
        const coverage=changed(base,draw())
        show(o)
        return coverage
      })
      const isolate=()=>{
        for(const o of site.root.children)if(!layers.includes(o)&&o.name!=='View ranges')hide(o)
      }
      isolate()
      const before=draw()
      site.update(bus,7.13,false,false)
      isolate()
      const wind=changed(before,draw())
      site.update(bus,9,true,true)
      isolate()
      const settled=draw()
      site.update(bus,14,true,true)
      isolate()
      const frozen=changed(settled,draw())===0
      for(const o of site.root.children)show(o)
      rows.push({effect,wind,frozen,hung})
    }
    target.dispose()
    site.dispose()
    return rows
  })
  console.table(park)
  assert.ok(park.every(row=>!row.hung),'An unsupported lantern floats above the park wall')
  assert.ok(park.every(row=>row.effect.length===3),'1936 is missing an understory')
  for(const i of [0,1,2])assert.ok(park.reduce((sum,p)=>sum+p.effect[i],0)>63,'An invisible planting')
  assert.ok(park.every(row=>row.wind>11&&row.frozen),'The meadow wind ignores the motion switch')

  const trees=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {trees}=await import('/src/elsewhere/deciduous.ts')
    const {pin}=await import('/src/elsewhere/props.ts')
    const w=192,h=232
    const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const world=new T.Scene()
    world.background=new T.Color(0x2c5367)
    world.add(new T.AmbientLight(0xffffff,Math.PI))
    const rows=[]
    for(const place of ['past','future']){
      const site=new Site(place,0)
      world.add(site.root)
      const stages=Array.from(trees(site,[pin(0,0,0)],[])).length
      const view=new T.OrthographicCamera(-4.8,4.8,10.6,-1,.01,132)
      view.position.set(0,0,18)
      view.lookAt(0,0,0)
      const draw=(time,frozen,far=false)=>{
        site.update({x:0,z:far?89:0,yaw:0},time,false,frozen)
        renderer.setRenderTarget(target)
        renderer.render(world,view)
        const b=new Uint8Array(w*h*4)
        renderer.readRenderTargetPixels(target,0,0,w,h,b)
        renderer.setRenderTarget(null)
        return b
      }
      const base=draw(2,false),swung=draw(3,false)
      let rustle=0
      for(let i=0;i<base.length;i+=4)if(Math.abs(swung[i]-base[i])>9)rustle++
      const a=draw(8,true),b=draw(17,true)
      const still=a.every((v,i)=>v===b[i])
      const far=draw(18,true,true)
      let box=0,low=0,tips=0
      for(let i=0;i<far.length;i+=4){
        if(far[i]===far[0])continue
        box++
        const y=i/(w*4*h)
        if(y<.31)low++
        if(y>.53&&y<.81)tips++
      }
      const near=site.root.getObjectByName('Wind in the leaves')
      const trunk=site.root.getObjectByName('Hardwood trunks')
      const shadows=!!near.customDepthMaterial&&!!trunk.customDepthMaterial
      view.left=-.73;view.right=.73;view.top=2.43;view.bottom=.69
      view.updateProjectionMatrix()
      const detail=draw(21,false)
      const tones=new Set()
      for(let y=11;y<h-11;y++)for(let x=w*.5-6;x<=w*.5+6;x++){
        const j=(y*w+x)*4
        tones.add(detail[j])
      }
      rows.push({place,rustle,shadows,still,box,tones:tones.size,low,tips,stages})
      site.dispose()
    }
    target.dispose()
    return rows
  })
  console.table(trees)
  for(const {place,rustle,shadows,still,box,tones,low,tips,stages} of trees){
    assert.ok(rustle>200&&shadows&&still,place+' is missing a gust or its matching shadow')
    assert.ok(tones>21,place+' has no variation along a hardwood trunk')
    assert.ok(tips>2.37*low&&stages>=4,place+' has upside-down crowns or all three crowns prepared at once')
    assert.ok(box>5300&&box<17000,place+' loses the crown as a tree recedes')
  }
  const cabs=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {coaches}=await import('/src/elsewhere/carriage.ts')
    const {meadow}=await import('/src/elsewhere/meadow.ts')
    const w=324,h=152
    const scene=new T.Scene()
    scene.background=new T.Color(0x29303b)
    scene.add(new T.AmbientLight(0xf3f9ff,Math.PI))
    const site=new Site('past',0)
    scene.add(site.root)
    const mesh=meadow()
    let step=mesh.next()
    while(!step.done)step=mesh.next()
    for(const _ of coaches(site,step.value)){}
    const horse=site.root.getObjectByName('Harness horses')
    const eye=new T.OrthographicCamera(-4.05,4.05,1.9,-1.9,.1,70)
    const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const draw=(t,frozen)=>{
      const bus={x:-4.1,z:-2870,yaw:0}
      site.update(bus,t,false,frozen)
      const frame=new T.Matrix4()
      let closest=Infinity
      for(let k=0;k<horse.count;k++){
        const m=new T.Matrix4()
        horse.getMatrixAt(k,m)
        const e=m.elements,d=(e[12]-bus.x)**2+(e[14]-bus.z)**2
        if(d<closest){closest=d;frame.copy(m)}
      }
      const at=(x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(frame)
      eye.position.copy(at(15,1.3,-1.3))
      eye.lookAt(at(0,1.3,-1.3))
      renderer.setRenderTarget(target)
      renderer.render(scene,eye)
      const pixels=new Uint8Array(4*w*h)
      renderer.readRenderTargetPixels(target,0,0,w,h,pixels)
      renderer.setRenderTarget(null)
      return pixels
    }
    const a=draw(31,false),b=draw(31.176,false)
    let movement=0,near=0
    for(let y=18;y<66;y++)for(let x=0;x<w;x++){
      const i=(y*w+x)*4
      if(Math.abs(a[i]-a[0])>7)near++
      if(Math.abs(a[i]-b[i])>19)movement++
    }
    const stable=draw(17,true),later=draw(22,true)
    const still=stable.every((v,i)=>v===later[i])
    target.dispose()
    step.value.g.dispose()
    site.dispose()
    return {movement,near,still}
  })
  console.table(cabs)
  assert.ok(cabs.near>975&&cabs.movement>239&&cabs.still,'Coach wheels or hocks ignore the park motion setting')
  const sales=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {vendors,newsstandSites}=await import('/src/elsewhere/vendors.ts')
    const site=new Site('past',0)
    const scene=new T.Scene()
    scene.background=new T.Color(0x2a2e40)
    scene.add(site.root,new T.AmbientLight(0xf3faff,Math.PI))
    for(const _ of vendors(site)){}
    const w=256,h=192
    const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const eye=new T.OrthographicCamera(-1.953,1.953,1.465,-1.465,.01,33)
    const delta=(a,b)=>{
      let n=0
      for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])>9)n++
      return n
    }
    const rows=[]
    for(const {x,y,z,kind} of newsstandSites().slice(-2)){
      const bus={x:-4,z,yaw:0}
      const draw=(time,reduced=false,omit)=>{
        site.update(bus,time,false,reduced)
        if(omit)omit.visible=false
        eye.position.set(x+9,y+2.09,z-.54)
        eye.lookAt(x,y+1.417,z)
        renderer.setRenderTarget(target)
        renderer.render(scene,eye)
        const pixels=new Uint8Array(4*w*h)
        renderer.readRenderTargetPixels(target,0,0,w,h,pixels)
        renderer.setRenderTarget(null)
        return pixels
      }
      const a=draw(6)
      const grit=kind==='paper'?'Front pages':'Chestnut steam'
      const actor=scene.getObjectByName(grit)
      const detail=delta(a,draw(6,false,actor))
      actor.visible=true
      const moving=delta(a,draw(8.13))
      const paused=delta(draw(2,true),draw(3,true))
      rows.push({kind,detail,moving,paused})
    }
    site.dispose()
    target.dispose()
    return rows
  })
  console.table(sales)
  for(const {kind,detail,moving,paused} of sales){
    assert.ok(detail>38&&moving>31&&paused===0,'Missing merchandise or motion at the '+kind+' stand')
  }
  const flight=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {doves}=await import('/src/elsewhere/doves.ts')
    const {parkEntrances}=await import('/src/elsewhere/meadow.ts')
    const {Site}=await import('/src/elsewhere/site.ts')
    const {elevation}=await import('/src/manhattan/line.ts')
    const site=new Site('past',0)
    doves(site,[])
    const scene=new T.Scene()
    scene.background=new T.Color(0xfff2c5)
    scene.add(site.root,new T.AmbientLight(0xf4f8ff,2.4))
    const w=413,h=224
    const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const eye=new T.OrthographicCamera(-3.6,3.6,1.95,-1.95,.1,24)
    const gate=parkEntrances.at(-1),y=elevation(gate)+1.9
    eye.position.set(-1,y,gate)
    eye.lookAt(-12,y,gate)
    const draw=(t,d,still=false)=>{
      site.update({x:-4,z:gate-d,yaw:0},t,false,still)
      renderer.setRenderTarget(target)
      renderer.render(scene,eye)
      const pixels=new Uint8Array(4*w*h)
      renderer.readRenderTargetPixels(target,0,0,w,h,pixels)
      renderer.setRenderTarget(null)
      return pixels
    }
    const resting=draw(14,41)
    const forage=draw(15.67,25)
    draw(16.21,21)
    const lifting=draw(16.92,16)
    const moving=draw(16.961,15.8)
    const early=draw(20,9,true),late=draw(25,8,true)
    let ground=0,above=0,peck=0,flight=0
    for(let i=0;i<resting.length;i+=4){
      const row=Math.floor(i/(4*w))
      if(row<49&&resting[i]<193)ground++
      if(row>49&&lifting[i]<193)above++
      if(Math.abs(forage[i]-resting[i])>16)peck++
      if(Math.abs(moving[i]-lifting[i])>16)flight++
    }
    target.dispose()
    site.dispose()
    return {ground,above,peck,flight,frozen:early.every((v,i)=>v===late[i])}
  })
  console.table(flight)
  assert.ok(flight.ground>453&&flight.peck>157,'Pigeons lack a ground pose and pecking animation')
  assert.ok(flight.above>1023&&flight.flight>882&&flight.frozen,'The flock ignores the bus or reduced motion')
})
