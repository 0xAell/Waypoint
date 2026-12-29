import assert from 'node:assert/strict'
import {inspect} from './elsewhere-browser.mjs'

await inspect(620,333,async page=>{
  const crosstown=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {viaduct,trestles,railTraffic}=await import('/src/elsewhere/viaduct.ts')
    const scene=new T.Scene()
    scene.background=new T.Color(0x1b2436)
    const site=new Site('past',2)
    viaduct(site)
    scene.add(site.root,new T.AmbientLight(0x927556,1.6))
    const line=trestles[0],t=16.4
    const traffic=railTraffic(line,t)
    const convoy=traffic.filter(car=>car.dir===1&&Math.abs(car.x)<65)
    const w=402,h=152
    const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const eye=new T.OrthographicCamera(-6.49,6.49,2.452,-2.452,.1,17)
    const bus={x:2,z:line.z,yaw:0}
    const photograph=(car,facing=0,time=t,frozen=false,shift=0)=>{
      const y=car.y+2.1
      eye.position.set(car.x+10*facing+shift,y,car.z+(facing?0:10))
      eye.lookAt(car.x+shift,y,car.z)
      eye.left=-6.49-shift
      eye.right=6.49-shift
      eye.zoom=facing?2.02:1
      eye.updateProjectionMatrix()
      site.update(bus,time,false,frozen)
      for(const q of site.root.children){
        if(!['View ranges','Crosstown train','Clerestory lights','Crosstown axles'].includes(q.name))q.visible=false
      }
      renderer.setRenderTarget(target)
      renderer.render(scene,eye)
      const p=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(target,0,0,w,h,p)
      renderer.setRenderTarget(null)
      return p
    }
    const front=convoy.find(car=>car.index===0)
    const tail=convoy.find(car=>car.index===3)
    const a=photograph(front),b=photograph(tail)
    const f=photograph(front,1),r=photograph(tail,-1)
    const side=photograph(front,0,t,false,4.2)
    let passengers=0,parallax=0,frame=0,detail=0,white=0,red=0,reverse=0
    for(let y=3;y<h-4;y++)for(let x=6;x<w-6;x++){
      const i=4*(y*w+x)
      if(x>62&&x<w-63&&y>70&&y<95){
        if(Math.abs(a[i]-b[i])>18)passengers++
        if(Math.abs(a[i]-side[i])>13)parallax++
        if(Math.abs(a[i]-a[i+4])>23)detail++
      }
      if(y>44&&y<57&&x>62&&x<w-63&&Math.abs(a[i]-side[i])>13)frame++
      if(y>39)continue
      if(f[i]>220&&f[i+1]>180&&f[i+2]>92)white++
      if(r[i]>220&&r[i+1]<104&&r[i+2]<98)red++
      if(r[i]>220&&r[i+1]>180&&r[i+2]>92)reverse++
    }
    const spin=site.root.getObjectByName('Crosstown axles')
    const axle=new T.Matrix4(),shifted=axle.clone()
    if(spin){
      spin.getMatrixAt(0,axle)
      site.update(bus,t+.023,false,false)
      spin.getMatrixAt(0,shifted)
    }
    const early=photograph(front,0,3,true),late=photograph(front,0,35,true)
    const result={passengers,parallax,frame,detail,white,red,reverse,turning:!axle.equals(shifted),
      frozen:early.every((v,i)=>v===late[i])}
    target.dispose()
    site.dispose()
    return result
  })
  console.table(crosstown)
  assert.ok(crosstown.passengers>1300&&crosstown.detail>606,'Identical passengers on every train')
  assert.ok(crosstown.parallax>645&&crosstown.frame<24,'Train passengers look painted on the glass')
  assert.ok(crosstown.white>205&&crosstown.red>205&&crosstown.reverse<20,'A train has its lamps on the wrong end')
  assert.ok(crosstown.turning&&crosstown.frozen,'An axle does not turn or continues in reduced motion')
  const decks=await page.evaluate(async()=>{
    const {renderer,THREE:T}=window.waypoint
    const {Site}=await import('/src/elsewhere/site.ts')
    const {skyway}=await import('/src/elsewhere/skyway.ts')
    const {stations}=await import('/src/elsewhere/interchange.ts')
    const site=new Site('future',0)
    const work=skyway(site)
    const slices=work?Array.from(work).length:0
    const field=new T.Scene()
    field.add(site.root,new T.AmbientLight(0xf6f1eb,Math.PI))
    field.background=new T.Color(0x2b1c37)
    const names=['Boarding decks','Concourse spans','Station names','Lift cabins','Lift gates',
      'Boarding gates','Sliding train doors','Tram head and tail lamps','Bridging plates']
    if(names.some(name=>!site.root.getObjectByName(name)))return {missing:names.filter(n=>!site.root.getObjectByName(n))}
    const eye=new T.OrthographicCamera(-12,12,5,-5,.01,94)
    const w=504,h=210
    const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace})
    const position=(name,index)=>{
      const m=new T.Matrix4()
      site.root.getObjectByName(name).getMatrixAt(index,m)
      return new T.Vector3().setFromMatrixPosition(m)
    }
    const stop=stations[0]
    const {x,z,walk,ground,shaft}=stop
    const bus={x:.9,z,yaw:0}
    const draw=(time,hidden=[],hold=false)=>{
      site.update(bus,time,false,hold)
      const off=hidden.map(n=>site.root.getObjectByName(n))
      for(const o of off)o.visible=false
      renderer.setRenderTarget(target)
      renderer.render(field,eye)
      const p=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(target,0,0,w,h,p)
      renderer.setRenderTarget(null)
      for(const o of off)o.visible=true
      return p
    }
    function delta(a,b){
      let n=0
      for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])>22)n++
      return n
    }
    eye.position.set(x+8,walk+.88,z-51)
    eye.lookAt(x+8,walk+.88,z)
    const full=draw(1.4)
    const structure=delta(full,draw(1.4,['Boarding decks','Concourse spans']))
    const letters=delta(full,draw(1.4,['Station names']))
    eye.zoom=1.26
    eye.updateProjectionMatrix()
    eye.position.set(shaft-11,ground+3,z)
    eye.lookAt(shaft,ground+3,z)
    const open=draw(1.4)
    const cab=delta(open,draw(1.4,['Lift cabins']))
    const gates=delta(open,draw(1.4,['Lift gates']))
    const start=position('Lift cabins',0),second=position('Lift cabins',1)
    draw(11)
    const other=position('Lift cabins',0)
    const fixed=draw(17,[],true),fixedAgain=draw(28,[],true)
    const result={structure,letters,cab,gates,slices,top:start.y,deck:walk,bottom:second.y,ground,
      gap:start.y-other.y,still:delta(fixed,fixedAgain),registered:0}
    eye.zoom=1.891
    eye.updateProjectionMatrix()
    eye.position.set(x+4.291,walk+1.241,z)
    eye.lookAt(x,walk+1.241,z)
    const plate=(dz)=>{
      const deck=site.root.getObjectByName('Bridging plates')
      for(let i=0;i<deck.count;i++){
        const p=position(deck.name,i)
        if(Math.abs(p.z-z-dz)<.01&&Math.abs(p.x-x)<3)return p
      }
    }
    const shut=draw(.11)
    const closedPlate=plate(-3.632)
    result.screen=delta(shut,draw(.11,['Boarding gates']))
    result.train=delta(draw(.11,['Boarding gates']),draw(.11,['Boarding gates','Sliding train doors']))
    result.boarding=delta(shut,draw(1.681))
    const extended=plate(-3.632)
    result.bridge=extended.x-x
    result.stroke=closedPlate.x-extended.x
    result.sillHeight=extended.y-walk
    const {railSchedule}=await import('/src/elsewhere/guideway.ts')
    const sideWindow=(t,shift=0)=>{
      eye.position.set(x-8,walk+1.36,z+shift)
      eye.lookAt(x,walk+1.36,z+shift)
      eye.zoom=2
      eye.left=-12-shift
      eye.right=12-shift
      eye.updateProjectionMatrix()
      return draw(t)
    }
    const riders=sideWindow(1.681)
    const next=sideWindow(1.681+railSchedule.headway)
    const shifted=sideWindow(1.681,4.82)
    let changing=0,recess=0,sill=0,features=0
    for(let y=55;y<=120;y++)for(let x=142;x<364;x++){
      const k=(y*w+x)*4
      if(y>=80&&y<=118){
        if(Math.abs(riders[k]-next[k])>13)changing++
        if(Math.abs(riders[k]-shifted[k])>14)recess++
        if(Math.abs(riders[k]-riders[k+4])>16)features++
      }else if(y<63&&Math.abs(riders[k]-shifted[k])>22)sill++
    }
    Object.assign(result,{changing,recess,sill,features})
    const lamps=site.root.getObjectByName('Tram head and tail lamps')
    let white=0,red=0
    const bulb=new T.Color()
    for(let j=0;j<lamps.count;j++){
      const p=position(lamps.name,j)
      if(Math.abs(p.z-z)>11||Math.abs(p.x-x)>1)continue
      lamps.getColorAt(j,bulb)
      if(p.z>z&&bulb.g>1.21&&bulb.b>1.21)white++
      if(p.z<z&&bulb.r>1.23&&bulb.g<.12)red++
    }
    result.white=white
    result.red=red
    const people=site.root.children.filter(q=>q.name.startsWith('Transferring ')).map(q=>q.name)
    eye.zoom=2.46
    eye.left=-12
    eye.right=12
    eye.updateProjectionMatrix()
    eye.position.set(shaft-11,ground+1.14,z-1.99)
    eye.lookAt(shaft,ground+1.14,z-1.99)
    result.inside=delta(draw(16.781),draw(16.781,people))
    eye.position.set(x+8,walk+1.087,z-7)
    eye.lookAt(x+8,walk+1.087,z)
    result.across=delta(draw(6.731),draw(6.731,people))
    eye.position.set(x+4.629,walk+1.091,z)
    eye.lookAt(x,walk+1.091,z)
    result.transfer=delta(draw(2.62),draw(2.62,people))
    for(const q of stations){
      bus.x=q.x
      bus.z=q.z
      const members=(name,sign,dz)=>{
        const bank=site.root.getObjectByName(name),to=[]
        for(let j=0;j<bank.count;j++){
          const pos=position(name,j)
          if(Math.abs(pos.x-q.x-1.66*sign)>.134||Math.abs(pos.y-q.walk)>.018)continue
          const gap=pos.z-q.z-dz
          if(Math.abs(gap)<1.117)to.push(gap)
        }
        return to.sort((a,b)=>a-b)
      }
      for(const at of [.06,1.907,5.393]){
        site.update(bus,q.visit.arrival+at,false,false)
        for(const dz of q.entry){
          const platform=members('Boarding gates',1,dz)
          const east=members('Sliding train doors',1,dz)
          const west=members('Sliding train doors',-1,dz)
          if(platform.length!==4||east.length!==4||west.length!==4)continue
          const boarding=at>1&&at<5
          if(!platform.every((e,i)=>Math.abs(e-east[i])<.015))continue
          if(Math.abs(east[2]-(boarding?.932:.189))>.009||Math.abs(west[2]-.189)>.009)continue
          result.registered++
        }
      }
    }
    target.dispose()
    site.dispose()
    return result
  })
  console.table(decks)
  assert.ok(!decks.missing,'Missing aerial station pieces')
  assert.equal(decks.registered,14*3*6,'A door opens on the wrong side or fails to meet a boarding gate')
  assert.equal(decks.white,1,'The leading skyway coach lacks headlamps')
  assert.equal(decks.red,1,'The trailing coach lacks red lamps')
  assert.ok(decks.inside>350&&decks.across>280&&decks.transfer>460,'Riders vanish between street, span and tram')
  assert.ok(Math.abs(decks.bridge-1.68)<.024&&Math.abs(decks.sillHeight)<.021&&decks.stroke>.258,
    'A threshold leaves an open gap over the street')
  assert.ok(decks.screen>280&&decks.train>1720&&decks.boarding>1280,'No visible opening into the tram')
  assert.ok(decks.changing>1442&&decks.features>421,'The next train has the same crowd or lacks interior detail')
  assert.ok(decks.recess>732&&decks.sill<27,'The Skyway windows lack depth or the sill moves with the crowd')
  assert.ok(decks.slices>=4,'The whole Skyway, platforms and vehicles load on one approach step')
  assert.ok(decks.structure>6100&&decks.letters>910,'No visible station structure or name')
  assert.ok(decks.cab>700&&decks.gates>90&&decks.gap>6,'The street lacks a working glass lift')
  assert.ok(Math.abs(decks.top-decks.deck)<.01&&Math.abs(decks.bottom-decks.ground)<.01&&decks.still===0,
    'A lift misses a deck or ignores reduced motion')
})
