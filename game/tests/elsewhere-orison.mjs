import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {inspect} from './elsewhere-browser.mjs'

assert.ok(existsSync('src/elsewhere/crawler.ts'),'The survey rovers have wheels but no visible vehicle')

await inspect(790,442,async page=>{
  const terrain=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {canyon}=await import('/src/elsewhere/stone.ts')
    const {oreFields}=await import('/src/elsewhere/outpost.ts')
    const {elevation,latitude}=await import('/src/manhattan/line.ts')
    const site=new Site('ember',0)
    const rocks=[]
    for(const _ of canyon(site,()=>{},oreFields())){
      const n=site.root.children.filter(o=>o.name==='Distant spire').length
      if(n>0)rocks.push(n)
    }
    const staged=rocks.filter(n=>n===rocks.at(-1)).length
    const dunes=site.root.getObjectByName('Wind-carved plateau')
    if(!dunes)return []
    const scene=new T.Scene(),sun=new T.DirectionalLight(0xffdebe,3.16)
    sun.position.copy(site.light.direction)
    scene.add(dunes,sun,new T.HemisphereLight(0xffcfae,0xc66541,1.32))
    scene.background=new T.Color(0x05193d)
    const eye=new T.OrthographicCamera(-23,23,6,-4,.1,46)
    const w=448,h=122,target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const results=[]
    for(const x of [-43,75,205]){
      let raised=0,broken=0,detail=0,pixels=0
      for(const block of [62,77,83,91,95]){
        const z=(latitude(block)+latitude(block+1))*.5
        const y=elevation(z)
        site.update({x,z,yaw:0},37,false,false)
        eye.position.set(x,y+1.287,z-23)
        eye.lookAt(x,y,z)
        renderer.setRenderTarget(target)
        renderer.render(scene,eye)
        renderer.setRenderTarget(null)
        const data=new Uint8Array(w*h*4)
        renderer.readRenderTargetPixels(target,0,0,w,h,data)
        let low=Infinity,high=0
        for(let i=3;i<w-3;i++){
          let top=0
          for(let j=0;j<h;j++){
            const k=4*(j*w+i)
            if(data[k]<data[k+2]+22)continue
            top=j
            pixels++
            if(Math.abs(data[k+4]-data[k])>9)detail++
            if(j/h>.539)raised++
          }
          low=Math.min(low,top)
          high=Math.max(high,top)
        }
        if(high-low>11)broken++
      }
      results.push({x,raised,broken,detail,pixels,staged})
    }
    site.root.add(dunes)
    target.dispose()
    site.dispose()
    return results
  })
  console.table(terrain)
  assert.equal(terrain.length,3)
  for(const q of terrain){
    assert.ok(q.pixels>50000&&q.raised>4900&&q.broken>=4,'A flat expanse of sand at x='+q.x)
    assert.ok(q.staged>=4,'The whole scree field is laid on one approach step')
    assert.ok(q.detail>6000,'Unmarked sand under the support stations at x='+q.x)
  }

  const motion=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {erode}=await import('/src/elsewhere/wastes.ts')
    const {oreFields}=await import('/src/elsewhere/outpost.ts')
    const {workers}=await import('/src/elsewhere/crawler.ts')
    const {surveys,calibrate,patrol}=await import('/src/elsewhere/rover.ts')
    const site=new Site('ember',0)
    const build=erode(oreFields())
    let step=build.next()
    while(!step.done)step=build.next()
    const ground=step.value
    Array.from(workers(site,ground))
    const q=surveys().find(p=>p.block===95&&p.home<0)
    const plan=calibrate(q,ground)
    const zero=q.duration-q.offset
    const start=patrol(plan,zero)
    const names=['Field rovers','Rover tires','Survey struts','Survey optics','Rover running lamps','Rover contact','Rover tracks','Sampling arms','Core heads','Spiral augers','Wheel sand','Rock chips']
    const mesh=name=>site.root.getObjectByName(name)
    const missing=names.filter(name=>!mesh(name))
    if(missing.length)return {missing}
    const w=488,h=264
    const scene=new T.Scene(),sun=new T.DirectionalLight(0xffffff,2.38)
    sun.position.set(4,9,6)
    scene.add(site.root,sun,new T.AmbientLight(0xffe0c7,1.83))
    scene.background=new T.Color(0x192330)
    const camera=new T.OrthographicCamera(-3.46,3.46,1.87,-1.87,.1,24)
    camera.position.set(start.x+8.71,start.y+2.19,start.z+6.89)
    camera.lookAt(start.x,start.y+.549,start.z)
    const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    function image(age,off='',still=false){
      site.update({x:-4.16,z:start.z,yaw:0},zero+age,false,still)
      if(off)mesh(off).visible=false
      renderer.setRenderTarget(target)
      renderer.render(scene,camera)
      const pixels=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(target,0,0,w,h,pixels)
      renderer.setRenderTarget(null)
      if(off)mesh(off).visible=true
      return pixels
    }
    function delta(a,b){
      let n=0
      for(let i=0;i<a.length;i+=4){
        if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>24)n++
      }
      return n
    }
    const full=image(3.08)
    const pixels=names.map(name=>delta(full,image(3.08,name)))
    const turn=delta(full,image(5.851))
    const drift=delta(full,image(13.5))
    const stop=delta(image(0,'',true),image(6.24,'',true))
    let distance=0,orientation=0,wheels=0
    const matrix=new T.Matrix4(),where=new T.Vector3(),predicted=new T.Matrix4()
    for(let t=0;t<q.duration;t+=1.26){
      const rover=patrol(plan,zero+t)
      site.update({x:-4.16,z:start.z,yaw:0},zero+t,false,false)
      const bank=mesh('Rover tires')
      for(const wheel of rover.wheels){
        const {x,y,z,yaw,angle}=wheel
        const r=new T.Euler(angle,yaw,0,'YXZ')
        predicted.makeRotationFromEuler(r)
        let best=Infinity,error=0
        for(let j=0;j<bank.count;j++){
          bank.getMatrixAt(j,matrix)
          where.setFromMatrixPosition(matrix)
          const gap=Math.hypot(where.x-x,where.y-y,where.z-z)
          if(gap>best)continue
          best=gap
          error=Math.max(...predicted.elements.slice(0,12).map((v,i)=>Math.abs(matrix.elements[i]-v)))
        }
        distance=Math.max(distance,best)
        orientation=Math.max(orientation,error)
        wheels++
      }
    }
    const bit=()=>{
      const tool=mesh('Spiral augers')
      let near=Infinity,result=new T.Matrix4()
      for(let j=0;j<tool.count;j++){
        tool.getMatrixAt(j,matrix)
        const d=Math.abs(start.z-matrix.elements[14])
        if(d<near){result.copy(matrix);near=d}
      }
      return result
    }
    image(.021)
    const stowed=bit()
    image(3.637)
    const spin=bit()
    image(4.191)
    const rock=bit(),position=rock.elements
    const rotary=!rock.equals(spin)
    const depth=ground.height(position[12],position[14])-position[13]
    const reach=position[12]-stowed.elements[12]
    const sand=new T.Mesh(ground.grid,new T.MeshLambertMaterial({color:0xd7824f}))
    scene.add(sand)
    camera.position.set(start.x+4.92,start.y+6.47,start.z+2.13)
    camera.lookAt(start.x,start.y-.17,start.z)
    camera.zoom=.713
    camera.updateProjectionMatrix()
    const parked=image(1.3)
    const shadow=delta(parked,image(1.3,'Rover contact'))
    const vacant=image(14.3)
    const tracks=delta(vacant,image(14.3,'Rover tracks'))
    const lost=delta(vacant,image(14.3,'Rover contact'))
    const press=delta(image(4.31),image(4.31,'Wheel sand'))
    const dust=delta(image(10.53),image(10.53,'Wheel sand'))
    const calm=delta(image(2.22),image(2.22,'Wheel sand'))
    const freeze=delta(image(.4,'',true),image(33.31,'Wheel sand',true))
    image(4.31)
    const chips=mesh('Rock chips').count
    sand.material.dispose()
    target.dispose()
    ground.grid.dispose()
    site.dispose()
    return {pixels,turn,drift,stop,distance,orientation,wheels,shadow,tracks,lost,rotary,depth,reach,press,dust,calm,freeze,chips}
  })
  console.table(motion)
  assert.ok(!motion.missing,'The regolith survey team never appears')
  const [body,tire,strut,eye,lamps]=motion.pixels
  assert.ok(body>3900&&tire>3110&&strut>136&&eye>350&&lamps>44,'Incomplete six-wheel rover')
  assert.ok(motion.distance<.0004&&motion.orientation<.0001&&motion.wheels>115,'Rover tire rendering has lost contact or traction')
  assert.ok(motion.turn>180&&motion.drift>17000,'A survey head is locked in one position')
  assert.ok(motion.shadow>2670&&motion.tracks>5100&&motion.lost===0,'A rover floats above the sand or leaves no tracks')
  assert.ok(motion.pixels[7]>1020&&motion.pixels[8]>321&&motion.pixels[9]>124,'The arm has no auger')
  assert.ok(motion.rotary&&motion.depth>.19&&motion.depth<.2&&motion.reach>1,'The core sampler did not enter the dune')
  assert.ok(motion.dust>490&&motion.press>117&&motion.chips>4,'No disturbed grit at a tire or a moving core bit')
  assert.equal(motion.calm+motion.freeze,0,'Motionless rovers still raise dust')
  assert.equal(motion.stop,0,'Reduced motion still lets the rover wander')
  // Sample like-coloured cuttings from each finish in isolation. Following
  // a moving part must leave its scuffs, seams and paint in the same place.
  const coating=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {erode}=await import('/src/elsewhere/wastes.ts')
    const {oreFields,outpost}=await import('/src/elsewhere/outpost.ts')
    const {workers}=await import('/src/elsewhere/crawler.ts')
    const site=new Site('ember',0),lots=oreFields()
    const build=erode(lots)
    let step=build.next()
    while(!step.done)step=build.next()
    Array.from(workers(site,step.value))
    Array.from(outpost(site,[],()=>{},lots))
    const scene=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,.1,12)
    scene.add(new T.AmbientLight(0xfff4cd,2.2))
    const w=212,target=new T.WebGLRenderTarget(w,w,{colorSpace:T.SRGBColorSpace})
    function render(mesh,x){
      const move=new T.Matrix4().makeTranslation(x/mesh.scale.x,-x/mesh.scale.x,0)
      mesh.setMatrixAt(0,move)
      mesh.instanceMatrix.needsUpdate=true
      eye.position.set(x,-x,3)
      eye.lookAt(x,-x,0)
      renderer.setRenderTarget(target)
      renderer.render(scene,eye)
      const pixels=new Uint8Array(w*w*4)
      renderer.readRenderTargetPixels(target,0,0,w,w,pixels)
      renderer.setRenderTarget(null)
      return pixels
    }
    const samples=[]
    for(const name of ['Field rovers','Sampling arms','Rover tires','habitat','freight','Tracking dish']){
      const span=['Field rovers','Sampling arms','Rover tires'].includes(name)?.64:2.75
      const g=new T.PlaneGeometry(2*span,2*span)
      g.setAttribute('color',new T.Float32BufferAttribute(Array(12).fill(.691),3))
      const mesh=new T.InstancedMesh(g,site.root.getObjectByName(name).material,1)
      mesh.scale.setScalar(1/span)
      mesh.frustumCulled=false
      scene.add(mesh)
      const a=render(mesh,0),b=render(mesh,4*span)
      let etched=0,drift=0,low=255,high=0
      for(let j=2;j<w-2;j++)for(let i=2;i<w-2;i++){
        const k=4*(j*w+i),v=a[k+1]
        if(Math.abs(a[k+5]-v)>9||Math.abs(a[k+1+w*4]-v)>9)etched++
        drift+=Math.abs(v-b[k+1])
        low=Math.min(v,low)
        high=Math.max(v,high)
      }
      samples.push({name,low,high,etched,drift})
      scene.remove(mesh)
      mesh.dispose()
      g.dispose()
    }
    target.dispose()
    step.value.grid.dispose()
    site.dispose()
    return samples
  })
  console.table(coating)
  for(const q of coating){
    assert.ok(q.high-q.low>27&&q.etched>215,'Unweathered machinery on '+q.name)
    assert.ok(q.drift<110,'Paint swims across '+q.name)
  }

  const pumps=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {oreFields,outpost}=await import('/src/elsewhere/outpost.ts')
    const site=new Site('ember',0)
    const slices=Array.from(outpost(site,[],()=>{},oreFields())).length
    const names=['Water line to the plateau','Compressor skids','Pump flywheels','Drive links','Hydraulic pistons','Pressure gauges','Pressure needles']
    const parts=names.map(name=>site.root.getObjectByName(name))
    if(!parts.every(Boolean))return {missing:names.filter((_,i)=>!parts[i])}
    const {supply}=await import('/src/elsewhere/manifold.ts')
    const q=supply().motors.find(q=>q.block===94)
    const scene=new T.Scene(),eye=new T.OrthographicCamera(-2,2,1.026,-1.026,.1,7)
    scene.add(site.root,new T.AmbientLight(0xffe4de,2.171))
    const lamp=new T.DirectionalLight(0xffe2cf,1.861)
    lamp.position.set(2,5,2)
    scene.add(lamp)
    const w=490,h=252,target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    eye.position.set(q.x+5,q.y+1.241,q.z+.288)
    eye.lookAt(q.x,q.y+1.041,q.z)
    function sample(t,skip=-1,reduced=false){
      site.update({x:-4.16,z:q.z,yaw:0},t,false,reduced)
      if(skip>=0)parts[skip].visible=false
      renderer.setRenderTarget(target)
      renderer.render(scene,eye)
      const data=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(target,0,0,w,h,data)
      renderer.setRenderTarget(null)
      if(skip>=0)parts[skip].visible=true
      return data
    }
    function diff(a,b){
      let n=0
      for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>31)n++
      return n
    }
    const full=sample(38.238)
    const pixels=parts.map((_,i)=>diff(full,sample(38.238,i)))
    const travel=diff(full,sample(38.846))
    const frozen=diff(sample(15,-1,true),sample(22.498,-1,true))
    target.dispose()
    site.dispose()
    return {slices,pixels,travel,frozen}
  })
  console.log('Water line',pumps)
  assert.ok(!pumps.missing,'The plateau has no working pressure stations')
  assert.ok(pumps.slices>=4,'All the outpost equipment is built together in a single frame')
  const thresholds=[930,7200,1660,510,286,1220,21]
  for(const [i,min] of thresholds.entries())assert.ok(pumps.pixels[i]>min,'Inert or missing hydraulic assembly '+i)
  assert.ok(pumps.travel>1331&&pumps.frozen===0,'No moving pump stroke or reduced motion ignored')

  const habitat=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {oreFields,outpost}=await import('/src/elsewhere/outpost.ts')
    const {airlocks}=await import('/src/elsewhere/airlock.ts')
    const site=new Site('ember',0),lots=oreFields()
    Array.from(outpost(site,[],()=>{},lots))
    const names=['Airlock vestibules','Observation deck','Habitat emblems','Pressure doors','Survey suits','Observer helmets','Survey gloves','Survey boots','Rangefinders','Visor reflections','Habitat windows']
    const parts=names.map(name=>site.root.getObjectByName(name))
    if(!parts.every(Boolean))return {missing:names.filter((_,i)=>!parts[i])}
    const bay=airlocks(lots).find(q=>q.x<60&&q.z< -2951)
    const scene=new T.Scene(),eye=new T.OrthographicCamera(-4.737,4.737,2.474,-2.474,.1,20)
    const lamp=new T.DirectionalLight(0xffe2cf,1.864)
    lamp.position.set(-4,5,2)
    scene.add(site.root,new T.AmbientLight(0xffe4de,2.487),lamp)
    const w=740,h=387,target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const {x,y,z,yaw,size}=bay
    function near(u,v,d){
      return new T.Vector3(u,v,d).applyAxisAngle(new T.Vector3(0,1,0),yaw).multiplyScalar(size).add(new T.Vector3(x,y,z))
    }
    eye.position.copy(near(4.24,2.52,16.71))
    eye.lookAt(near(0,2.109,8.29))
    function image(t,skip=-1,reduced=false,only=-1){
      site.update({x:-4.16,z,yaw:0},t+bay.period-bay.offset,false,reduced)
      if(skip>=0)parts[skip].visible=false
      const hide=only<0?[]:site.root.children.filter(o=>o.visible&&o!==parts[only]&&!o.isLOD)
      for(const m of hide)m.visible=false
      renderer.setRenderTarget(target)
      renderer.render(scene,eye)
      const data=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(target,0,0,w,h,data)
      renderer.setRenderTarget(null)
      if(skip>=0)parts[skip].visible=true
      for(const m of hide)m.visible=true
      return data
    }
    function diff(a,b){
      let n=0
      for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>18)n++
      return n
    }
    const scan=image(12.84)
    const pixels=parts.map((_,i)=>diff(scan,image(12.84,i)))
    const lift=diff(image(7.141),scan)
    const sweep=diff(image(9.128),scan)
    const closed=diff(image(.924),image(.924,4))
    const still=diff(image(7,-1,true),image(21,-1,true))
    const pass=diff(image(4.694),image(4.694,4))
    const visor=diff(image(6.916),image(6.916,9))
    eye.position.copy(near(-7.3,2.492,12.4))
    eye.lookAt(near(-4.6,2.94,5.21))
    const rooms=diff(image(1.29,-1,false,10),image(6.79,-1,false,10))
    const windowFreeze=diff(image(2,-1,true,10),image(9,-1,true,10))
    target.dispose()
    site.dispose()
    return {pixels,lift,sweep,closed,still,pass,visor,rooms,windowFreeze}
  })
  console.log('Airlock',habitat)
  assert.ok(!habitat.missing,'No one ever leaves a habitat')
  for(const [i,min] of [4320,1454,1540,5300,821,227,88,57,54].entries()){
    assert.ok(habitat.pixels[i]>min,'An airlock or observer part is missing '+i)
  }
  assert.ok(habitat.lift>815&&habitat.sweep>381,'Station observer never looks up')
  assert.ok(habitat.closed===0&&habitat.pass>315,'A crew member is visible behind a sealed door or misses the opening')
  assert.equal(habitat.still,0,'Reduced motion failed on the observation deck')
  assert.ok(habitat.visor>141,'No glass in the helmet aperture')
  assert.ok(habitat.rooms>115&&habitat.windowFreeze===0,'No staff move behind the habitat glazing or continue in reduced motion')

  const rotor=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {oreFields,outpost}=await import('/src/elsewhere/outpost.ts')
    const site=new Site('ember',0),lots=oreFields()
    Array.from(outpost(site,[],()=>{},lots))
    const names=['Photovoltaic cells','Array cradles','Panel yokes','Piston sleeves','Piston rods']
    const parts=names.map(name=>site.root.getObjectByName(name))
    if(!parts.every(Boolean))return {missing:names.filter((_,i)=>!parts[i])}
    const {collectors,trackSun}=await import('/src/elsewhere/collector.ts')
    const field=collectors(lots,site.light.direction)
    const q=field.find(q=>q.z< -2938&&q.z> -2949&&q.x<60&&q.axis>0)
    const scene=new T.Scene(),eye=new T.OrthographicCamera(-7.9,7.9,4.179,-4.179,.1,42)
    const lamp=new T.DirectionalLight(0xffe4ac,2.87)
    lamp.position.set(4,6,2)
    scene.add(site.root,new T.AmbientLight(0xffe4ca,1.727),lamp)
    const base=new T.Matrix4().makeRotationY(q.yaw).scale(new T.Vector3(q.size,q.size,q.size)).setPosition(q.x,q.y,q.z)
    const point=(x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(base)
    const w=490,h=260,target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const start=q.period-q.offset
    function capture(t,skip,reduced=false){
      site.update({x:-4.16,z:q.z,yaw:0},start+t,false,reduced)
      if(parts[skip])parts[skip].visible=false
      renderer.setRenderTarget(target)
      renderer.render(scene,eye)
      const a=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(target,0,0,w,h,a)
      renderer.setRenderTarget(null)
      if(parts[skip])parts[skip].visible=true
      return a
    }
    function pixels(a,b){
      let n=0
      for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>18)n++
      return n
    }
    eye.position.copy(point(4.3,5.9,19.8))
    eye.lookAt(point(0,3.23,q.axis))
    const first=capture(2)
    const cells=pixels(first,capture(2,0))
    const tilt=pixels(first,capture(9.265))
    const still=pixels(capture(2,-1,true),capture(9,-1,true))
    eye.position.copy(point(9.93,4.13,-16.14))
    eye.lookAt(point(0,2.786,-2.9))
    const back=capture(7.381)
    const arms=parts.map((_,i)=>pixels(back,capture(7.381,i)))
    const angle=trackSun(q,start+2).angle
    target.dispose()
    site.dispose()
    return {cells,tilt,still,arms,angle}
  })
  console.log('Collector',rotor)
  assert.ok(!rotor.missing,'Only a fixed support is visible at the solar station')
  assert.ok(rotor.cells>22500&&rotor.tilt>15800&&rotor.still===0,'A bank of solar cells has stalled or ignores reduced motion')
  assert.ok(rotor.arms.slice(1).every(n=>n>66),'A solar collector lacks cradles or powered tracking arms')

  const freight=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {oreFields,outpost}=await import('/src/elsewhere/outpost.ts')
    const site=new Site('ember',0),lots=oreFields()
    Array.from(outpost(site,[],()=>{},lots))
    const names=['Bridge cranes','Crane crosshead','Running trolley','Hoist ropes','Locking spreader','Water cases','Science cases','Cargo seals']
    const parts=names.map(name=>site.root.getObjectByName(name))
    if(!parts.every(Boolean))return {missing:names.filter((_,i)=>!parts[i])}
    const {cranes,hoist}=await import('/src/elsewhere/bridge.ts')
    const q=cranes(lots).find(q=>q.z< -2876&&q.z> -2900)
    const scene=new T.Scene(),eye=new T.OrthographicCamera(-14.5,14.5,8.113,-8.113,.1,59)
    const lamp=new T.DirectionalLight(0xffe4ac,2.87)
    lamp.position.set(-4.14,6,-1.29)
    scene.add(site.root,new T.AmbientLight(0xffe4ca,1.727),lamp)
    const body=new T.Matrix4().makeRotationY(q.yaw).scale(new T.Vector3(q.size,q.size,q.size)).setPosition(q.x,q.y,q.z)
    const point=(x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(body)
    const w=796,h=446,target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    eye.position.copy(point(6.157,10.48,27.2))
    eye.lookAt(point(0,8.131,0))
    const start=q.period*6-q.offset
    function capture(t,skip,reduced=false){
      site.update({x:-4.16,z:q.z,yaw:0},start+t,false,reduced)
      if(parts[skip])parts[skip].visible=false
      renderer.setRenderTarget(target)
      renderer.render(scene,eye)
      const a=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(target,0,0,w,h,a)
      renderer.setRenderTarget(null)
      if(parts[skip])parts[skip].visible=true
      return a
    }
    function diff(a,b){
      let n=0
      for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>18)n++
      return n
    }
    const mid=capture(7.349)
    const pixels=parts.map((_,i)=>diff(mid,capture(7.349,i)))
    const lift=diff(mid,capture(.734))
    const still=diff(capture(16,-1,true),capture(24,-1,true))
    let worst=0
    const matrix=new T.Matrix4(),where=new T.Vector3()
    for(let time=0;time<6*q.period;time+=1.174){
      site.update({x:-4.16,z:q.z,yaw:0},start+time,false,false)
      const p=hoist(q,start+time)
      for(const [k,{x,y,z}] of p.cargo.entries()){
        const mesh=parts[5+k],position=point(x,y,z)
        let gap=Infinity
        for(let j=0;j<mesh.count;j++){
          mesh.getMatrixAt(j,matrix)
          gap=Math.min(gap,where.setFromMatrixPosition(matrix).distanceTo(position))
        }
        worst=Math.max(worst,gap)
      }
    }
    target.dispose()
    site.dispose()
    return {pixels,lift,still,worst}
  })
  console.log('Freight',freight)
  assert.ok(!freight.missing,'Cranes and cargo never arrive')
  for(const [k,n] of [9607,582,741,119,541,3621,3517,721].entries()){
    assert.ok(freight.pixels[k]>n,'An invisible part of a cargo crane '+k)
  }
  assert.ok(freight.lift>13150&&freight.still===0,'The freight bridge has stopped or ignores reduced motion')
  assert.ok(freight.worst<.0004,'The wrong cargo has been picked')
})
