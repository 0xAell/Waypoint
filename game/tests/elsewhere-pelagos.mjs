import assert from 'node:assert/strict'
import {inspect} from './elsewhere-browser.mjs'

await inspect(796,448,async page=>{
  const banks=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {water,seaLevel}=await import('/src/elsewhere/water.ts')
    const site=new Site('tide',0)
    const expected=new T.Vector2(-72,-2881)
    const survey=await import('/src/elsewhere/shelf.ts')
    const work=survey.chart([{x:expected.x,z:expected.y,r:17,h:29}],[],site.light.direction)
    let stage=work.next()
    while(!stage.done)stage=work.next()
    water(site,stage.value)
    const sheet=site.root.getObjectByName('Sea of Pelagos')
    const field=sheet?.material.uniforms.shelf
    if(!field)return null
    const actual=field.value
    const blank=new T.DataTexture(Uint8Array.from([255,255]),1,1,T.RGFormat)
    blank.needsUpdate=true
    const w=478,h=264,target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const scene=new T.Scene()
    scene.add(site.root)
    const eye=new T.OrthographicCamera(-58,58,32,-32,.1,90)
    eye.up.set(0,0,-1)
    eye.position.set(expected.x+27,seaLevel+52,expected.y-6)
    eye.lookAt(eye.position.x,seaLevel,eye.position.z)
    function image(t,flat=false,still=false){
      field.value=flat?blank:actual
      site.update({x:-4.16,z:expected.y,yaw:0},t,false,still)
      renderer.setRenderTarget(target)
      renderer.render(scene,eye)
      const data=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(target,0,0,w,h,data)
      renderer.setRenderTarget(null)
      return data
    }
    const a=image(39.513),b=image(39.513,true),c=image(39.941)
    const d=image(7.41,false,true),e=image(39.513,false,true)
    let sand=0,crests=0,slope=0,shade=0,frozen=0
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const k=4*(w*j+i)
      const x=(i+.5)/w*116-31,z=26-(j+.5)/h*64
      const r=Math.hypot(x,z)
      const blue=a[k+2]-b[k+2],green=a[k+1]-b[k+1]
      if(r>18&&r<31&&Math.abs(green)+Math.abs(blue)>21)sand++
      if(r>14&&r<18&&a[k+1]>187&&a[k+2]>163)crests++
      if(r>47&&green+blue< -27)shade++
      if(Math.abs(a[k+1]-c[k+1])>12)slope++
      if(Math.abs(d[k+1]-e[k+1])>3)frozen++
    }
    blank.dispose()
    target.dispose()
    site.dispose()
    return {sand,crests,shade,slope,frozen}
  })
  console.log('Tidal shelf',banks)
  assert.ok(banks,'The sea ignores rocks and wind farms')
  assert.ok(banks.sand>7700&&banks.crests>1400,'No shallows or shore break at a sea stack')
  assert.ok(banks.shade>1510,'Sun glitters through a basalt cliff')
  assert.ok(banks.slope>6810&&banks.frozen===0,'The sea is motionless or ignores reduced motion')

  const flight=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {grounds,breach}=await import('/src/elsewhere/breach.ts')
    const {shoals}=await import('/src/elsewhere/reefs.ts')
    const {farms}=await import('/src/elsewhere/works.ts')
    const site=new Site('tide',0)
    const paths=grounds([...shoals(),...farms()])
    const q=paths.find(p=>p.size===1&&p.z0< -2600)
    const {skimmers}=await import('/src/elsewhere/skimmers.ts')
    skimmers(site,[q])
    const fish=site.root.getObjectByName('Ribbonfish')
    if(!fish)return null
    const scene=new T.Scene()
    scene.add(site.root)
    site.root.children.forEach(o=>o.visible=o===fish)
    const eye=new T.OrthographicCamera(-5.51,5.51,3.1,-3.1,.1,91)
    eye.position.set(30,0,0)
    eye.lookAt(0,0,0)
    const w=366,h=206,target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const t=q.start+q.flight*.5
    const x=q.x0,z=q.z0,yaw=0
    const matrix=new T.Matrix4()
    let offset=0,tilt=0,observed=0
    for(let clock=q.start;clock<q.start+q.flight;clock+=.159){
      site.update({x,z,yaw},clock,false,false)
      if(!fish.visible)continue
      observed++
      fish.getMatrixAt(0,matrix)
      const p=breach(q,clock)
      const pose=new T.Matrix4().makeRotationFromEuler(new T.Euler(p.pitch,p.yaw,p.bank,'YXZ'))
      for(let k=0;k<11;k++)tilt=Math.max(tilt,Math.abs(matrix.elements[k]-pose.elements[k]))
      offset=Math.max(offset,new T.Vector3().setFromMatrixPosition(matrix).distanceTo(new T.Vector3(p.x,p.y,p.z)))
    }
    function image(clock,still=false){
      site.update({x,z,yaw},clock,false,still)
      // Hold the root frame fixed to isolate the swimming stroke.
      matrix.makeTranslation(0,36,0)
      fish.visible=true
      fish.count=1
      fish.setMatrixAt(0,matrix)
      fish.instanceMatrix.needsUpdate=true
      eye.position.y=36
      for(const o of site.root.children)if(o!==fish)o.visible=false
      renderer.setRenderTarget(target)
      renderer.render(scene,eye)
      const data=new Uint8Array(4*w*h)
      renderer.readRenderTargetPixels(target,0,0,w,h,data)
      renderer.setRenderTarget(null)
      return data
    }
    const a=image(t),b=image(t+.249),c=image(t,true),d=image(t+.249,true)
    let body=0,tail=0,eyeLight=0,copper=0,frozen=0
    for(let i=0;i<a.length;i+=4){
      if(a[i+1]>17)body++
      if(a[i+1]>187&&a[i+2]>165)eyeLight++
      if(a[i]>151&&a[i]>a[i+1]+26)copper++
      if(i%(w*4)>w*4*.61&&Math.abs(a[i+1]-b[i+1])>16)tail++
      if(Math.abs(c[i+1]-d[i+1])>2)frozen++
    }
    site.update({x,z,yaw},t+.7*q.period,false,false)
    const gone=!fish.visible||fish.count===0
    const mirror=fish.layers.isEnabled(27)
    target.dispose()
    site.dispose()
    return {mirror,gone,body,tail,eyeLight,copper,observed,tilt,offset,frozen}
  })
  console.log('Ribbonfish',flight)
  assert.ok(flight&&flight.mirror&&flight.gone,'A fish has no reflection or swims through the air')
  assert.ok(flight.offset<.0003&&flight.tilt<.00001&&flight.observed>21,'A fish leaves its survey')
  assert.ok(flight.body>7900&&flight.copper>1047&&flight.eyeLight>52,'A fin or the bioluminescent skin is missing')
  assert.ok(flight.tail>551&&flight.frozen===0,'A fish is stiff or ignores reduced motion')

  const plume=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {grounds}=await import('/src/elsewhere/breach.ts')
    const {shoals}=await import('/src/elsewhere/reefs.ts')
    const {farms}=await import('/src/elsewhere/works.ts')
    const {skimmers}=await import('/src/elsewhere/skimmers.ts')
    const {water,seaLevel}=await import('/src/elsewhere/water.ts')
    const site=new Site('tide',0)
    const q=grounds([...shoals(),...farms()]).find(p=>p.size===1&&p.z0< -2600)
    const hit=skimmers(site,[q])
    if(!hit)return null
    const shelf=new T.DataTexture(Uint8Array.from([255,255]),1,1,T.RGFormat)
    shelf.needsUpdate=true
    water(site,shelf,hit)
    const spray=site.root.getObjectByName('Surf crowns')
    const waterline=site.root.getObjectByName('Sea of Pelagos')
    if(!spray||!waterline)return null
    const scene=new T.Scene()
    scene.add(site.root)
    const near=new T.OrthographicCamera(-8,8,4.5,-4.5,.1,118)
    const high=new T.OrthographicCamera(-9,9,9,-9,.1,118)
    high.up.set(0,0,-1)
    const w=306,h=306,target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const cast=(eye,body)=>{
      for(const o of site.root.children)if(o!==body)o.visible=false
      renderer.setRenderTarget(target)
      renderer.render(scene,eye)
      const bytes=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(target,0,0,w,h,bytes)
      renderer.setRenderTarget(null)
      return bytes
    }
    const origins=[]
    for(const land of [false,true]){
      const x=land?q.x1:q.x0,z=land?q.z1:q.z0
      const t=q.start+(land?q.flight:0)
      near.position.set(x+51,seaLevel+2.6,z)
      near.lookAt(x,seaLevel+2.6,z)
      high.position.set(x,seaLevel+46,z)
      high.lookAt(x,seaLevel,z)
      const test=(delta,still=false)=>{
        site.update({x,z,yaw:0},t+delta,false,still)
        waterline.visible=true
      }
      const history=[]
      for(const delta of [.33,1.37,2.31]){
        test(delta)
        const save=hit.breaks.value
        const a=cast(high,waterline)
        hit.breaks.value=0
        const b=cast(high,waterline)
        hit.breaks.value=save
        let surface=0,ring=0,stray=0
        for(let j=0;j<h;j++)for(let i=0;i<w;i++){
          const k=4*(j*w+i)
          if(a[k+1]-b[k+1]<17)continue
          surface++
          const d=Math.hypot(i+.5-.5*w,j+.5-.5*h)*18/w
          ring=Math.max(ring,d)
          if(d>7.17)stray++
        }
        history.push({surface,ring,stray})
      }
      test(.28)
      const a=cast(near,spray)
      test(.719)
      const b=cast(near,spray)
      let drops=0,above=0,moving=0,over=0
      for(let i=0;i<a.length;i+=4){
        const lift=(Math.floor(i/(w*4))+.5)*9/h-1.9
        if(Math.abs(a[i+1]-b[i+1])>22)moving++
        if(b[i+1]<64)continue
        drops++
        if(lift>1.95)above++
        if(lift>6.17)over++
      }
      test(5.29)
      const ended=!land||(!spray.visible&&hit.breaks.value===0)
      test(.47,true)
      const first=cast(near,spray)
      test(1.35,true)
      const same=cast(near,spray)
      let frozen=0
      for(let i=0;i<first.length;i+=4)if(Math.abs(first[i+1]-same[i+1])>2)frozen++
      origins.push({history,drops,above,moving,over,ended,frozen})
    }
    target.dispose()
    site.dispose()
    return origins
  })
  console.log('Crowns',JSON.stringify(plume))
  assert.ok(plume,'No splash at a breach')
  for(const {history,drops,above,moving,over,ended,frozen} of plume){
    const [a,b,c]=history
    assert.ok(a.surface>750&&b.surface>1740&&c.surface>1120,'No aeration around an impact')
    assert.ok(a.ring<b.ring-1.41&&b.ring<c.ring-.43&&history.every(q=>q.stray===0),'The wave stays still or overlaps another channel')
    assert.ok(drops>311&&above>81&&moving>560&&over===0,'The spray is painted on the water')
    assert.ok(ended&&frozen===0,'A splash repeats without a fish or ignores reduced motion')
  }

  const cliffs=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {reefs}=await import('/src/elsewhere/reefs.ts')
    const {seaLevel}=await import('/src/elsewhere/water.ts')
    const site=new Site('tide',0)
    const survey=reefs(site)
    let part=survey.next()
    while(!part.done)part=survey.next()
    const list=part.value.islands
    const near=site.root.children.filter(o=>o.name==='Close sea stacks')
    if(!near.length)return null
    const scene=new T.Scene()
    scene.add(site.root)
    const key=new T.DirectionalLight(0xffdabc,1.99)
    key.position.set(8,5,3)
    scene.add(new T.HemisphereLight(0xe5f6ff,0x719b8b,1.84),key)
    const q=list.find(p=>p.x<0&&p.x> -83&&p.z> -2830&&p.z< -2801)
    const w=466,h=270,target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const eye=new T.OrthographicCamera(-9.23,9.23,5.4,-5.4,.1,68)
    eye.position.set(q.x+30,seaLevel+4.81,q.z)
    eye.lookAt(q.x,seaLevel+4.81,q.z)
    const image=(t,still=false)=>{
      site.update({x:-7,z:q.z,yaw:0},t,false,still)
      for(const child of site.root.children)if(!near.includes(child))child.visible=false
      renderer.setRenderTarget(target)
      renderer.render(scene,eye)
      const bytes=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(target,0,0,w,h,bytes)
      renderer.setRenderTarget(null)
      return bytes
    }
    const a=image(7.79),b=image(8.61),c=image(7.79,true),d=image(8.61,true)
    let fractures=0,highlights=0,stains=0,rim=0,still=0,pool=0
    for(let j=0;j<h;j++)for(let i=0;i<w-1;i++){
      const k=4*(i+w*j)
      if(j>92&&a[k+2]>35){
        if(Math.abs(a[k+1]-a[k+5])>13)fractures++
        if(a[k+2]>141)highlights++
      }
      if(j<82&&Math.abs(a[k+1]-b[k+1])>6)rim++
      if(a[k+1]>96&&a[k+1]>a[k]+38)stains++
      // Above the outer steps there is genuine sky. Test the core.
      if(j<142&&i>.24*w&&i<.76*w&&a[k+2]<23)pool++
      if(Math.abs(c[k+1]-d[k+1])>2)still++
    }
    target.dispose()
    site.dispose()
    return {fractures,highlights,stains,rim,still,pool}
  })
  console.log('Basalt',cliffs)
  assert.ok(cliffs&&cliffs.fractures>4109&&cliffs.highlights>500,'There is no mineral texture on the cliffs')
  assert.ok(cliffs.rim>753&&cliffs.stains>1535,'The rising water leaves no wet mark on the rock')
  assert.ok(cliffs.still===0&&cliffs.pool<700,'A moving stone or a hole appeared in the reef')

  const fronds=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {reefs}=await import('/src/elsewhere/reefs.ts')
    const {garden}=await import('/src/elsewhere/garden.ts')
    const site=new Site('tide',0)
    const work=reefs(site)
    let stage=work.next()
    while(!stage.done)stage=work.next()
    const {islands,ledges}=stage.value
    const pot=garden(site,islands,ledges)
    if(pot)Array.from(pot)
    const leaf=site.root.getObjectByName('Marine fans')
    const fern=site.root.getObjectByName('Tidal plumes')
    const flower=site.root.getObjectByName('Reef flowers')
    if(!leaf?.customDepthMaterial||!fern||!flower?.customDepthMaterial)return null
    const stageView=new T.Scene()
    const eye=new T.OrthographicCamera(-1.1,1.1,1.21,-.193,.01,23)
    eye.position.set(0,0,7)
    eye.lookAt(0,0,0)
    const w=342,h=232,target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const rows=[]
    for(const source of [leaf,fern,flower]){
      const specimen=new T.InstancedMesh(source.geometry,source.material,1)
      specimen.setMatrixAt(0,new T.Matrix4())
      specimen.setColorAt(0,new T.Color(0xf16e5b))
      stageView.add(specimen)
      const image=(clock,still=false,shadow=false)=>{
        site.update({x:0,z:0,yaw:0},clock,false,still)
        specimen.material=shadow?source.customDepthMaterial:source.material
        renderer.setRenderTarget(target)
        renderer.render(stageView,eye)
        const data=new Uint8Array(w*h*4)
        renderer.readRenderTargetPixels(target,0,0,w,h,data)
        renderer.setRenderTarget(null)
        return data
      }
      const a=image(10.61),b=image(11.77)
      const c=image(7,true),d=image(13,true)
      const shadow=source.customDepthMaterial?image(10.61,false,true):null
      let area=0,wind=0,tissue=0,still=0,slip=0
      const colored=(data,k)=>data[k]+data[k+1]+data[k+2]>17
      for(let j=0;j<h;j++)for(let i=0;i<w-1;i++){
        const k=4*(j*w+i)
        const leaf=colored(a,k)
        if(leaf)area++
        if(Math.abs(a[k]-b[k])>19)wind++
        if(leaf&&colored(a,k+4)&&Math.abs(a[k+1]-a[k+5])>12)tissue++
        if(c[k]!==d[k])still++
        if(shadow&&leaf!==colored(shadow,k))slip++
      }
      rows.push({source:source.name,area,wind,tissue,still,slip,reflection:source.layers.isEnabled(27)})
      specimen.removeFromParent()
      specimen.dispose()
    }
    target.dispose()
    site.dispose()
    return rows
  })
  console.log('Fronds',fronds)
  assert.ok(fronds,'The marine fans miss their shadows or their neighbours')
  for(const q of fronds){
    const stem=q.source==='Reef flowers'
    assert.ok(q.area>(stem?959:2811)&&q.tissue>(stem?168:364)&&q.reflection,'A bare or solid-colored '+q.source)
    assert.ok(q.wind>(stem?137:770)&&q.still===0&&q.slip<62,'The wind or its shadow has slipped on '+q.source)
  }

  const salt=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {street}=await import('/src/elsewhere/road.ts')
    const {seaLevel}=await import('/src/elsewhere/water.ts')
    const {latitude}=await import('/src/manhattan/line.ts')
    const site=new Site('tide',0)
    street(site)
    const scene=new T.Scene()
    scene.add(site.root,new T.AmbientLight(0xffffff,Math.PI))
    const z=latitude(95)+21.17
    const w=462,h=314,target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const top=new T.OrthographicCamera(-3.119,3.119,2.13,-2.13,.1,89)
    top.position.set(-9.25,49,z)
    top.up.set(0,0,-1)
    top.lookAt(-9.25,19,z)
    const low=new T.OrthographicCamera(-9.46,9.46,6.43,-6.43,.1,89)
    low.position.set(-21,seaLevel+6.319,z)
    low.lookAt(-12.4,low.position.y,z)
    function shot(eye,t,still=false){
      site.update({x:-4,z,yaw:0},t,false,still)
      renderer.setRenderTarget(target)
      renderer.render(scene,eye)
      const data=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(target,0,0,w,h,data)
      renderer.setRenderTarget(null)
      return data
    }
    const pavement=site.root.getObjectByName('Boarding pavement')
    const boards=shot(top,17.1),a=shot(low,17.1),b=shot(low,18.67)
    const c=shot(low,16.7,true),d=shot(low,18.7,true)
    let wood=0,warning=0,rough=0,oxidized=0,wet=0,still=0
    for(let j=0;j<h;j++)for(let i=0;i<w-1;i++){
      const k=4*(j*w+i)
      const red=boards[k]-boards[k+1],gold=boards[k+1]-boards[k+2]
      if(i>112&&i<w-114&&red>13&&gold>5)wood++
      if((i<101||i>w-96)&&red>19&&gold>23)warning++
      if(Math.abs(a[k+1]-a[k+5])>14)rough++
      if(a[k]-a[k+1]>22)oxidized++
      if(j<67&&Math.abs(a[k+1]-b[k+1])>9)wet++
      if(c[k+1]!==d[k+1])still++
    }
    target.dispose()
    const mirror=pavement.layers.isEnabled(27)
    site.dispose()
    return {wood,warning,rough,oxidized,wet,still,mirror}
  })
  console.log('Quay panels',salt)
  assert.ok(salt.wood>21760&&salt.warning>3761,'No teak or grip strips between the curb and the rail')
  assert.ok(salt.rough>1777&&salt.oxidized>1706,'The outer sea wall is a plain panel')
  assert.ok(salt.wet>753&&salt.still===0&&salt.mirror,'The seawall misses its wet mark, reflection or reduced motion')

  const rail=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {quays}=await import('/src/elsewhere/quays.ts')
    const {walls,seat,ladder,refuge}=await import('/src/elsewhere/revetment.ts')
    const site=new Site('tide',0)
    const parts=quays(site,[],()=>{})
    const slices=parts?Array.from(parts).length:0
    const rungs=site.root.children.filter(o=>o.name.startsWith('Rescue ladder '))
    if(rungs.length<4)return null
    const pier=site.root.getObjectByName('Pressure piers')
    const ring=site.root.getObjectByName('Life rings')
    const bar=site.root.getObjectByName('Rescue gates')
    const rails=site.root.getObjectByName('Storm cables')
    const scene=new T.Scene()
    scene.add(new T.AmbientLight(0xffffff,Math.PI),site.root)
    const caster=new T.Raycaster()
    caster.ray.direction.set(0,-1,0)
    const w=368,h=316,target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const view=new T.OrthographicCamera(-2.49,2.49,2.171,-2.171,.1,66)
    let tested=0,hit=0,ladders=0,access=0,orange=0,mirror=true
    for(const q of walls()){
      if(q.cross||![60,73,85,88,94].includes(q.i))continue
      const p=seat(q,refuge)
      const {x,y,z}=p
      const d=Math.cos(q.yaw)
      site.update({x,z,yaw:q.yaw},8.7,false,false)
      site.root.updateMatrixWorld(true)
      const steps=ladder(y)
      ladders++
      for(let k=0;k<steps.count;k++){
        const expected=steps.bottom+(k+.5)*steps.spacing
        caster.ray.origin.set(x-.518*d,expected+.13,z)
        const [grip]=caster.intersectObjects(rungs)
        tested++
        if(grip&&Math.abs(grip.point.y-expected)<.068)hit++
      }
      caster.ray.origin.set(x,y+1.4,z)
      const blocked=caster.intersectObject(rails).some(h=>h.distance<1.2)
      const gate=caster.intersectObject(bar).some(h=>h.distance<1.2)
      if(gate&&!blocked)access++
      mirror&&=[pier,...rungs,ring,bar].every(q=>q?.layers.isEnabled(27))
      if(q.i!==94||q.ax>=0)continue
      view.position.set(x-14,y-.61,z-.61)
      view.lookAt(x,y-.61,z-.61)
      renderer.setRenderTarget(target)
      renderer.render(scene,view)
      const data=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(target,0,0,w,h,data)
      renderer.setRenderTarget(null)
      for(let i=0;i<data.length;i+=4)if(data[i]>159&&data[i]-data[i+1]>49&&data[i+1]>32)orange++
    }
    target.dispose()
    site.dispose()
    return {slices,ladders,tested,hit,access,orange,mirror}
  })
  console.log('Ladders',rail)
  assert.ok(rail&&rail.slices>=5&&rail.mirror,'The rail or its reflection is unfinished')
  assert.ok(rail.ladders===30&&rail.hit===rail.tested&&rail.tested>810,'A rung is missing at a surveyed height')
  assert.ok(rail.ladders===rail.access&&rail.orange>721,'A rescue gate is sealed or unmarked')
})
