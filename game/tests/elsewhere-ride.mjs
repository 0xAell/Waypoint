import assert from 'node:assert/strict'
import {inspect} from './elsewhere-browser.mjs'

await inspect(988,580,async page=>{
  const result=await page.evaluate(async()=>{
    const {city,THREE:T,renderer}=window.waypoint
    const {elevation,latitude}=await import('/src/manhattan/line.ts')
    const {Landscape}=await import('/src/elsewhere/landscape.ts')
    const check=(yes,message)=>{if(!yes)throw Error(message)}
    check(Landscape,'The duty cannot change scenery')
    const cam=new T.PerspectiveCamera(65,988/580,.069,1900)
    const report=[]
    for(const [line,mode] of [[0,0],[1,1],[2,2]]){
      city.start(line,mode,1879)
      const d=city.duty,D=d.district,bus=d.bus
      const {x,z,yaw}=bus
      const {scene,sky,scenery}=D
      const count=scene.children.length
      const surrounds=scene.children.slice()
      const probe=new T.Raycaster()
      const poles=D.col.all.filter(p=>!p.disabled&&p.surface==='metal'&&Math.abs(p.hx-.15)<.004&&Math.abs(p.z-bus.z)<63&&Math.abs(p.x-bus.x)<16)
      const trunks=D.col.all.filter(p=>!p.disabled&&p.surface==='timber'&&Math.abs(p.hx-.23)<.004&&Math.abs(p.z-bus.z)<39&&Math.abs(p.x-bus.x)<16)
      check(trunks.length>0,'No nearby tree probes')
      check(poles.length>0,'No nearby lamp collision probes')
      const lights=()=>[
        sky.fog.color.getHex(),sky.fog.density,sky.hemi.color.getHex(),
        sky.hemi.groundColor.getHex(),sky.hemi.intensity,sky.sun.color.getHex(),
        sky.sun.intensity,...sky.sun.position.toArray()
      ].join('/')
      let ordinary,ordinaryMist
      const m=new Landscape(D)
      const draw=(place,phase,clock,reduced=false)=>{
        D.update(bus,1/60,clock,line===1,reduced)
        // Make the local weather measurably different every tick, even
        // with a stationary bus. It continues to advance during a visit.
        sky.sun.position.x+=.121*clock
        sky.sun.intensity+=.01739*clock
        sky.hemi.intensity+=.0081*clock
        sky.fog.density+=.0000417*clock
        sky.fog.color.offsetHSL(.002*clock,0,.0042*clock)
        ordinary=lights()
        ordinaryMist=sky.fog.color.getHex()
        m.update(place,phase,bus,clock,line===1,reduced)
        check(d.bus===bus&&x===bus.x&&z===bus.z&&yaw===bus.yaw,'The driver moved during a change of scene')
        check(scenery.visible===!m.substituted,'Two eras left visible')
      }
      const places=['past','future','alpine','ember','tide']
      const daylight=new Set()
      for(const place of places){
        draw(place,0,2)
        check(!m.substituted&&m.visibility===1,'Arrival started in hard fog')
        check(ordinary===lights(),'The first hint of weather changed the local sky before the approach')
        draw(place,.3,3)
        check(!m.substituted&&m.visibility<1,'A hard cut replaced the weather bank')
        draw(place,.5,4)
        check(m.substituted&&m.visibility===0,'The new place was exposed without the bank')
        draw(place,1,6,line===1)
        check(m.visibility===1&&m.place===place,'The fog never lifted')
        check(ordinary!==lights(),'Original lighting did not change')
        check(ordinaryMist!==sky.fog.color.getHex(),'The new sky was tinted with the original Manhattan fog')
        daylight.add(lights())
        const stable=lights()
        draw(place,1,7,line===1)
        check(stable===lights(),'Destination fog shade drifted between ticks')
        const h=d.route.at(d.s).y
        cam.position.set(bus.x-1,h+3,bus.z+6)
        cam.lookAt(bus.x-5,h+8,bus.z+42)
        cam.updateMatrixWorld()
        renderer.info.reset()
        const target=renderer.getRenderTarget()
        const before=renderer.info.render.calls
        m.render(renderer,cam,line===1)
        check(renderer.getRenderTarget()===target,'A reflection kept the display target')
        if(place==='alpine'||place==='tide'){
          const reflected=renderer.info.render.calls-before
          if(line===1)check(reflected===0,'Eco mode rendered offscreen water')
          else check(reflected>0,'The water never reflected the mountains or the sky')
        }
        renderer.shadowMap.needsUpdate=true
        renderer.render(scene,cam)
        const {calls,triangles,points}=renderer.info.render
        if(place==='alpine'){
          check(line===1?points<1000:points>=1000,'Full and reduced-motion snowfall were identical')
        }
        const terrain={alpine:'Vesper ridge and glacier',past:'Autumn meadow',ember:'Wind-carved plateau'}[place]
        if(terrain){
          const group=scene.getObjectByName(terrain)
          check(group?.isLOD,place+' submits unseen terrain to every mirror')
          const total=group.children.reduce((sum,m)=>sum+m.geometry.index.count,0)
          const submitted=()=>group.children.reduce((sum,m)=>sum+(m.visible?m.geometry.drawRange.count:0),0)
          const primary=submitted()
          const rear=cam.clone()
          rear.rotateY(Math.PI)
          rear.updateMatrixWorld(true)
          group.update(rear)
          const reverse=submitted()
          group.update(cam)
          check(primary+reverse>0&&Math.min(primary,reverse)<.68*total,
            terrain+' did not respond to the current lens '+[primary,reverse,total])
        }
        const newRoot=scene.children.filter(o=>!surrounds.includes(o))
        if(!mode){
          const w=256,h=144,probeView=cam.clone()
          const frame=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
          const ridge=terrain&&scene.getObjectByName(terrain)
          const selection=newRoot[0].getObjectByName('View ranges')
          const batches=[]
          newRoot[0].traverse(o=>{
            if(o.isInstancedMesh&&Object.hasOwn(o,'onBeforeRender'))batches.push([o,o.onBeforeRender])
          })
          check(selection?.isLOD&&batches.length>2,'Instance visibility is missing on '+place)
          const capture=()=>{
            const pixels=new Uint8Array(4*w*h)
            renderer.setRenderTarget(frame)
            renderer.render(scene,probeView)
            renderer.readRenderTargetPixels(frame,0,0,w,h,pixels)
            renderer.setRenderTarget(target)
            return pixels
          }
          let savings=0
          for(const [dx,dz] of [[.09,1],[-1,-.21],[.78,-1]]){
            probeView.lookAt(bus.x+dx*53,elevation(bus.z)+9,bus.z+dz*53)
            probeView.updateMatrixWorld(true)
            const start=renderer.info.render.triangles
            const selected=capture()
            const middle=renderer.info.render.triangles
            selection.autoUpdate=false
            for(const [mesh] of batches)mesh.onBeforeRender=()=>{}
            if(ridge){
              ridge.autoUpdate=false
              for(const part of ridge.children){
                part.visible=true
                part.geometry.setDrawRange(0,Infinity)
              }
            }
            const control=capture()
            const end=renderer.info.render.triangles
            if(ridge)ridge.autoUpdate=true
            selection.autoUpdate=true
            for(const [mesh,fn] of batches)mesh.onBeforeRender=fn
            let changed=0
            for(let i=0;i<control.length;i+=4)if(Math.abs(selected[i+1]-control[i+1])>14)changed++
            check(changed<32,place+' clipped '+changed+' visible pixels at heading '+[dx,dz])
            savings+=end-middle-(middle-start)
          }
          check(savings>67000,'Too much invisible detail entered the '+place+' draw list, '+savings+' triangles saved')
          frame.dispose()
        }
        for(const pole of [...poles,...trunks]){
          probe.ray.origin.set(pole.x-1,elevation(pole.z)+.44,pole.z)
          probe.ray.direction.set(1,0,0)
          probe.far=1.2
          const hits=probe.intersectObjects(newRoot,true)
          check(hits.some(h=>h.object.isMesh&&h.object.visible&&h.distance>.55&&h.distance<1.03),place+' left an invisible post in the way '+[pole.x,pole.z])
        }
        check(calls>5&&triangles>1000,'No visible scenery')
        for(const xProbe of [bus.x-1.38,bus.x,bus.x+1.38]){
          probe.ray.origin.set(xProbe,elevation(bus.z)+2.5,bus.z)
          probe.ray.direction.set(0,0,1)
          probe.far=42
          const blocked=probe.intersectObjects(newRoot,true).find(h=>h.object.isMesh&&h.object.visible&&h.object.material.depthWrite&&!h.object.material.transparent)
          check(!blocked,place+' obstructed a driving sight line at '+xProbe+' with '+blocked?.object.name)
        }
        if(place==='alpine'||place==='tide'){
          probe.ray.origin.set(-9,elevation(bus.z)+.95,bus.z)
          probe.ray.direction.set(-1,0,0)
          probe.far=3.65
          const edge=probe.intersectObjects(newRoot,true).find(h=>h.object.isMesh&&h.object.visible&&h.distance>2.3)
          check(edge,'Nothing guards the drop from the boarding pavement to the lake')
        }
        if(place==='future'){
          const skyline=newRoot[0].children.filter(o=>o.name.startsWith('Canopy towers'))
          check(skyline.length>=6&&skyline.filter(s=>s.visible).length>=3,'An empty skyline in Canopy District')
          const panes=skyline.reduce((n,s)=>n+s.geometry.index.count/3*s.count*(s.castShadow?2:1),0)
          check(panes<219000,'Distant towers are still shedding detail into the street shadow map, '+panes+' triangles')
          const decks=scene.getObjectByName('Atriums')
          check(decks&&decks.count>6,'No street level buildings in the future')
          const water=scene.getObjectByName('Water gardens')
          const paths=scene.getObjectByName('Collector walks')
          check(water&&paths,'Canopy District has no water gardens')
          probe.ray.origin.set(-97,60,bus.z)
          probe.ray.direction.set(0,-1,0)
          probe.far=60
          const pool=probe.intersectObject(water,false)[0]
          check(pool&&pool.point.y<elevation(bus.z)&&pool.point.y>elevation(bus.z)-5,'Dry park or a flooded path')
          check(water.material.uniforms.hasImage.value===(line===1?0:1),'The park lost its reflection or ignored eco mode')
          const falls=scene.getObjectByName('Irrigation curtain')
          const orchard=scene.getObjectByName('Orchard petals')
          check(falls&&falls.count>0&&orchard&&orchard.count>0,'The water gardens have no orchards or cascades')
          check(falls.material.uniforms.seconds.value===(line===1?0:7),'The cascade ignored the duty clock')
          const vines=scene.getObjectByName('Trailing gardens')
          const leaves=scene.getObjectByName('Rooftop grove')
          check(vines&&vines.count>=6&&leaves&&leaves.count>7,'The roof terraces have no planting')
          const suites=newRoot[0].children.filter(o=>o.name==='Shop interiors')
          const notices=scene.getObjectByName('Arcade lettering')
          check(suites.reduce((n,o)=>n+o.count,0)>8&&notices&&notices.count>5,'The tower lobbies have no arcade tenants')
          let area=0
          for(const suite of suites){
            const {width,height}=suite.material.uniforms.rooms.value.image
            area+=width*height
            check(width*height<=650000,'A large room atlas stalls the crossing')
          }
          check(area>=24*320*192,'No room art is available')
          const taxis=scene.getObjectByName('Air taxis')
          check(taxis&&taxis.count>=1,'Empty air lanes')
          const gardens=scene.getObjectByName('Walk railings')
          const flora=scene.getObjectByName('Fire grass')
          check(gardens&&gardens.count>0&&flora&&flora.instanceMatrix.count>144,'An unfinished or unplanted park')
          const rail=scene.getObjectByName('Skyway')
          const pods=scene.getObjectByName('Suspended power cars')
          check(rail&&rail.count>57&&pods&&pods.count>0,'The elevated loop has no track or no traffic')
          const a=new T.Matrix4(),b=new T.Matrix4()
          const cab=new T.Matrix4()
          taxis.getMatrixAt(0,cab)
          pods.getMatrixAt(0,a)
          draw(place,1,9,line===1)
          taxis.getMatrixAt(0,b)
          check(cab.equals(b)===(line===1),'A taxi ignored reduced motion or the duty clock')
          pods.getMatrixAt(0,b)
          check(a.equals(b)===(line===1),'The aerial tram was frozen or ignored reduced motion')
          const z=latitude(line===1?76:93)+37
          for(const [x,dir] of [[.9,1],[155.7,-1],[155.7,1]]){
            probe.ray.origin.set(x,elevation(z)+3.5,z)
            probe.ray.direction.set(dir,0,0)
            probe.far=19
            const wall=probe.intersectObject(decks,false).find(o=>o.distance>11.5)
            check(wall,'A future plaza has no frontage across the pavement')
          }
        }
        if(place==='past'){
          const walls=scene.getObjectByName('Setback facades')
          check(walls&&walls.count>0,'No buildings on the period street')
          const shops=newRoot[0].children.filter(o=>o.name==='Shop windows')
          let area=0
          for(const shop of shops){
            const {width,height}=shop.material.map.image
            area+=width*height
            check(width*height<=650000,'A large window atlas stalls the crossing')
          }
          check(shops.reduce((n,o)=>n+o.count,0)>5&&area>=32*512*256,'Period shops have no street art')
          const theatres=scene.getObjectByName('Cinema blades')
          const doors=scene.getObjectByName('Brass doors')
          check(theatres&&theatres.instanceMatrix.count>=10&&doors&&doors.count>0,'The old street has no lit theatres or entrances')
          const drifting=scene.getObjectByName('Falling leaves')
          check(drifting&&drifting.visible===(line!==1),'The autumn wind ignores reduced motion')
          const coaches=scene.getObjectByName('Crosstown train')
          check(coaches&&(line===1||coaches.count>0),'No cars on the elevated line')
          if(coaches.count){
            const a=new T.Matrix4(),b=new T.Matrix4()
            coaches.getMatrixAt(0,a)
            draw(place,1,10,line===1)
            coaches.getMatrixAt(0,b)
            check(a.equals(b)===(line===1),'The railway ignored the duty clock or reduced motion')
          }
          for(const detail of ['Fire escapes','Water tanks','Steam grilles','Park flags']){
            check(scene.getObjectByName(detail)?.instanceMatrix.count>0,'The old street lacks '+detail)
          }
          const dirigible=scene.getObjectByName('Meridian')
          check(dirigible,'The park is missing its transatlantic mail flight')
          const at=dirigible.position.clone()
          draw(place,1,14,line===1)
          check(at.equals(dirigible.position)===(line===1),'The transatlantic mail flight ignored reduced motion or the duty clock')
          check(dirigible.position.y>=65&&dirigible.position.x<-57,'Dirigible is too close to the skyline')
          const street=line===1?76:93
          const z=latitude(street)+21
          for(const [x,dir] of [[.9,1],[155.7,-1],[155.7,1]]){
            probe.ray.origin.set(x,elevation(z)+11,z)
            probe.ray.direction.set(dir,0,0)
            probe.far=16
            const wall=probe.intersectObject(walls,false).find(o=>o.distance>11.5)
            check(wall,'A shop row is absent or too close to the kerb')
          }
        }
        if(place==='tide'){
          const school=scene.getObjectByName('Sail rays')
          check(school&&school.count>0,'The sky route was empty')
          const blades=scene.getObjectByName('Wind rotors')
          check(blades&&blades.count>0,'No turbine bank visible from the pier')
          const a=new T.Matrix4(),b=new T.Matrix4(),rotor=new T.Matrix4()
          blades.getMatrixAt(0,rotor)
          school.getMatrixAt(0,a)
          draw(place,1,18,line===1)
          school.getMatrixAt(0,b)
          check(a.equals(b)===(line===1),'The migration ignored the duty clock or reduced motion')
          blades.getMatrixAt(0,b)
          check(rotor.equals(b)===(line===1),'The turbine ignored the duty clock or reduced motion')
        }
        if(place==='ember'){
          const dial=scene.getObjectByName('Tracking dish')
          check(dial,'A mine lost its tracking station')
          const plume=scene.getObjectByName('Dust columns')
          const mail=scene.getObjectByName('Orbital mail')
          check(plume&&mail,'Air over Orison is empty')
          const location=mail.position.clone()
          const bearing=dial.quaternion.clone()
          draw(place,1,14,line===1)
          check(location.equals(mail.position)===(line===1),'The supply ship lost contact with the duty clock')
          check(bearing.equals(dial.quaternion)===(line===1),'Radio telescope either stuck or moving during reduced motion')
        }
        report.push({line,mode,place,calls,triangles})
        if(mode===0){
          // Inspect the stop stripe before 91st through the actual road
          // material. Compare it with unpainted track one metre upstream.
          const test=new T.PerspectiveCamera(51,1,.05,56)
          test.position.set(-4.16,elevation(-2684.6)+4.5,-2684.6)
          test.rotation.x=-Math.PI/2
          const box=new T.WebGLRenderTarget(64,64,{colorSpace:T.SRGBColorSpace})
          const pixels=new Uint8Array(64*64*4)
          renderer.setRenderTarget(box)
          renderer.render(scene,test)
          renderer.readRenderTargetPixels(box,0,0,64,64,pixels)
          renderer.setRenderTarget(target)
          box.dispose()
          function lineLight(row){
            let l=0
            for(let x=19;x<45;x++)l+=pixels[(row*64+x)*4+1]
            return l/26
          }
          const stripe=lineLight(32),track=lineLight(47)
          check(stripe>track+18,place+' lost its stop stripe, green intensity '+[stripe,track])
          if(place==='ember'||place==='tide'){
            // Aim above the terrain, away from the sun. The limb of a
            // neighbouring world should interrupt the smooth sky gradient
            // over several consecutive scan lines on both approaches.
            for(const dz of [-1,1]){
              test.position.set(0,1435,0)
              test.fov=34
              test.updateProjectionMatrix()
              test.lookAt(dz>0?-.14:.16,1435.22,dz)
              const crop=new T.WebGLRenderTarget(64,64,{colorSpace:T.SRGBColorSpace})
              renderer.setRenderTarget(crop)
              renderer.render(scene,test)
              renderer.readRenderTargetPixels(crop,0,0,64,64,pixels)
              renderer.setRenderTarget(target)
              crop.dispose()
              let count=0
              for(let row=18;row<48;row++){
                let steep=0
                for(let col=2;col<62;col++){
                  const q=4*(row*64+col)
                  steep=Math.max(steep,Math.abs(pixels[q+1]-pixels[q-7]))
                }
                if(steep>34)count++
              }
              check(count>7,place+' has an empty sky facing '+dz+', only '+count+' detailed rows')
            }
          }
        }
        draw(place,.36,11)
        draw(place,0,11.7)
        check(ordinary===lights(),'The return blended into obsolete local weather')
        draw(null,0,12)
        check(ordinary===lights()&&scenery.visible&&D.weather.group.visible,'Original weather or lamps did not return '+JSON.stringify({line,place,ordinary,current:lights(),scenery:scenery.visible,weather:D.weather.group.visible}))
      }
      check(daylight.size===places.length,'Two destinations shared the same light and atmosphere')
      draw('tide',1,13)
      m.dispose()
      check(ordinary===lights()&&scenery.visible&&D.weather.group.visible,'A second duty would inherit the wrong sky')
      check(scene.children.length===count,'Departed scenery stayed attached')
    }
    return report
  })
  assert.equal(result.length,15)
  console.table(result)
})
