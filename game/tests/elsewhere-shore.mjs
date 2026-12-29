import assert from 'node:assert/strict'
import {inspect} from './elsewhere-browser.mjs'

await inspect(672,468,async page=>{
  const lake=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {positionAt,steamers}=await import('/src/elsewhere/ferry.ts')
    const {water}=await import('/src/elsewhere/water.ts')
    const site=new Site('alpine',0)
    const world=new T.Scene()
    world.background=new T.Color(0x163047)
    world.fog=new T.FogExp2(0xccddea,.0019)
    world.add(site.root,new T.AmbientLight(0xeaefff,1.42))
    water(site)
    const w=180,h=360
    const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const pixels=new Uint8Array(w*h*4)
    const eye=new T.OrthographicCamera(-20,20,40,-40,.01,230)
    const draw=()=>{
      renderer.setRenderTarget(target)
      renderer.render(world,eye)
      renderer.readRenderTargetPixels(target,0,0,w,h,pixels)
      renderer.setRenderTarget(null)
    }
    const patch=(cy,dx=0)=>{
      let n=0,total=0
      for(let i=-11;i<=11;i++)for(let j=-27;j<=27;j++){
        const x=w/2+i+Math.round(dx*w/40),y=h/2+j+Math.round(cy*h/80)
        total+=pixels[4*(w*y+x)]
        n++
      }
      return total/n
    }
    const rows=[]
    for(const offset of steamers){
      const t=27,{x,z,dx,dz}=positionAt(t,offset)
      const bus={x:-4,z,yaw:0}
      site.update(bus,t,false,false)
      eye.up.set(dx,0,dz)
      eye.position.set(x,95,z)
      eye.lookAt(x,0,z)
      draw()
      const hull=patch(0),wake=patch(-23),front=patch(23)
      const outside=.5*(patch(-23,-14)+patch(-23,14))
      const steam=site.root.getObjectByName('Funnel steam')
      let mist=0
      if(steam){
        const upper=pixels.slice()
        steam.visible=false
        draw()
        for(let i=0;i<pixels.length;i+=4)if(Math.abs(upper[i]-pixels[i])>6)mist++
      }
      site.update(bus,t+12,false,false)
      draw()
      const left=patch(-23)
      site.update(bus,t,true,true)
      draw()
      const a=pixels.slice()
      site.update(bus,t+18,true,true)
      draw()
      const still=a.every((v,i)=>v===pixels[i])
      rows.push({hull,wake,front,outside,left,still,mist})
    }
    site.dispose()
    target.dispose()
    return rows
  })
  console.table(lake)
  for(const {hull,wake,front,outside,left,still,mist} of lake){
    assert.ok(hull>front+18,'A lake launch lost its deck')
    assert.ok(wake>front+11&&wake>outside+8,'The ferry leaves no froth inside its wake')
    assert.ok(wake>left+6,'The wake stays behind when the boat moves')
    assert.ok(still,'A reduced-motion lake keeps moving')
    assert.ok(mist>42,'No rising steam over a passing ferry')
  }
  const lights=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {skerries,lakeLevel}=await import('/src/elsewhere/skerries.ts')
    const {navigationLights}=await import('/src/elsewhere/beacons.ts')
    const site=new Site('alpine',2)
    const world=new T.Scene()
    world.background=new T.Color(0x112037)
    world.fog=new T.FogExp2(0x33465e,.0019)
    world.add(site.root,new T.AmbientLight(0xabcdea,1.42))
    for(const _ of navigationLights(site)){}
    const w=224,h=180
    const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const pixels=new Uint8Array(w*h*4)
    const eye=new T.OrthographicCamera(-15,15,12,-12,.01,245)
    const rows=[]
    for(const {x,z,height} of skerries){
      const up=lakeLevel+height+6.65
      eye.position.set(x+106,up,z)
      eye.lookAt(x,up,z)
      const draw=(seconds,reduced=false)=>{
        site.update({x:-4,z,yaw:0},seconds,false,reduced)
        renderer.setRenderTarget(target)
        renderer.render(world,eye)
        renderer.readRenderTargetPixels(target,0,0,w,h,pixels)
        renderer.setRenderTarget(null)
        return pixels.slice()
      }
      const first=draw(0)
      let drift=0,high=0,lit=0
      for(let t=1;t<11;t++){
        const image=draw(t)
        let change=0
        for(let i=0;i<pixels.length;i+=4){
          if(Math.abs(image[i]-first[i])>6)change++
          if(image[i]>180)lit++
          if(image[i]>160&&i>w*h*2)high++
        }
        drift=Math.max(drift,change)
      }
      const a=draw(1,true),b=draw(8,true)
      rows.push({drift,lit,high,still:a.every((v,i)=>v===b[i])})
    }
    target.dispose()
    site.dispose()
    return rows
  })
  console.table(lights)
  for(const {drift,lit,high,still} of lights){
    assert.ok(lit>72&&high>10,'No elevated signal marks the island')
    assert.ok(drift>=7,'A frozen light has no rotating optic')
    assert.ok(still,'Beacon movement persists in reduced motion')
  }
  const houses=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {village}=await import('/src/elsewhere/village.ts')
    const {elevation}=await import('/src/manhattan/line.ts')
    const z=-866,base=elevation(z)+.17
    const world=new T.Scene()
    world.background=new T.Color(0x173854)
    world.fog=new T.FogExp2(0x445e89,.0023)
    world.add(new T.AmbientLight(0xfffaff,Math.PI))
    const w=336,h=192
    const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const eye=new T.OrthographicCamera(-7,7,4,-4,.01,147)
    const photos=[]
    for(const mode of [0,2]){
      const site=new Site('alpine',mode)
      world.add(site.root)
      const lots=[0x325544,0xb64231].map((finish,i)=>({x:i*25,z,angle:0,scale:1,style:1,finish,color:new T.Color(1,1,1)}))
      village(site,lots)
      const draw=(x,t=0,quiet=false)=>{
        site.update({x,z,yaw:0},t,false,quiet)
        renderer.setRenderTarget(target)
        renderer.render(world,eye)
        const pixels=new Uint8Array(w*h*4)
        renderer.readRenderTargetPixels(target,0,0,w,h,pixels)
        renderer.setRenderTarget(null)
        return pixels
      }
      const paint=[]
      const ink=(image,u,v,k)=>image[4*(Math.round(v*24+h*.5)*w+Math.round(u*24+w*.5))+k]
      for(const {x} of lots){
        eye.position.set(x,base+5.1,z+19)
        eye.lookAt(x,base+5.1,z)
        const pixels=draw(x)
        let r=0,g=0,n=0
        for(let u=1.43;u<2.18;u+=.05)for(let v=1.96;v<2.44;v+=.05){
          r+=ink(pixels,u,v,0)
          g+=ink(pixels,u,v,1)
          n++
        }
        paint.push((r-g)/n)
      }
      eye.position.set(19,base+3.61,z)
      eye.lookAt(0,base+3.61,z)
      const sides=draw(0)
      const shades=new Set()
      let windows=0
      for(const u0 of [-3.03,-1.01,1.01,3.03])for(const v0 of [-1.44,1.45]){
        let dim=255,bright=0
        for(let i=-9;i<10;i++)for(let j=-12;j<13;j++){
          const value=ink(sides,u0+i/24,v0+j/24,0)
          shades.add(value>>2)
          dim=Math.min(dim,value)
          bright=Math.max(bright,value)
        }
        if(bright-dim>18)windows++
      }
      eye.position.set(-1.87,base+14,z+24)
      eye.lookAt(-1.87,base+14,z)
      const before=draw(0,5),after=draw(0,7)
      let smoke=0
      for(let i=0;i<before.length;i+=4)if(Math.abs(before[i]-after[i])>6)smoke++
      const a=draw(0,1,true),b=draw(0,4,true)
      photos.push({mode,paint:paint[1]-paint[0],windows,shades:shades.size,smoke,still:a.every((v,i)=>v===b[i])})
      site.dispose()
    }
    target.dispose()
    return photos
  })
  console.table(houses)
  for(const {mode,paint,windows,shades,smoke,still} of houses){
    assert.ok(paint>27,'Each chalet received the same cladding')
    assert.ok(windows>=6&&shades>=10,'The side windows remain blank')
    if(mode===0)assert.ok(smoke>24,'Cold chimneys below the pass')
    assert.ok(still,'A reduced-motion chimney keeps changing')
  }
  const needles=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {pines}=await import('/src/elsewhere/pines.ts')
    const {pin}=await import('/src/elsewhere/props.ts')
    const site=new Site('alpine',0)
    const world=new T.Scene()
    world.background=new T.Color(0x082229)
    world.fog=new T.FogExp2(0x435b8d,.0027)
    world.add(site.root,new T.AmbientLight(0xffffff,1.86))
    const empty=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([],3))
    empty.setIndex([])
    const spots=[pin(0,0,-81),pin(-41,0,-184),pin(26,0,-313)]
    const stages=Array.from(pines(site,spots,empty)).length
    const w=180,h=268
    const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const eye=new T.OrthographicCamera(-3,3,h*3/w,-h*3/w,.01,224)
    const draw=(t,z=-81,far=false,quiet=false)=>{
      const d=far?95:15
      const x=spots.find(p=>p.matrix.elements[14]===z).matrix.elements[12]
      eye.position.set(x,4.39,z+d)
      eye.lookAt(x,4.39,z)
      site.update({x,z:z+d,yaw:0},t,false,quiet)
      renderer.setRenderTarget(target)
      renderer.render(world,eye)
      const pixels=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(target,0,0,w,h,pixels)
      renderer.setRenderTarget(null)
      return pixels
    }
    function delta(a,b){
      let n=0
      for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])>7)n++
      return n
    }
    // A sinusoid may return to the same bend between two pictures.
    const base=draw(4),far=draw(4,-81,true)
    let low=0,tips=0
    for(let k=0;k<far.length;k+=4){
      if(far[k]===far[0])continue
      const y=k/(w*h*4)
      if(y>.17&&y<.38)low++
      if(y>.74)tips++
    }
    const times=[5.71,6.57,7.86,10.41]
    const sway=Math.max(...times.map(t=>delta(base,draw(t))))
    const distant=Math.max(...times.map(t=>delta(far,draw(t,-81,true))))
    const trees=spots.map(p=>draw(11,p.matrix.elements[14],true,true))
    const variation=Math.max(delta(trees[0],trees[1]),delta(trees[1],trees[2]))
    const still=delta(draw(4,-81,false,true),draw(9,-81,false,true))
    empty.dispose()
    target.dispose()
    site.dispose()
    return {sway,distant,variation,still,low,tips,stages}
  })
  console.log(needles)
  assert.ok(needles.sway>180&&needles.distant>90,'The wind leaves spruce boughs rigid')
  assert.ok(needles.variation>360,'Trees share a single outline')
  assert.ok(needles.stages>=4&&needles.low>1.39*needles.tips,'Distant spruces are upside down or draw all three crowns at once')
  assert.equal(needles.still,0,'The forest moves under reduced motion')
  const towers=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {ropeway,cableways}=await import('/src/elsewhere/ropeway.ts')
    const site=new Site('alpine',0)
    const world=new T.Scene()
    world.background=new T.Color(0x000000)
    world.fog=new T.FogExp2(site.light.fog,site.light.density)
    world.add(site.root,new T.AmbientLight(0xffffff,2.13))
    const work=ropeway(site)
    const assembled=[]
    if(work)for(const _ of work)assembled.push(site.root.children.length)
    const w=214
    const target=new T.WebGLRenderTarget(w,w,{colorSpace:T.SRGBColorSpace})
    const eye=new T.PerspectiveCamera(3.16,1,.031,2400)
    const pixels=new Uint8Array(w*w*4)
    const rows=[]
    for(const line of cableways){
      site.update({x:-3,z:line.z,yaw:0},81,false,false)
      const top=line.y+line.levels[0],az=line.angle
      const x=78+Math.cos(az)*(line.start-78),z=line.z-Math.sin(az)*(line.start-78)
      eye.position.set(-4,line.y+4.8,line.z+115)
      eye.lookAt(x,top-5,z)
      renderer.setRenderTarget(target)
      renderer.render(world,eye)
      renderer.readRenderTargetPixels(target,0,0,w,w,pixels)
      renderer.setRenderTarget(null)
      const body=[]
      for(let y=58;y<154;y++)for(let x=67;x<147;x++){
        const k=4*(y*w+x)
        if(pixels[k]>0)body.push(pixels[k])
      }
      body.sort((a,b)=>a-b)
      const low=body[Math.floor(body.length*.08)],high=body[Math.floor(body.length*.94)]
      rows.push({pixels:body.length,low,high,contrast:high-low,slices:new Set(assembled).size})
    }
    target.dispose()
    site.dispose()
    return rows
  })
  console.table(towers)
  assert.ok(towers[0].slices>=2,'The far and near tram stations are all built together')
  for(const {pixels,contrast} of towers){
    assert.ok(pixels>240,'The top of an aerial tramway vanished')
    assert.ok(contrast>19,'Dense street fog turned a mountain terminal into a white patch')
  }
})
