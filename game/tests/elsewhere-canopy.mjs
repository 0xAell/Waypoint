import assert from 'node:assert/strict'
import {inspect} from './elsewhere-browser.mjs'

await inspect(710,400,async page=>{
  const rows=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {street}=await import('/src/elsewhere/road.ts')
    const {stations}=await import('/src/elsewhere/interchange.ts')
    const {pin}=await import('/src/elsewhere/props.ts')
    const {elevation}=await import('/src/manhattan/line.ts')
    const scene=new T.Scene()
    scene.add(new T.AmbientLight(0xffffff,Math.PI))
    const eye=new T.OrthographicCamera(-3,3,3,-3,.01,11)
    eye.up.set(0,0,-1)
    const n=264,data=[]
    const target=new T.WebGLRenderTarget(n,n,{colorSpace:T.SRGBColorSpace})
    const site=new Site('future',2)
    street(site)
    const selected=[stations[0],stations[12]]
    const trees=selected.map(q=>pin(q.shaft-2.689,elevation(q.z+13.2)+.17,q.z+13.2))
    const {mosaic}=await import('/src/elsewhere/mosaic.ts')
    mosaic(site,trees)
    scene.add(site.root)
    function view(x,z,off=[]){
      const y=elevation(z)
      eye.position.set(x,y+7,z)
      eye.lookAt(x,y,z)
      site.update({x,z,yaw:0},19.82,false,false)
      const hidden=off.map(name=>site.root.getObjectByName(name)).filter(Boolean)
      for(const o of hidden)o.visible=false
      renderer.setRenderTarget(target)
      renderer.render(scene,eye)
      const p=new Uint8Array(n*n*4)
      renderer.readRenderTargetPixels(target,0,0,n,n,p)
      renderer.setRenderTarget(null)
      for(const o of hidden)o.visible=true
      return p
    }
    function delta(a,b){
      let changed=0
      for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])>13)changed++
      return changed
    }
    for(const [index,q] of selected.entries()){
      const x=q.shaft-2.28,z=q.z+13.2
      const full=view(x,z)
      const ring=delta(full,view(x,z,['Irrigation grilles']))
      const arrow=delta(full,view(x,z,['Directions to lifts']))
      const floor=view(x,z,['Irrigation grilles','Directions to lifts'])
      let amber=0,aqua=0,change=0
      for(let j=6;j<n-7;j++)for(let i=34;i<n-29;i++){
        const k=4*(j*n+i)
        const red=floor[k],green=floor[k+1],blue=floor[k+2]
        if(red-green>21&&green-blue>19)amber++
        if(blue-red>37&&green-red>23)aqua++
        if(Math.abs(green-floor[k+4])>16)change++
      }
      data.push({avenue:index?'Madison':'Fifth',ring,arrow,amber,aqua,change})
    }
    target.dispose()
    site.dispose()
    return data
  })
  console.table(rows)
  for(const q of rows){
    assert.ok(q.amber>630&&q.aqua>460&&q.change>2000,'Missing tactile or illuminated inlay on '+q.avenue)
    assert.ok(q.ring>1810&&q.arrow>90,'Missing tree guards or wayfinding on '+q.avenue)
  }

  const result=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {walks}=await import('/src/elsewhere/walks.ts')
    const {nearBank}=await import('/src/elsewhere/watershed.ts')
    const {elevation,latitude}=await import('/src/manhattan/line.ts')
    const scene=new T.Scene()
    scene.add(new T.AmbientLight(0xffffff,Math.PI))
    scene.background=new T.Color(0x253742)
    const w=412,h=226
    const eye=new T.PerspectiveCamera(36,w/h,.034,400)
    const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const site=new Site('future',0)
    Array.from(walks(site,()=>{}))
    scene.add(site.root)
    const render=(z,t,reduced)=>{
      const home={x:-4.17,z,yaw:0}
      site.update(home,t,false,reduced)
      eye.position.set(-14.87,elevation(z)+1.37,z-4.71)
      eye.lookAt((nearBank(z)-17)*.5,elevation(z)+.59,z+2)
      renderer.setRenderTarget(target)
      renderer.render(scene,eye)
      const p=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(target,0,0,w,h,p)
      renderer.setRenderTarget(null)
      return p
    }
    const result={}
    for(const name of ['Shore meadow','Water garden blossoms']){
      const patch=site.root.getObjectByName(name)
      if(!patch)continue
      for(const q of site.root.children)if(q!==patch&&q.name!=='View ranges')q.layers.set(31)
      patch.layers.set(0)
      const id=name.split(' ')[0]
      let pixels=0,wind=0,hold=0,sites=0
      for(const i of [63,78,84,91,93,95]){
        const z=latitude(i)+22
        const a=render(z,5,false),b=render(z,6.11,false)
        const early=render(z,1.8,true),late=render(z,12,true)
        let count=0
        for(let j=0;j<a.length;j+=4){
          if(Math.abs(a[j+1]-55)+Math.abs(a[j]-37)>25)count++
          if(Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])>24)wind++
          if(early[j]!==late[j]||early[j+1]!==late[j+1])hold++
        }
        pixels+=count
        if(count>36)sites++
      }
      result[id]={pixels,wind,hold,sites}
    }
    target.dispose()
    site.dispose()
    return result
  })
  console.table(result)
  assert.ok(result.Shore&&result.Water,'The reservoir shore is bare')
  for(const [id,{pixels,wind,hold,sites}] of Object.entries(result)){
    assert.ok(pixels>(id==='Shore'?18876:624)&&wind>380&&sites>=4,'Sparse or static planting in '+id)
    assert.equal(hold,0,'Reduced motion left the flowers moving')
  }

  const foyers=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {canopy}=await import('/src/elsewhere/future.ts')
    const {towerLots}=await import('/src/elsewhere/canopy.ts')
    const w=472,h=248
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(37,w/h,.1,200)
    scene.add(new T.AmbientLight(0xffffff,.5))
    const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const site=new Site('future',2)
    const build=canopy(site,[],()=>{})
    scene.add(site.root)
    while(!site.root.getObjectByName('Atriums')&&!build.next().done){}
    build.return()
    const halls=site.root.getObjectByName('Atriums')
    let rooms=0,drift=0,still=0,contrast=0
    if(halls){
      const image=(q,t,stop=false)=>{
        const x=q.x-q.rx
        site.update({x,z:q.z,yaw:0},t,false,stop)
        camera.position.set(x-6.34,q.y+1.891,q.z)
        camera.lookAt(x,q.y+1.817,q.z)
        renderer.setRenderTarget(target)
        renderer.render(scene,camera)
        const px=new Uint8Array(w*h*4)
        renderer.readRenderTargetPixels(target,0,0,w,h,px)
        renderer.setRenderTarget(null)
        return px
      }
      for(const q of towerLots().filter(p=>p.side===1&&p.block>=90)){
        const a=image(q,1.24),b=image(q,2.143)
        const c=image(q,8.72,true),d=image(q,5.551,true)
        let motion=0
        for(let y=42;y<131;y++)for(let x=5;x<w-7;x++){
          const j=4*(w*y+x)
          if(Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2])>36)motion++
          if(Math.abs(a[j]-a[j+4])+Math.abs(a[j+1]-a[j+5])>26)contrast++
          if(c[j]!==d[j]||c[j+1]!==d[j+1]||c[j+2]!==d[j+2])still++
        }
        if(motion>248)rooms++
        drift+=motion
      }
    }
    site.dispose()
    target.dispose()
    return {rooms,drift,still,contrast}
  })
  console.table(foyers)
  assert.ok(foyers.rooms>=5&&foyers.drift>6300,'Empty glass podiums behind the arcades')
  assert.ok(foyers.contrast>9240,'Blank curtain walls around the moving walkways')
  assert.equal(foyers.still,0,'The walkways keep moving with reduced motion')

  const flight=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {airService}=await import('/src/elsewhere/taxi.ts')
    const {skyports,deckHeight}=await import('/src/elsewhere/skyports.ts')
    const {towerLots}=await import('/src/elsewhere/canopy.ts')
    const towers=towerLots()
    const route=skyports(towers).find(q=>q.path.block===93)
    const {x,y,z}=route.port
    const zero=route.period-route.offset
    const site=new Site('future',0)
    const prepare=airService(site,towers)
    if(prepare)Array.from(prepare)
    const scene=new T.Scene()
    scene.add(site.root,new T.AmbientLight(0xfff7de,Math.PI))
    scene.background=new T.Color(0x2d4754)
    const names=['River landings','Skyport passages','Flight boards','Arrival beacons',
      'Air taxis','Ducted fans','Taxi canopy','Cabin doors','Landing skids','Dock attendants','Battery links']
    const get=name=>site.root.getObjectByName(name)
    const missing=names.filter(k=>!get(k))
    if(missing.length)return {missing}
    const width=500,height=250
    const eye=new T.OrthographicCamera(-12,12,6,-6,.05,96)
    const target=new T.WebGLRenderTarget(width,height,{colorSpace:T.SRGBColorSpace})
    function image(age,off=[],still=false){
      site.update({x:-4.16,z,yaw:0},zero+age,false,still)
      for(const n of off)get(n).visible=false
      renderer.setRenderTarget(target)
      renderer.render(scene,eye)
      const px=new Uint8Array(width*height*4)
      renderer.readRenderTargetPixels(target,0,0,width,height,px)
      renderer.setRenderTarget(null)
      for(const n of off)get(n).visible=true
      return px
    }
    function nearest(name){
      const mesh=get(name)
      const pose=new T.Matrix4(),where=new T.Vector3(),matrix=new T.Matrix4()
      let distance=Infinity
      for(let j=0;j<mesh.count;j++){
        mesh.getMatrixAt(j,pose)
        where.setFromMatrixPosition(pose)
        const d=Math.hypot(where.x-x,where.z-z)
        if(d<distance){distance=d;matrix.copy(pose)}
      }
      return matrix
    }
    function delta(a,b){
      let n=0
      for(let k=0;k<a.length;k+=4){
        if(Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2])>26)n++
      }
      return n
    }
    eye.position.set(x+28,y+8,z-18)
    eye.lookAt(x+3,y+.8,z+2)
    const apron=image(3)
    const terminal=delta(apron,image(3,['River landings']))
    const slope=delta(apron,image(3,['Skyport passages']))
    const notice=delta(apron,image(3,['Flight boards']))
    const approach=delta(apron,image(3,['Arrival beacons']))
    eye.position.set(x+9,y+2.6,z)
    eye.lookAt(x,y+1.27,z)
    eye.zoom=2.43
    eye.updateProjectionMatrix()
    const shut=image(.1)
    const closed=nearest('Cabin doors')
    const ready=image(3)
    const open=nearest('Cabin doors')
    const body=nearest('Air taxis').elements
    const trolley=nearest('Dock attendants').elements.slice()
    const finger=nearest('Battery links')
    eye.position.set(x+12,y+4,z-7)
    eye.lookAt(x+2,y+1,z)
    const plugged=image(3)
    const clamp=delta(plugged,image(3,['Battery links']))
    const robot=delta(plugged,image(3,['Dock attendants']))
    image(11)
    const returning=nearest('Dock attendants').elements
    const travel=Math.hypot(returning[12]-trolley[12],returning[14]-trolley[14])
    const folded=!nearest('Battery links').equals(finger)
    eye.position.set(x+9,y+2.6,z)
    eye.lookAt(x,y+1.27,z)
    image(3)
    const skid=nearest('Landing skids').elements[13]
    const seal=delta(shut,image(.1,['Cabin doors']))
    const cockpit=delta(shut,image(.1,['Taxi canopy']))
    const fan=nearest('Ducted fans')
    image(.316)
    const speed=fan.equals(nearest('Ducted fans'))
    const breeze=delta(image(7,[],true),image(32,[],true))
    const result={terminal,slope,notice,approach,clamp,robot,travel,folded,seal,cockpit,breeze,speed,opening:delta(shut,ready),
      fixed:closed.equals(open),ground:Math.abs(y-skid),landing:Math.abs(body[13]-y-deckHeight)}
    target.dispose()
    site.dispose()
    return result
  })
  console.table(flight)
  assert.ok(!flight.missing,'Missing air service infrastructure')
  assert.ok(flight.terminal>9700&&flight.slope>1010&&flight.notice>360&&flight.approach>53,
    'A Water Garden air terminal is incomplete')
  assert.ok(flight.seal>530&&flight.cockpit>1070&&flight.opening>811&&!flight.fixed,'The flying cab never opens')
  assert.ok(flight.folded&&flight.travel>4.3&&flight.clamp>120&&flight.robot>345,'The loading cart cannot service the open cab')
  assert.ok(flight.ground<.011&&flight.landing<.011,'An air taxi floats above a berth')
  assert.ok(flight.breeze===0&&!flight.speed,'Rotor motion does not follow the duty clock')
})
