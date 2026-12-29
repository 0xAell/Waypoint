import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {shift} from './through-harness.mjs'
import {mountAtlas} from './album-world-browser.mjs'

// No audio file, application media index or external network is needed.
// Mount the real scenery in the ordinary local service, at the exact
// Landscape hook. The duty and the interior still use their own cameras.
const evidence=resolve(process.env.ALBUM_VIEWS||'captures/album-worlds')
const specific=process.argv.slice(2).map(Number)
const angles=(process.env.ANGLES||'wheel,follow,right,left').split(',')
const times=(process.env.TIMES||'.09,.53,.91').split(',').map(Number)
const width=Number(process.env.WIDTH)||1160
const height=Math.round(width*(Number(process.env.PICTURE_RATIO)||9/16))
const pose=process.env.POSE?.split(',').map(Number)
const hide=process.env.HIDE?.split(',')??[]
const route=Number(process.env.ROUTE)||0
const warm=process.env.WARM==='1'
const samples=[]
await mkdir(evidence,{recursive:true})
for(const angle of angles){
  await shift(async page=>{
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{
      if(m.type()==='error')errors.push(m.text())
    })
    const count=await mountAtlas(page,{angle,route})
    if(process.env.DRIVE)await page.evaluate(sec=>waypoint.run(sec),Number(process.env.DRIVE))
    for(const number of specific.length?specific:count){
      for(const t of times){
        const sample=await page.evaluate(({number,t,warm,pose,hide})=>{
          const {worlds,places}=window.atlas
          const {city:c,run,draw,renderer:r}=window.waypoint
          const p=places.find(p=>p.number===number)
          if(!p)throw Error('No place '+number)
          const d=c.duty
          const duration=p.duration||200
          const frame={id:p.id,number,progress:t,time:t*duration,duration,blend:1,title:'Fixture',artist:'Test',titleEn:'Test',
            energy:.53,paused:false,preview:true,cue:null,next:null,timing:'missing',accent:p.accent,destination:p.name}
          const before=performance.now()
          const first=window.atlas.frame?.number!==number
          let approach=0
          window.atlas.frame=frame
          if(warm&&first)for(let i=0;i<40;i++){
            frame.blend=i/100
            const start=performance.now()
            run(1/60);draw()
            approach=Math.max(approach,performance.now()-start)
          }
          frame.blend=1
          const now=performance.now()
          run(1/60)
          if(!worlds.ready||!worlds.substituted||d.district.scenery.visible)throw Error('Missing scenery '+number)
          const built=performance.now()
          draw()
          if(pose){
            const [x,y,z,c,h,a,span]=pose
            const {elevation}=window.atlas
            const scene=d.district.scene,cam=new window.atlas.PerspectiveCamera(45,1,.069,1900)
            scene.traverse(o=>{if(hide.some(n=>o.name.startsWith(n)))o.visible=false})
            cam.position.set(x,elevation(-2941.4)+y,z)
            cam.lookAt(c,elevation(a)+h,a)
            const distance=Math.hypot(c-x,elevation(a)+h-cam.position.y,a-z)
            cam.aspect=r.domElement.width/r.domElement.height
            cam.fov=(360/Math.PI)*Math.atan(span/(2*distance*cam.aspect))
            cam.updateProjectionMatrix()
            cam.updateMatrixWorld()
            worlds.render(r,cam,false)
            r.setRenderTarget(null)
            r.setViewport(0,0,r.domElement.clientWidth,r.domElement.clientHeight)
            r.setScissorTest(false)
            r.clear()
            r.render(scene,cam)
          }
          const done=performance.now()
          const data=r.domElement.toDataURL('image/jpeg',.94).split(',')[1]
          return {number,t,name:p.name,route:d.line.code,position:[d.bus.x,d.bus.z],first,msBuild:built-now,
            msTotal:done-before,msRender:done-built,msApproach:approach,draws:r.info.render.calls,
            tris:r.info.render.triangles,textures:r.info.memory.textures,geometries:r.info.memory.geometries,
            programs:r.info.programs.length,data}
        },{number,t,warm,pose,hide})
        const {data,...result}=sample
        samples.push({...result,angle})
        const file=[String(number).padStart(3,'0'),angle,Math.round(t*1000)].join('-')+'.jpg'
        await writeFile(resolve(evidence,file),Buffer.from(data,'base64'))
        assert.deepEqual(errors,[])
      }
      console.log(angle,number,samples.at(-1).name,samples.at(-1).draws,samples.at(-1).tris)
    }
    const clean=await page.evaluate(()=>{
      window.atlas.frame=null
      waypoint.run(1/60)
      waypoint.draw()
      const d=waypoint.city.duty
      return [d.district.scenery.visible,d.district.weather.group.visible,!window.atlas.worlds.substituted]
    })
    assert.deepEqual(clean,[true,true,true])
    await writeFile(resolve(evidence,angle+'-views.json'),JSON.stringify(samples.filter(s=>s.angle===angle),null,2))
  },{viewport:{width,height}})
}
