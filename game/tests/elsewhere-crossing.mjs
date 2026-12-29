import assert from 'node:assert/strict'
import {inspect} from './elsewhere-browser.mjs'

await inspect(812,461,async page=>{
  const report=await page.evaluate(async()=>{
    const {city,renderer,THREE:T}=window.waypoint
    const {Landscape}=await import('/src/elsewhere/landscape.ts')
    const {elevation}=await import('/src/manhattan/line.ts')
    const check=(ok,what)=>{if(!ok)throw Error(what)}
    const results=[]
    const W=312,H=176
    const target=new T.WebGLRenderTarget(W,H,{colorSpace:T.SRGBColorSpace})
    const probe=new T.Mesh(new T.SphereGeometry(.419,12,7),new T.MeshBasicMaterial({color:0xff1203,fog:false,toneMapped:false}))
    city.start(2,0,371)
    const d=city.duty,D=d.district,b=d.bus
    const {scene}=D
    const m=new Landscape(D)
    const at=d.route.project(.9,-2726.7).s
    d.s=at
    b.place(at,d.route.at(at).hw-1.94)
    const y=elevation(b.z)
    const cam=new T.PerspectiveCamera(63,W/H,.066,1900)
    city.street.model.sync(b,.016,D.sky.night,d.gear)
    const seats=[
      [0,5.343,-14,0,1.627,1.73],
      [4.51,1.697,6.26,.18,1.57,2.42],
      [.706,1.843,4.203,.706,.21,14.203],
    ]
    function size(view){
      const [x,h,z,tx,th,tz]=seats[view]
      city.street.model.setDriverView(view===2)
      cam.position.set(b.x+x,y+h,b.z+z)
      cam.lookAt(b.x+tx,y+th,b.z+tz)
      cam.updateMatrixWorld(true)
    }
    function advance(place,t){
      D.update(b,1/60,35.1,false,false)
      m.update(place,t,b,35.1,false,false)
      const mist=scene.getObjectByName('Crosswind')
      if(place&&t>0&&t<1)check(mist?.visible,'Missing weather between two active streets')
      else check(!mist?.visible,'A cloud was left around the ordinary service')
      return mist
    }
    function render(){
      const image=new Uint8Array(W*H*4)
      renderer.setRenderTarget(target)
      renderer.render(scene,cam)
      renderer.readRenderTargetPixels(target,0,0,W,H,image)
      renderer.setRenderTarget(null)
      return image
    }
    function compare(a,b,left=0,right=W,bottom=0,top=H){
      let total=0
      for(let y=bottom;y<top;y++)for(let x=left;x<right;x++){
        const k=4*(x+y*W)
        for(let channel=0;channel<3;channel++)total+=Math.abs(a[k+channel]-b[k+channel])
      }
      return total/((right-left)*(top-bottom)*3)
    }
    function capture(place,t){
      const mist=advance(place,t)
      m.render(renderer,cam,false)
      const active=render()
      mist.visible=false
      const bare=render()
      mist.visible=true
      return {active,bare}
    }
    for(const [place,view] of [['future',0],['tide',1],['ember',2],['alpine',2],['past',0]]){
      size(view)
      advance(place,0)
      const old=capture(place,.499)
      const other=capture(place,.501)
      const before=compare(old.bare,other.bare)
      const after=compare(old.active,other.active)
      // The cloud should cover the changing surroundings. This patch is
      // on the actual coach, which should remain legible in the vapour.
      const bus=view===0?compare(other.bare,other.active,149,163,74,97):0
      results.push({place,view,before,after,bus})
      if(place==='alpine'){
        probe.position.set(b.x+.706,y+3.873,b.z+14.203)
        scene.add(probe)
        const sample=render()
        const dot=probe.position.clone().project(cam)
        const p=4*(Math.floor(W*(dot.x+1)*.5)+W*Math.floor(H*(dot.y+1)*.5))
        const red=sample[p]-sample[p+1]
        const cloud=scene.getObjectByName('Crosswind')
        cloud.visible=false
        const control=render()
        cloud.visible=true
        const bare=control[p]-control[p+1]
        results.at(-1).lamp=red
        results.at(-1).bare=bare
        probe.removeFromParent()
      }
      advance(place,1)
      advance(null,0)
    }
    m.dispose()
    check(!scene.getObjectByName('Crosswind'),'A cloud escaped the duty')
    probe.geometry.dispose()
    probe.material.dispose()
    target.dispose()
    return results
  })
  console.table(report)
  for(const {place,before,after,bus,lamp,bare} of report){
    if(lamp!==undefined){
      assert.ok(bare>120,'Control lamp was occluded in clear air')
      assert.ok(lamp>72,'A stop lamp at ten metres was lost inside the weather')
    }
    assert.ok(after<before*.54,place+' changed abruptly through the cloud')
    assert.ok(bus<12,place+' obscured the coach from the chase view')
  }
})
