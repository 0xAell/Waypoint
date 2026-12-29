import assert from 'node:assert/strict'
import {inspect} from './elsewhere-browser.mjs'

await inspect(806,454,async page=>{
  const report=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {street}=await import('/src/elsewhere/road.ts')
    const {elevation,latitude}=await import('/src/manhattan/line.ts')
    const scene=new T.Scene()
    scene.background=new T.Color(0x182330)
    scene.fog=new T.FogExp2(0x426589,.0031)
    const key=new T.DirectionalLight(0xffe5c4,1.48)
    key.position.set(3,6,12)
    scene.add(key,new T.HemisphereLight(0xdeecff,0xffbe94,1.25))
    // Only the reflected view contains the strips of green light.
    // The camera itself looks down at a patch of road or sidewalk.
    const lamp=new T.Group()
    const panel=new T.PlaneGeometry(11,.87)
    const green=new T.MeshBasicMaterial({color:0x44ff73,side:T.DoubleSide})
    green.color.multiplyScalar(2.4)
    for(let i=0;i<9;i++){
      const mesh=new T.Mesh(panel,green)
      mesh.layers.set(27)
      mesh.position.y=.68+i*1.23
      lamp.add(mesh)
    }
    scene.add(lamp)
    const w=316,h=203
    const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const camera=new T.PerspectiveCamera(29,w/h,.045,1800)
    const rows=[]
    for(const place of ['past','future'])for(const path of [false,true]){
      const site=new Site(place,1)
      street(site)
      scene.add(site.root)
      const x=path?-8.12:-4.317,z=latitude(89)+18
      const bus={x:-4.1,z,yaw:0}
      const eye=elevation(z)
      camera.position.set(x,eye+1.56,z)
      camera.lookAt(x,eye,z+2.72)
      camera.updateMatrixWorld(true)
      lamp.position.set(x,eye,z+9.1)
      function image(t,on=true,small=false,reduced=false){
        const pixels=new Uint8Array(w*h*4)
        lamp.visible=on
        site.update(bus,t,small,reduced)
        for(const f of site.prepare)f(renderer,camera,small)
        renderer.setRenderTarget(target)
        renderer.render(scene,camera)
        renderer.readRenderTargetPixels(target,0,0,w,h,pixels)
        renderer.setRenderTarget(null)
        return pixels
      }
      function compare(a,b){
        let change=0,green=0,count=0
        for(let y=13;y<h-17;y++)for(let x=81;x<w-81;x++){
          const k=4*(y*w+x)
          const d=a[k+1]-b[k+1]
          if(Math.abs(d)>4)change++
          green+=d
          count++
        }
        return {green:green/count,change}
      }
      const lampOn=image(18)
      const lampOff=image(18.076,false)
      const reflection=compare(lampOn,lampOff).green
      const hit=compare(image(18.161),image(18.269)).change
      const still=compare(image(18,true,false,true),image(22,true,false,true)).change
      const eco=compare(image(19,true,true),image(19.24,false,true)).change
      rows.push({place,path,reflection,hit,still,eco})
      site.dispose()
    }
    panel.dispose()
    green.dispose()
    target.dispose()
    return rows
  })
  console.table(report)
  for(const {place,path,reflection,hit,still,eco} of report){
    const spot=place+(path?' footway':' road')
    assert.ok(reflection>1.4,'No visible reflection on the '+spot)
    assert.ok(hit>25,'No rain broke the reflection on the '+spot)
    assert.equal(still,0,'Reduced motion left moving ripples on the '+spot)
    assert.equal(eco,0,'The '+spot+' ignored eco reflection settings')
  }

  const roadwork=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {street}=await import('/src/elsewhere/road.ts')
    const {elevation,FIFTH,half,latitude,MADISON,width}=await import('/src/manhattan/line.ts')
    const scene=new T.Scene()
    scene.fog=new T.FogExp2(0x34485a,.0026)
    scene.add(new T.AmbientLight(0xffffff,Math.PI))
    const w=248
    const target=new T.WebGLRenderTarget(w,w,{colorSpace:T.SRGBColorSpace})
    const camera=new T.OrthographicCamera(-.62,.62,.62,-.62,.01,13)
    const pixels=new Uint8Array(w*w*4)
    const measure=(eye,lookAt,worldWidth,vertical)=>{
      const d=worldWidth*.5
      Object.assign(camera,{left:-d,right:d,top:d,bottom:-d})
      camera.up.set(0,vertical?0:1,vertical?-1:0)
      camera.position.set(...eye)
      camera.lookAt(...lookAt)
      camera.updateProjectionMatrix()
      renderer.setRenderTarget(target)
      renderer.render(scene,camera)
      renderer.readRenderTargetPixels(target,0,0,w,w,pixels)
      renderer.setRenderTarget(null)
    }
    const l=(x,y)=>pixels[4*(w*y+x)+1]
    const rows=[]
    for(const place of ['past','future','alpine','ember','tide']){
      const site=new Site(place,0)
      street(site)
      scene.add(site.root)
      for(const center of [FIFTH,MADISON]){
        const dir=center===FIFTH?1:-1
        const curb=center-dir*half(center)
        const a=latitude(89)+width(89),b=latitude(88)-width(88)
        const z=dir>0?b-5.98:a+5.98
        const x=curb+dir*.28
        const y=elevation(z)
        site.update({x,z,yaw:0},0,false,true)
        measure([x,y+2,z],[x,y,z],1.24,true)
        let slits=0
        for(let j=53;j<195;j++)if(l(124,j)+18<l(124,j+1))slits++
        const mx=curb+dir*2.76,mz=(a+b)*.5
        measure([mx,y+2,mz],[mx,y,mz],1.24,true)
        let rim=0
        for(let i=0;i<96;i++){
          const t=i*Math.PI/48
          const sample=r=>l(Math.round(123.5+r*Math.cos(t)),Math.round(123.5+r*Math.sin(t)))
          rim+=sample(65)-sample(70)
        }
        // A straight-on view at a real curb should show stone and a
        // darker joint at its foot, not vertical strips of the footway.
        measure([x,y+.09,z],[curb,y+.09,z],.12,false)
        let up=0,side=0,bottom=0
        for(let x=30;x<205;x++)for(let y=22;y<202;y++){
          up+=Math.abs(l(x,y+18)-l(x,y))
          side+=Math.abs(l(x+18,y)-l(x,y))
          bottom+=l(x,210)-l(x,8)
        }
        let boots=0,steps=0
        if(place==='alpine'){
          // Inspect several alternating soles. Compare the compacted
          // snow with nearby powder on both sides of the same step.
          const first=Math.floor((a+4)/.59)
          for(let i=first;i<first+9;i++){
            const stepZ=(i+.5)*.59,foot=i%2===0?-1:1
            const path=1.69+.2*Math.cos(stepZ*.221)+.09*Math.sin(stepZ*.72)
            const sx=curb-dir*(path+.084*foot)
            measure([sx,y+2,stepZ],[sx,y,stepZ],.62,true)
            let press=0,n=0
            for(let x=115;x<134;x++)for(let y=80;y<168;y++){
              if(y>100&&y<121)continue
              press+=.5*(l(x+60,y)+l(x-60,y))-l(x,y)
              n++
            }
            boots+=press/n
            if(press/n>6.5)steps++
          }
          boots/=9
        }
        rows.push({place,avenue:dir,boots,steps,slits,rim:rim/96,curb:up/Math.max(1,side),bottom:bottom/(175*180)})
      }
      site.dispose()
    }
    target.dispose()
    return rows
  })
  console.table(roadwork)
  for(const {place,boots,steps,slits,rim,curb,bottom} of roadwork){
    assert.ok(slits>=6,place+' catch basin lacks open slots')
    assert.ok(rim>9,place+' service lid lacks a sealed ring')
    assert.ok(curb>.26,place+' curb still stretches its top surface')
    assert.ok(bottom>4,place+' curb has no foot contact')
    if(place==='alpine')assert.ok(boots>8&&steps>=6,'No alternating footprints on the packed path')
  }

  const curbside=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {fixtures}=await import('/src/elsewhere/fixtures.ts')
    const {FIFTH,half,elevation}=await import('/src/manhattan/line.ts')
    const x=FIFTH-half(FIFTH)-.73,z=-2191
    const posts=[
      {x:x-.105,z:z-.48,hx:.19,hz:.19,surface:'metal'},
      {x,z:z+.46,hx:.34,hz:.34,surface:'metal'},
    ]
    const eye=new T.OrthographicCamera(-1,1,1.481,-.097,.01,18)
    const y=elevation(z)+.17
    eye.position.set(x+9,y+1.27,z+.76)
    eye.lookAt(x,y,z)
    const w=418,h=330,target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const views=[]
    let last
    for(const place of ['past','future','alpine','ember','tide']){
      const site=new Site(place,0)
      fixtures(site,posts)
      site.update({x:-4,z,yaw:0},13.97,false,false)
      const scene=new T.Scene()
      scene.add(site.root,new T.HemisphereLight(0xf9f6ee,0xc1a782,Math.PI))
      scene.background=new T.Color(0x060a18)
      renderer.setRenderTarget(target)
      renderer.render(scene,eye)
      const frame=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(target,0,0,w,h,frame)
      renderer.setRenderTarget(null)
      let bright=0,plug=0,bin=0,detail=0,changed=0
      for(let j=0;j<h;j++)for(let i=0;i<w-1;i++){
        const k=(w*j+i)*4
        if(last&&Math.abs(last[k+1]-frame[k+1])>23)changed++
        if(frame[k+1]===10)continue
        if(frame[k]>156||frame[k+1]>151||frame[k+2]>151)bright++
        if(i<w*.5)bin++
        else plug++
        if(Math.abs(frame[k+1]-frame[k+5])>13)detail++
      }
      views.push({place,bright,plug,bin,detail,changed})
      site.dispose()
      last=frame
    }
    target.dispose()
    return views
  })
  console.table(curbside)
  for(const q of curbside){
    assert.ok(q.plug>6200&&q.bin>17500&&q.bin>q.plug*1.51,q.place+' swapped the utility valve and the litter basket')
    assert.ok(q.detail>1450&&q.bright>740,'No visible surface fittings on '+q.place)
    if(q!==curbside[0])assert.ok(q.changed>13690,'Unchanged street fittings on '+q.place)
  }

  const junctions=await page.evaluate(async()=>{
    const {renderer,THREE:T,city}=window.waypoint
    const {Landscape}=await import('/src/elsewhere/landscape.ts')
    const {latitude,FIFTH,MADISON,elevation}=await import('/src/manhattan/line.ts')
    const w=259,h=164
    const camera=new T.PerspectiveCamera(12,w/h,.06,1540)
    const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const result=[]
    city.start(2,0,4178)
    const {district:D,bus:coach}=city.duty
    const m=new Landscape(D)
    for(const place of ['past','future','alpine','ember','tide']){
      for(const [x,i,dir] of [[MADISON,97,-1],[FIFTH,57,1]]){
        const z=latitude(i),y=elevation(z)
        const eye={x,z:z-101*dir,yaw:dir===1?0:Math.PI}
        D.update(coach,.016,7,false,false)
        m.update(place,1,eye,7,false,false)
        const {scene}=D
        const names=['Terminal halls','Terminal lights','Roof machinery','End of line boards']
        const pieces=names.map(name=>scene.getObjectByName(name))
        if(!pieces.every(q=>q&&q.visible))throw Error('No destination beyond East '+i+' on '+place)
        camera.position.set(x,y+4,eye.z)
        camera.lookAt(x,y+7,z+dir*21)
        camera.updateMatrixWorld(true)
        m.render(renderer,camera,false)
        const sample=()=>{
          const pixels=new Uint8Array(w*h*4)
          renderer.setRenderTarget(target)
          renderer.render(scene,camera)
          renderer.readRenderTargetPixels(target,0,0,w,h,pixels)
          renderer.setRenderTarget(null)
          return pixels
        }
        const seen=sample()
        // At the long end of the pocket camera, even a shallow canopy
        // or roof strip through the letters is easy to see.
        const ray=new T.Raycaster(),aim=new T.Vector3()
        let obstructed=0
        for(let j=0;j<7;j++)for(let k=0;k<22;k++){
          aim.set(x-4.721+.449*k,y+6.12+.191*j,z+dir*17.74)
          ray.set(camera.position,aim.sub(camera.position).normalize())
          if(ray.intersectObjects(pieces,false)[0]?.object!==pieces[3])obstructed++
        }
        if(obstructed)throw Error(place+' has '+obstructed+' obstructed points on the terminal sign')
        if(place==='alpine'){
          for(const side of [-1,1])for(let k=0;k<3;k++){
            aim.set(x+side*(1.805+2.127*k),y+3.44,z+dir*21.951)
            ray.set(camera.position,aim.sub(camera.position).normalize())
            if(ray.intersectObjects(pieces,false)[0]?.object!==pieces[1])throw Error('An alpine loading door has no visible window')
          }
        }
        const coat=pieces[0].material
        const base=new T.MeshLambertMaterial({vertexColors:true})
        pieces[0].material=base
        const fresh=sample()
        pieces[0].material=coat
        base.dispose()
        const lights=pieces[1]
        lights.visible=false
        const plain=sample()
        pieces.forEach(q=>q.visible=false)
        const empty=sample()
        pieces.forEach(q=>q.visible=true)
        let contrast=0,diff=0,lit=0,inner=0,worn=0
        for(let j=0;j<h;j++)for(let k=0;k<w-1;k++){
          const q=4*(w*j+k)
          if(Math.abs(seen[q+1]-seen[q+5])>21)contrast++
          if(Math.abs(seen[q+1]-empty[q+1])>9){
            diff++
            if(k>w*.25&&k<w*.75&&j>h*.28&&j<h*.689)inner++
          }
          if(Math.abs(seen[q+1]-plain[q+1])>19)lit++
          if(Math.abs(seen[q+1]-fresh[q+1])>7)worn++
        }
        result.push({place,i,contrast,diff,lit,inner,worn})
      }
      D.update(coach,.016,8,false,false)
      m.update(null,0,coach,8,false,false)
    }
    target.dispose()
    m.dispose()
    return result
  })
  console.table(junctions)
  for(const q of junctions){
    assert.ok(q.inner>2180&&q.diff>6750,q.place+' left the horizon empty')
    assert.ok(q.contrast>701&&q.lit>68,q.place+' terminal has no visible ornament or lighting')
    assert.ok(q.worn>963,q.place+' terminal lost the surface grain and shelter under the canopy')
  }
})
