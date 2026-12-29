import assert from 'node:assert/strict'
import {inspect} from './elsewhere-browser.mjs'

await inspect(696,458,async page=>{
  const shelves=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {pin}=await import('/src/elsewhere/props.ts')
    const {panels,plaque}=await import('/src/elsewhere/lettering.ts')
    const {windowArt}=await import('/src/elsewhere/windows.ts')
    const w=432,h=216
    const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const world=new T.Scene()
    world.background=new T.Color(0x3a4262)
    world.add(new T.AmbientLight(0xeef8ff,Math.PI))
    const site=new Site('past',0)
    world.add(site.root)
    const books=pin(0,0,0,0,[8,4,1],plaque(1,.81,1))
    panels(site,'Shop windows',[books],512,256,2,4,(g,i)=>windowArt(g,i),122,true)
    site.update({x:0,z:8,yaw:0},3,false,false)
    // The facade remains pixel-aligned. Only the eye position changes.
    const photo=x=>{
      const c=new T.OrthographicCamera(-4-x,4-x,2,-2,.01,24)
      c.position.set(x,0,9)
      c.lookAt(x,0,0)
      renderer.setRenderTarget(target)
      renderer.render(world,c)
      const p=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(target,0,0,w,h,p)
      renderer.setRenderTarget(null)
      return p
    }
    const a=photo(3.4),b=photo(-3.4)
    let pane=0,sign=0,door=0,grain=0
    for(let y=4;y<h-5;y++)for(let x=22;x<w-22;x++){
      const i=(y*w+x)*4
      if(y>71&&y<121&&Math.abs(x-w*.5)>92&&Math.abs(a[i]-a[i+4])>16)grain++
      if(Math.abs(a[i]-b[i])<15)continue
      if(y>177)sign++
      if(x>184&&x<244)door++
      if(y>49&&y<142&&Math.abs(x-w*.5)>92)pane++
    }
    target.dispose()
    site.dispose()
    return {pane,sign,door,grain}
  })
  console.table(shelves)
  assert.ok(shelves.pane>4520&&shelves.grain>426,'The goods are painted flat on the front glass')
  assert.ok(shelves.sign<12&&shelves.door<12,'The doorway or sign slips when the driver passes')
  const linen=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {shops,addresses}=await import('/src/elsewhere/fronts.ts')
    const {boulevard}=await import('/src/elsewhere/boulevard.ts')
    const plots=boulevard(),market=addresses(plots)
    const q=market.find(p=>p.canopy&&Math.abs(p.angle)>.03&&Math.abs(p.z+2894)<1)
    const site=new Site('past',1)
    for(const _ of shops(site,plots)){}
    const scene=new T.Scene()
    scene.background=new T.Color(0x182536)
    scene.add(site.root,new T.AmbientLight(0xeafaff,Math.PI))
    const awning=site.root.getObjectByName('Canvas sunshades')
    const w=294,h=98
    const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const camera=new T.OrthographicCamera(-3.84,3.84,1.28,-1.28,.01,28)
    const y=q.y+q.height*.759
    camera.position.set(q.x-6.17,y-4.4,q.z)
    camera.lookAt(q.x,y-.2,q.z)
    const draw=(t,frozen=false)=>{
      site.update({x:q.x-7,z:q.z,yaw:0},t,false,frozen)
      for(const o of site.root.children)if(o!==awning&&o.name!=='View ranges')o.visible=false
      renderer.setRenderTarget(target)
      renderer.render(scene,camera)
      const p=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(target,0,0,w,h,p)
      renderer.setRenderTarget(null)
      return p
    }
    const a=draw(1),b=draw(2.31)
    const inks=new Set()
    for(let i=0;awning.instanceColor&&i<awning.count;i++){
      const c=new T.Color()
      awning.getColorAt(i,c)
      inks.add(c.getHex())
    }
    let moving=0,inside=0
    for(let i=0;i<a.length;i+=4){
      if(Math.abs(a[i]-b[i])>14)moving++
      if(a[i]!==a[0])inside++
    }
    const first=draw(12,true),second=draw(23,true)
    const result={moving,inside,inks:inks.size,still:first.every((v,i)=>second[i]===v),casts:!!awning.customDepthMaterial}
    target.dispose()
    site.dispose()
    return result
  })
  console.table(linen)
  assert.ok(linen.inks>=4&&linen.inside>3551,'A lost or completely uniform set of awnings')
  assert.ok(linen.moving>105&&linen.still&&linen.casts,'Cloth, storm and moving shadows are out of step')
  const market=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {addresses}=await import('/src/elsewhere/fronts.ts')
    const {boulevard}=await import('/src/elsewhere/boulevard.ts')
    const {counters,merchandise}=await import('/src/elsewhere/goods.ts')
    const rows=addresses(boulevard()),wares=merchandise(rows)
    const site=new Site('past',0)
    for(const _ of counters(site,rows)){}
    const scene=new T.Scene()
    scene.background=new T.Color(0x162635)
    scene.add(site.root,new T.AmbientLight(0xf5e8e6,Math.PI))
    const w=296,h=144
    const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const eye=new T.OrthographicCamera(-1.23,1.23,.598,-.598,.1,15)
    const results=[]
    for(const kind of ['produce','flowers','cycle','menu','books','luggage']){
      const {item}=wares.find(p=>p.kind===kind)
      const at=(x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(item.matrix)
      const focus=at(0,.6,8)
      eye.position.copy(focus)
      eye.lookAt(at(0,.6,0))
      site.update({x:focus.x,z:focus.z,yaw:0},.1,false,false)
      const draw=()=>{
        renderer.setRenderTarget(target)
        renderer.render(scene,eye)
        const p=new Uint8Array(w*h*4)
        renderer.readRenderTargetPixels(target,0,0,w,h,p)
        renderer.setRenderTarget(null)
        return p
      }
      const full=draw()
      const tags=site.root.getObjectByName('Lunch boards')
      tags.visible=false
      const bare=draw()
      tags.visible=true
      let coverage=0,wording=0
      for(let i=0;i<full.length;i+=4){
        if(Math.abs(full[i]-full[0])>11)coverage++
        if(Math.abs(full[i]-bare[i])>9)wording++
      }
      results.push({kind,coverage,wording})
    }
    site.dispose()
    target.dispose()
    return results
  })
  console.table(market)
  for(const {kind,coverage,wording} of market){
    assert.ok(coverage>1420,'No recognisable '+kind+' counter')
    if(kind==='menu'||kind==='produce')assert.ok(wording>461,'No visible prices at the '+kind+' stall')
  }
})

await inspect(640,360,async page=>{
  const windows=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {oldTown}=await import('/src/elsewhere/past.ts')
    const {boulevard}=await import('/src/elsewhere/boulevard.ts')
    const p=boulevard().find(q=>q.seed===16915)
    const site=new Site('past',2)
    for(const _ of oldTown(site,[],()=>{})){}
    const scene=new T.Scene()
    scene.background=new T.Color(0x14263c)
    scene.add(site.root,new T.AmbientLight(0xf5e9de,.56))
    const w=526,h=160
    const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const eye=new T.OrthographicCamera(-13.15,13.15,4,-4,.01,44)
    const keep=new Set(['View ranges','Lobby windows','Lodge entrance glass','Brass doors','Setback facades'])
    const draw=(t,x,frozen=false)=>{
      eye.position.set(p.front-13,p.y+4,p.z+x)
      eye.lookAt(p.front,p.y+4,p.z+x)
      eye.left=-13.15-x
      eye.right=13.15-x
      eye.updateProjectionMatrix()
      site.update({x:p.front-13,z:p.z,yaw:0},t,false,frozen)
      for(const q of site.root.children)if(!keep.has(q.name))q.visible=false
      renderer.setRenderTarget(target)
      renderer.render(scene,eye)
      const pixels=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(target,0,0,w,h,pixels)
      renderer.setRenderTarget(null)
      return pixels
    }
    const a=draw(1,0),b=draw(1,5)
    const later=Array.from({length:12},(_,i)=>draw(1+.72*(i+1),0))
    let front=0,above=0,trim=0,entrance=0,guests=0,furnishing=0
    for(let y=4;y<155;y++)for(let x=8;x<w-8;x++){
      const i=(y*w+x)*4,center=Math.abs(x-w/2)<27
      const change=Math.abs(a[i]-b[i])>18
      if(change&&y>108)above++
      if(!center&&y<65){
        if(change)front++
        if(Math.abs(a[i]-a[i+4])>22)furnishing++
        if(later.some(c=>Math.abs(a[i]-c[i])>26))guests++
      }
      if(Math.abs(x-w/2)<23&&y<56&&change)entrance++
      if(center&&Math.abs(x-w/2)>23&&y<56&&change)trim++
    }
    const freeze=draw(56,0,true),still=draw(78,0,true)
    const variety=(name,w,h)=>{
      const map=site.root.getObjectByName(name)?.material.map
      if(!map)return 0
      const {image}=map
      const g=image.getContext('2d')
      const logos=new Set()
      for(let y=0;y<image.height;y+=h)for(let x=0;x<image.width;x+=w){
        const ink=g.getImageData(x,y,w,h).data
        let fingerprint=''
        for(let v=0;v<11;v++)for(let u=0;u<11;u++){
          const j=Math.floor((name==='Park flags'?.5:.386)*h+4.2*(v-5))
          const k=Math.floor(.5*w+4.2*(u-5))
          fingerprint+=String.fromCharCode(ink[4*(j*w+k)]>>4)
        }
        logos.add(fingerprint)
      }
      return logos.size
    }
    const emblems=variety('Park flags',192,128)
    const exhibitions=variety('Visitors’ banners',192,448)
    const bills=site.root.getObjectByName('Side street bills')?.instanceMatrix.count
    const bronze=site.root.getObjectByName('Flag brackets').instanceColor===null
    const shadow=!!site.root.getObjectByName('Park flags').customDepthMaterial
    const result={front,above,trim,entrance,guests,furnishing,emblems,exhibitions,bills,bronze,shadow,rest:freeze.every((v,i)=>v===still[i])}
    site.dispose()
    target.dispose()
    return result
  })
  console.table(windows)
  assert.ok(windows.front>3870&&windows.above>317,'The ground floor or upper rooms lack parallax')
  assert.ok(windows.furnishing>2090&&windows.trim<28&&windows.entrance>140,'The lobby is empty or its joinery floats')
  assert.ok(windows.guests>90&&windows.rest,'No passing guests or reduced motion')
  assert.ok(windows.bronze&&windows.shadow,'Flags recolor their brackets or lose their shadows')
  assert.ok(windows.emblems===8&&windows.exhibitions===8&&windows.bills===23,'The museum streets repeat one emblem')
})
