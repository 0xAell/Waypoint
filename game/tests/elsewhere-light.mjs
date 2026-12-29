import assert from 'node:assert/strict'
import {inspect} from './elsewhere-browser.mjs'

await inspect(768,432,async page=>{
  const report=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {shafts}=await import('/src/elsewhere/light.ts')
    const {horizon}=await import('/src/elsewhere/horizon.ts')
    const {elevation}=await import('/src/manhattan/line.ts')
    const bus={x:-4,yaw:0,z:-2057}
    const y=elevation(bus.z)
    const street=new T.Scene()
    street.background=new T.Color(0)
    const sun=new T.DirectionalLight(0xffffff,1)
    sun.castShadow=true
    sun.target.position.set(bus.x,y+4,bus.z+13)
    Object.assign(sun.shadow.camera,{left:-55,right:55,bottom:-55,top:55,near:10,far:260})
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.mapSize.set(512,512)
    street.add(sun,sun.target,new T.HemisphereLight())
    // This opaque screen lives in the shadow pass only. Moving it must
    // change the volume of lit air without covering a camera pixel.
    const shade=new T.Mesh(new T.PlaneGeometry(160,160),
      new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false,depthWrite:false}))
    shade.castShadow=true
    street.add(shade)
    const cam=new T.PerspectiveCamera(52,1.6,.07,1900)
    cam.position.set(bus.x,y+2.12,bus.z)
    cam.lookAt(bus.x-11,y+12,bus.z+42)
    cam.updateMatrixWorld(true)
    const w=224,h=140
    const target=new T.WebGLRenderTarget(w,h)
    const bytes=new Uint8Array(w*h*4)
    function exposure(){
      renderer.shadowMap.enabled=renderer.shadowMap.needsUpdate=true
      renderer.setRenderTarget(target)
      renderer.render(street,cam)
      renderer.readRenderTargetPixels(target,0,0,w,h,bytes)
      renderer.setRenderTarget(null)
      let sum=0,max=0,min=255
      for(let i=0;i<bytes.length;i+=4){
        const value=bytes[i]+bytes[i+1]+bytes[i+2]
        max=Math.max(max,value)
        min=Math.min(min,value)
        sum+=value
      }
      return {mean:sum/(w*h),max,min}
    }
    const rows=[]
    for(const place of ['past','future','alpine','ember','tide']){
      const site=new Site(place,0)
      shafts(site)
      const air=site.root.getObjectByName('Light through branches')
      if(!air)throw Error('No shadow-aware shafts in '+place)
      street.add(air)
      site.update(bus,16.3,false,false)
      const direction=site.light.direction
      sun.position.copy(sun.target.position).addScaledVector(direction,130)
      shade.position.copy(sun.target.position).addScaledVector(direction,91)
      shade.lookAt(sun.position)
      shade.visible=false
      const open=exposure()
      shade.visible=true
      const closed=exposure()
      shade.translateX(80)
      const part=exposure()
      site.update(bus,28.3,true,false)
      const small=exposure()
      rows.push({place,open:open.mean,closed:closed.mean,partial:part.mean,small:small.mean,peak:open.max})
      site.root.add(air)
      site.dispose()
    }
    shade.removeFromParent()
    cam.fov=58
    cam.updateProjectionMatrix()
    cam.lookAt(bus.x+21,y+42,bus.z+47)
    cam.updateMatrixWorld(true)
    for(const result of rows.slice(0,3)){
      const sky=new Site(result.place,0)
      horizon(sky)
      street.add(sky.root)
      function clouds(t,small=false,still=false){
        sky.update(bus,t,small,still)
        exposure()
        return bytes.slice()
      }
      function diff(a,b){
        let sum=0
        for(let i=0;i<a.length;i+=4)sum+=Math.abs(a[i]-b[i])
        return sum/(w*h)
      }
      const at=clouds(7),later=clouds(93)
      result.wind=diff(at,later)
      result.depth=diff(at,clouds(7,true))
      result.still=diff(clouds(7,false,true),clouds(93,false,true))
      sky.dispose()
    }
    shade.geometry.dispose()
    shade.material.dispose()
    sun.dispose()
    target.dispose()
    return rows
  })
  console.table(report)
  for(const {place,open,closed,partial,small,peak,depth,wind,still} of report){
    if(depth!==undefined){
      assert.ok(depth>3.5,place+' has the same flat cloud layer at full and reduced detail')
      assert.ok(wind>2.5,place+' has no moving weather')
      assert.equal(still,0,place+' drifted across the sky during reduced motion')
    }
    assert.ok(open>1&&peak<325,place+' has no scattered light or it washed out the lens')
    assert.ok(closed<open*.19,place+' lit up under a solid roof')
    assert.ok(partial>closed&&partial<open,place+' never sampled the moving shadow')
    assert.equal(small,0,'Reduced detail still draws the dense volume')
  }
})
