import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createServer} from 'vite'
import * as T from 'three'

const vite=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null,ws:false},
  appType:'custom',logLevel:'error',optimizeDeps:{noDiscovery:true}})
try{
  const {AlbumWorlds,worldFor,places}=await vite.ssrLoadModule('/src/album/worlds/index.ts')
  const {services,alignment,elevation,FIFTH,MADISON,half,latitude}=await vite.ssrLoadModule('/src/manhattan/line.ts')
  const {drop}=await vite.ssrLoadModule('/src/album/worlds/ground.ts')
  const specific=process.argv.slice(2).map(Number)
  const select=places.filter(a=>!specific.length||specific.includes(a.number))
  if(!specific.length){
    const records=JSON.parse(await readFile('src/album/list.json','utf8'))
    assert.equal(records.length,89)
    assert.deepEqual(places.map(p=>[p.number,p.id]),records.map(r=>[r.number,r.id]))
  }
  else assert.equal(select.length,specific.length)
  for(const key of ['name','id','description'])assert.equal(new Set(places.map(p=>p[key])).size,places.length,key)
  const roots=new T.Scene()
  const sky={
    sun:new T.DirectionalLight(0xffffff,2),hemi:new T.HemisphereLight(0xadceee,0x442200,1.45),
    group:new T.Group(),fog:new T.FogExp2(0xaaaacc,.003),night:.12
  }
  const backdrop=new T.Group()
  const weather={group:new T.Group()}
  const scenery=new T.Group()
  sky.group.add(sky.sun,sky.hemi,sky.sun.target,backdrop)
  roots.add(sky.group,weather.group,scenery)
  const all=[]
  for(const center of [FIFTH,MADISON])for(let i=59;i<96;i++)for(const side of [-1,1]){
    const x=center+side*(half(center)+.81)
    for(const [hx,surface,k] of [[.15,'metal',14],[.23,'timber',27],[.19,'metal',44],[.26,'metal',56]])
      all.push({x,z:latitude(i)-k,hx,hz:hx,surface})
  }
  const district={scene:roots,sky,weather,scenery,col:{all},light:0}
  const scene=new AlbumWorlds(district)
  const bus={x:FIFTH-5,yaw:Math.PI,z:latitude(95)-31}
  const day=()=>{
    sky.sun.position.set(72,90,12)
    sky.sun.color.setHex(0xffffff)
    sky.sun.intensity=2
    sky.hemi.intensity=1.45
    sky.hemi.color.setHex(0xadceee)
    sky.hemi.groundColor.setHex(0x442200)
    sky.fog.color.setHex(0xaaaacc)
    sky.fog.density=.003
    sky.night=.12
  }
  const update=(f,small=false,reduced=false,time=0)=>{
    day()
    scene.update(f,bus,time,small,reduced)
  }
  const light=()=>[sky.sun.intensity,sky.hemi.intensity,sky.fog.density,sky.night,...sky.fog.color.toArray(),
    ...sky.sun.position.toArray(),...sky.sun.color.toArray(),...sky.hemi.color.toArray(),...sky.hemi.groundColor.toArray()]
  const normal=()=> {
    assert(!scene.substituted&&backdrop.visible&&scenery.visible&&weather.group.visible)
    assert.deepEqual(roots.children,[sky.group,weather.group,scenery])
    assert.equal(scene.visibility,1)
    assert.equal(sky.fog.density,.003)
    assert.equal(sky.sun.intensity,2)
    assert.equal(sky.night,.12)
  }
  const frame=(p,progress,blend=1)=>({number:p.number,id:p.id,progress,duration:240,time:progress*240,blend,
    title:'An exercise',artist:'Fixture',titleEn:'An exercise',energy:.4,paused:false,preview:false,cue:null,next:null,
    timing:'untimed',accent:p.accent,destination:p.name})
  update(null)
  normal()
  const districtLight=light()
  update(frame(select[0],.5,.38))
  const approaching=light()
  scene.update(frame(select[0],.5,.38),bus,3,false,false)
  assert.deepEqual(light(),approaching,'A second call outside the simulation tick compounded the cloud')
  scene.update(null,bus,3,false,false)
  assert.deepEqual(light(),districtLight,'A close between ticks left a lighting override')
  normal()
  // The host can move its sun target, ground colour or night circuit
  // before another draw without changing the cloud density or intensity.
  update(frame(select[0],.07,0))
  sky.sun.position.x+=12
  sky.hemi.groundColor.setHex(0x552918)
  sky.night=.21
  const change=light()
  scene.update(frame(select[0],.5),bus,0,false,false)
  scene.dispose()
  assert.deepEqual(light(),change,'Host lighting changes were lost on exit')
  day()
  normal()
  // A window resize, slider or meter can update just one district setting
  // while the record is fully visible. Revert only the fields we still own.
  for(const close of [()=>scene.dispose(),()=>scene.update(null,bus,0,false,false)]){
    update(frame(select[0],.7,1))
    sky.fog.density=.0321
    sky.hemi.color.setHex(0xeea5ba)
    close()
    const closed=light()
    day()
    sky.fog.density=.0321
    sky.hemi.color.setHex(0xeea5ba)
    assert.deepEqual(closed,light(),'A partial district change must survive a journey')
    day()
    normal()
  }
  let vertices=0,marshContacts=0
  const samples=[]
  for(const p of select){
    const {number,id,name,description,accent}=p
    assert.deepEqual([worldFor(id).name,worldFor(id).description,worldFor(id).accent],[name,description,accent])
    assert.match(accent,/^#[a-f0-9]{6}$/i)
    assert(name.length<=32&&description.length>=24&&description.length<180,id)
    const start=performance.now()
    update(frame(p,0,.004))
    assert(!scene.substituted&&scenery.visible)
    update(frame(p,.01,.39))
    assert(!scene.substituted&&scenery.visible)
    update(frame(p,.01,.5))
    assert(scene.ready&&scene.substituted&&!scenery.visible&&!weather.group.visible&&!backdrop.visible,id)
    assert.equal(scene.visibility,0)
    update(frame(p,.09))
    samples.push([number,Math.round((performance.now()-start)*10)/10])
    const opening=light()
    assert(opening.every(Number.isFinite),id+' invalid lighting value')
    const root=roots.getObjectByName(name)
    assert(root,id)
    const road=root.getObjectByName('Avenue grade').geometry
    assert(root.getObjectByName('Boarding pavement'))
    const pos=road.getAttribute('position')
    for(let i=0;i<pos.count;i++)assert(Math.abs(pos.getY(i)-elevation(pos.getZ(i))-.02)<.0001)
    const shapes=new Set()
    root.traverse(o=>{
      if(!o.geometry||shapes.has(o.geometry))return
      shapes.add(o.geometry)
      const attr=o.geometry.getAttribute('position')
      assert(attr.count>0,[number,o.name].join(' '))
      vertices+=attr.count
      for(let i=0;i<attr.array.length;i++)assert(Number.isFinite(attr.array[i]),o.name)
    })
    assert(shapes.size>12,id)
    const forest=root.getObjectByName('Far needles')
    if(forest){
      const p=forest.geometry.attributes.position
      const heights=new Set()
      for(let i=0;i<p.count;i++)heights.add(Math.round(p.getY(i)*100))
      assert(heights.size>65,id+' the tree line still has straight bands around each crown')
      assert(p.count<550&&forest.isInstancedMesh,id+' long-distance fir budget')
    }
    if(['city','works'].includes(p.setting.horizon[0])){
      const highrise=root.children.filter(item=>item.name.startsWith('Outer blocks '))
      assert.equal(highrise.length,4,id+' windows should share a single pass with each tower')
      for(const tower of highrise){
        const {position,frontage}=tower.geometry.attributes
        assert.ok(tower.isInstancedMesh&&position.count<850,'The distant skyline must stay instanced and cheap')
        assert.equal(frontage.count,position.count,id+' unclassified roof detail')
        const walls=new Set()
        for(let i=0;i<frontage.count;i++)if(frontage.getX(i)>0)walls.add(frontage.getX(i))
        assert.ok(walls.size>=2,id+' needs a setback in the silhouette')
      }
    }
    update(frame(p,.56))
    const middle=light()
    assert(middle.every(Number.isFinite),id+' invalid lighting value')
    update({...frame(p,.56),paused:true},false,false,1487)
    assert.deepEqual(light(),middle)
    update(frame(p,.95))
    assert.notDeepEqual(light(),opening,'Empty light curve '+id)
    update(frame(p,.09))
    assert.deepEqual(light(),opening,'Non-seekable light '+id)
    if(number===119){
      // Test the rendered transforms after sky, air and relief have
      // consumed their share of the scene's deterministic random stream.
      const water=z=>elevation(z)+.17-drop('reed')
      const matrices=name=>{
        const mesh=root.getObjectByName(name)
        assert(mesh.visible&&mesh.count,name+' missing')
        return Array.from({length:mesh.count},(_,i)=>new T.Matrix4().fromArray(mesh.instanceMatrix.array,i*16))
      }
      const strike=time=>update({...frame(p,time/p.duration),time,duration:p.duration})
      const centre=m=>new T.Vector3().setFromMatrixPosition(m)
      const position={...bus}
      for(const x of [FIFTH-5,MADISON+5])for(const z of [-2941.4,-1394.4,-1914.6,-652.1]){
        bus.x=x;bus.z=z
        strike(21.17)
        const seeds=matrices('A seed on the wind').map(centre)
        let departure
        if(z===-2941.4&&x===FIFTH-5){
          // 13M departure, block 95, inner Fifth. One tall flower on
          // this side of the block faces the guide's window position.
          const stem=matrices('Dandelion stems').find(m=>{
            const s=centre(m)
            return s.x>14&&s.x<37&&s.z>latitude(96)&&s.z<latitude(95)&&m.elements[5]>.9
          })
          assert(stem&&Math.abs(stem.elements[5]-1.336827)<.00001,'Lost the departure flower')
          const at=new T.Vector3(2.92,0,2.58).applyMatrix4(stem)
          const hit=seeds.find(s=>Math.hypot(at.x-s.x,at.z-s.z)<.01)
          assert(hit,'No seed at the departure flower')
          departure=hit
          const gap=hit.y-water(hit.z)
          assert(gap>0&&gap<.025,'Departure seed above mean water in metres '+gap)
        }
        strike(p.duration*.093)
        const waves=[0,1,2].map(i=>matrices('Ripple '+i+' · lamps'))
        if(departure)for(const wave of waves){
          assert(wave.some(m=>centre(m).distanceTo(departure)<.0005),'Departure ripple missing at .093')
        }
        for(const ring of waves.flat()){
          const hit=centre(ring),gap=hit.y-water(hit.z)
          assert(gap>0&&gap<.025,'Ripple centre above mean water in metres '+gap)
          assert(seeds.some(seed=>seed.distanceTo(hit)<.0005),'Ring missed the seed')
          // Sample the rim in four directions after applying the
          // rotation, scale and the radial growth at this clock instant.
          for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){
            const rim=new T.Vector3(d[0],0,d[1]).applyMatrix4(ring)
            assert(Math.abs(rim.y-water(rim.z)-gap)<.0001,'Ripple crosses the slope')
          }
          marshContacts++
        }
      }
      assert(marshContacts>=3*8)
      Object.assign(bus,position)
      const first=root.getObjectByName('Ripple 0 · lamps')
      strike(21.17+4.08)
      assert(first.visible&&first.material.opacity<.04,'Late ripple must fade into the water')
      strike(21.17+4.23)
      assert(!first.visible,'Expired ripple survived')
      strike(21.17+.11)
      assert(first.visible&&first.material.opacity>.5,'Returning ripple stayed dim')
      // Exercise the real planar view cache even when no GPU is present.
      // An unchanged eye and an unchanged recording can reuse the image.
      const camera=new T.PerspectiveCamera(58,1.7,.069,1900)
      camera.position.set(bus.x,elevation(bus.z)+2.3,bus.z)
      camera.lookAt(bus.x+24,elevation(bus.z)+4,bus.z+8)
      camera.updateMatrixWorld()
      let frames=0,target=null
      const renderer={
        domElement:new EventTarget(),
        getContext:()=>({isContextLost:()=>false}),
        getDrawingBufferSize:v=>v.set(896,504),
        getRenderTarget:()=>target,
        setRenderTarget:v=>{target=v},
        shadowMap:{needsUpdate:true},
        render:(scene,view)=>{assert.equal(scene,roots);assert(view.layers.isEnabled(27));frames++}
      }
      const sample=(progress,small=false)=>{
        update(frame(p,progress),small,true)
        scene.render(renderer,camera,false)
        assert.equal(target,null)
        assert.equal(renderer.shadowMap.needsUpdate,true)
        assert.equal(scene.world.site.u.seconds.value,0)
      }
      sample(.2);sample(.2)
      assert.equal(frames,1,'Repeated reflection while paused')
      sample(.8);sample(.33)
      assert.equal(frames,3,'Reflection failed to follow forward and reverse seeks under reduced motion')
      sample(.37,true)
      assert.equal(frames,3,'Reflection budget exceeded on small displays')
      sample(.37)
      assert.equal(frames,4)
      renderer.domElement.dispatchEvent(new Event('webglcontextlost'))
      sample(.37)
      assert.equal(frames,5,'Lost reflection was still marked as valid')
    }
    for(const s of services){
      const route=alignment(s)
      for(const f of [.02,.23,.481,.72,.999]){
        const a=route.at(route.length*f)
        bus.x=a.x; bus.z=a.z
        assert(Number.isFinite(a.z),s.code)
        update(frame(p,f),true,true,206)
        assert(scene.ready&&scene.substituted&&scene.visibility===1)
        assert.equal(scene.world.site.u.seconds.value,0,'Moving weather under reduced motion')
      }
    }
    bus.x=FIFTH-5;bus.z=latitude(95)-31
    const disposed=new Set()
    for(const g of shapes)g.addEventListener('dispose',()=>disposed.add(g))
    update(frame(p,.995,.38))
    assert(!scene.substituted&&scenery.visible)
    update(null)
    normal()
    assert.equal(disposed.size,shapes.size,'Leaked geometry in '+id)
  }
  for(const p of select.slice(0,6)){
    update(frame(p,.4))
    update(frame(select[0],.25))
    update(frame(p,0,.005))
    scene.dispose()
    scene.dispose()
    normal()
  }
  const times=samples.map(x=>x[1]).sort((a,b)=>a-b)
  console.log(JSON.stringify({tested:select.length,vertices,marshContacts,msP50:times[Math.floor(times.length*.5)],
    msP95:times[Math.floor(times.length*.95)],slow:samples.filter(row=>row[1]>100)}))
}finally{await vite.close()}
