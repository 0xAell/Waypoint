import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {createServer} from 'vite'
import * as T from 'three'

const vite=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'})
try {
  const load=path=>vite.ssrLoadModule('/src/'+path+'.ts')
  {
    const {Site}=await load('elsewhere/site')
    const site=new Site('tide',0)
    const fakeHandle=()=>({ready:false,times:0})
    const shader=()=>({
      program:fakeHandle(),
      getUniforms(){this.program.times++;return {}},
      getAttributes(){return {}},
    })
    const old=shader(),fresh=Array.from({length:11},shader)
    old.program.ready=true
    let submissions=0
    const gl={
      flush(){submissions++},
      getExtension:name=>name==='KHR_parallel_shader_compile'?{COMPLETION_STATUS_KHR:23}:null,
      getProgramParameter(what,flag){
        assert.equal(flag,23,'A blocking shader status check ran during the crossing')
        return what.ready
      },
    }
    const renderer={
      info:{programs:[old]},maps:0,shadowMap:{enabled:false},
      getContext:()=>gl,
      getRenderTarget:()=>null,
      setRenderTarget(){},
      initTexture(){this.maps++},
      compile(){this.info.programs.push(...fresh)},
    }
    const camera=new T.PerspectiveCamera(),scene=new T.Scene()
    const approach=()=>site.preload(renderer,camera,scene,false)
    const warmed=()=>fresh.reduce((n,p)=>n+p.program.times,0)
    for(let i=0;i<6;i++)approach()
    assert.equal(submissions,1,'Submit new programs once, even before the first draw')
    assert.equal(warmed(),0,'Shader locations were requested while the linker was busy')
    const obsolete=fresh[4]
    renderer.info.programs.splice(renderer.info.programs.indexOf(obsolete),1)
    for(const p of fresh)p.program.ready=true
    for(let i=0;i<24;i++){
      const was=warmed()
      approach()
      assert.ok(warmed()-was<=2,'Program locations were all looked up in one approach frame')
    }
    assert.equal(obsolete.program.times+old.program.times,0,'A visit touched stale or unrelated programs')
    assert.equal(warmed(),fresh.length-1,'Program setup was left to the first visible frame')
    assert.ok(fresh.every(q=>q.program.times<=1),'Shader locations were queried twice')
    assert.equal(renderer.maps,1)
    for(const p of fresh)p.program.times=0
    renderer.info={programs:[]}
    gl.getExtension=()=>null
    for(let i=0;i<23;i++)approach()
    assert.equal(submissions,2,'Restored programs must be submitted again')
    assert.equal(renderer.maps,2,'Context restoration stranded the noise field in a stale context')
    assert.equal(warmed(),fresh.length,'A context without parallel compilation missed the warm-up')
    site.dispose()
  }
  const {services,alignment,dock,elevation}=await load('manhattan/line')
  const {BusPhysics}=await load('bus/physics')
  const {Colliders}=await load('world/colliders')
  const ray=new T.Raycaster()
  ray.ray.direction.set(0,-1,0)
  assert.ok(existsSync('src/elsewhere/landscape.ts'),'Taking the coach across time still leaves it on the ordinary avenue')
  const {destinations}=await load('elsewhere/landscape')
  const {carriageway,pavement}=await load('elsewhere/surface')
  const places=['past','future','alpine','ember','tide']

  {
    const {Site}=await load('elsewhere/site')
    const {fixtures}=await load('elsewhere/fixtures')
    const {lightOnStreet}=await load('elsewhere/light')
    const {FIFTH,MADISON,half}=await load('manhattan/line')
    const plugs=new Set(),tins=new Set()
    for(const place of places){
      const site=new Site(place,2)
      const col=new Colliders()
      const z=-2572.33
      const breakable=kind=>({kind,mass:36,work:4600})
      const pole=col.post(FIFTH-half(FIFTH)-.73,z+11,.15)
      pole.breakable=breakable('lamp')
      const seats=[]
      for(const center of [FIFTH,MADISON])for(const side of [-1,1]){
        const x=center+side*half(center)
        const plug=col.post(x+.835*side,z+4.62,.19)
        const bin=col.post(x+.73*side,z-5.37,.34)
        seats.push({center,side,plug,bin})
      }
      const old=col.post(FIFTH-half(FIFTH)-.84,z+17,.19)
      old.breakable=breakable('hydrant')
      old.disabled=true
      const bank=fixtures(site,col.all)
      lightOnStreet(site,bank.lamps,bank.footings)
      const named=name=>site.root.getObjectByName(name)
      const valve=named('Insulated valves'),bin=named('Litter tins')
      for(const s of seats){
        site.update({x:s.center,z,yaw:0},0,false,false)
        site.root.updateMatrixWorld(true)
        assert.equal(valve.count,2,'Live .19 m hydrants became bins on '+place)
        assert.equal(bin.count,2,'A .34 m litter basket is missing on '+place)
        for(const [box,mesh] of [[s.plug,valve],[s.bin,bin]]){
          assert.ok(mesh.layers.isEnabled(27)&&mesh.castShadow,place+' lost the reflected street hardware')
          const x=box.x
          ray.ray.origin.set(x-s.side,elevation(box.z)+.48,box.z)
          ray.ray.direction.set(s.side,0,0)
          const [hit]=ray.intersectObject(mesh,false)
          assert.ok(hit&&Math.abs((1-hit.distance)-box.hx)<.102,place+' hardware and collision radius disagree')
          mesh.geometry.computeBoundingBox()
          const b=mesh.geometry.boundingBox
          for(const d of ['x','z'])assert.ok(Math.max(-b.min[d],b.max[d])<box.hx+.046,'A fixture reaches into the roadway')
          assert.ok(Math.abs(b.min.y)<.022,place+' street hardware floats')
        }
      }
      plugs.add(valve.geometry.attributes.position.count)
      tins.add(bin.geometry.attributes.position.count)
      const base={x:FIFTH,z,yaw:0}
      site.update(base,1,false,false)
      assert.equal(named('Lamp bases').count,5,'A street fitting has no ground contact')
      assert.equal(named('Pools of light').count,2)
      pole.disabled=true
      old.disabled=false
      site.update(base,2,false,false)
      assert.equal(named('Lamp bases').count,5,'Removed lights or restored fire plugs have the wrong contact')
      assert.equal(valve.count,3,'Valve restoration was missed')
      for(const part of ['Pools of light','Lantern glass','Lamp standards']){
        assert.equal(named(part).count,0,'A broken lamp remained in '+part)
      }
      site.dispose()
    }
    assert.equal(plugs.size,places.length,'Repeated hydrant design')
    assert.equal(tins.size,places.length,'Repeated bin design')
    ray.ray.direction.set(0,-1,0)
  }
  const routes=services.map(alignment)
  let stations=0,tyres=0
  for (const place of places) {
    assert.ok(destinations[place]?.length>0,place+' has no destination')
    const geo=carriageway(place)
    const road=new T.Mesh(geo,new T.MeshBasicMaterial())
    const apron=new T.Mesh(pavement(place),new T.MeshBasicMaterial())
    const sample=(x,z)=>{
      ray.ray.origin.set(x,60,z)
      const hit=ray.intersectObject(road,false)[0]
      assert.ok(hit,place+' has a hole at '+[x,z])
      assert.ok(Math.abs(hit.point.y-elevation(z)-.02)<.001,place+' lifted or buried wheel at '+[x,z])
      return hit.point.y
    }
    for (const route of routes) {
      const d={bus:new BusPhysics(route,{ground:(_x,z)=>elevation(z)+.16},new Colliders())}
      const busAtDeparture=d.bus
      for(const s of route.stops) {
        d.bus.place(s,dock(route,s))
        sample(d.bus.x,d.bus.z)
        for(const extra of [.21,.85,2.53,4.35]){
          const {x,z}=route.offset(s,route.at(s).hw+extra)
          ray.ray.origin.set(x,60,z)
          const curb=ray.intersectObject(apron,false)[0]
          assert.ok(curb&&Math.abs(curb.point.y-elevation(z)-.17)<.001,place+' leaves a waiting passenger in the air')
        }
        for(const axle of [2.8,-2.8])for(const wheel of [1.06,-1.06]){
          const {x,z}=d.bus.toWorld(wheel,0,axle)
          sample(x,z)
          tyres++
        }
        stations++
      }
      // Also sample every corner of each service. Joining the alternate
      // pavement one metre low at a switchback is much harder to spot in fog.
      for(let s=0;s<route.length;s+=4.13){
        const {x,z}=route.offset(s,route.at(s).hw-1.96)
        sample(x,z)
      }
      assert.equal(d.bus,busAtDeparture)
    }
    if(place==='tide'){
      const {blocks}=await load('elsewhere/surface')
      for(const {n,s,a,b,z} of blocks()){
        for(const x of [43,81,130,192,226]){
          ray.ray.origin.set(x,60,z)
          const dry=ray.intersectObjects([road,apron],false)
          assert.equal(dry.length,0,'A tidal channel was paved over')
          for(const az of [a+3.91,b-3.91]){
            ray.ray.origin.set(x,60,az)
            assert.ok(ray.intersectObject(apron,false).length,'Island walkway interrupted by open water')
          }
          for(const az of [n+.1,s-.1])sample(x,az)
        }
      }
    }
    geo.dispose()
    road.material.dispose()
    apron.geometry.dispose()
    apron.material.dispose()
  }
  const {massif,ridgeAt}=await load('elsewhere/relief')
  const mountain=new T.Mesh(massif(),new T.MeshBasicMaterial({side:T.DoubleSide}))
  // A hill far behind the driver never reaches the windshield. Look
  // directly up each avenue and a few degrees into the curves.
  let peaks=0
  for(const [x,z,dz] of [[-4,-2860,1],[-4,-1050,1],[162,-300,-1],[162,-2270,-1]]){
    for(const dx of [-.29,.07,.32]){
      ray.ray.origin.set(x,elevation(z)+2,z)
      ray.ray.direction.set(dx,.078,dz).normalize()
      assert.ok(ray.intersectObject(mountain,false).length,'The mountain pass opens to empty sky at '+[x,z,dx])
      ray.ray.direction.set(dx,.79,dz).normalize()
      if(!ray.intersectObject(mountain,false).length)peaks++
    }
  }
  assert.ok(peaks>=8,'Cliffs hide too much of the sky from the road')
  const {position:slopeSamples,grove:density}=mountain.geometry.attributes
  assert.ok(density,'The distant forest has no planted clearings')
  let thickets=0,glades=0
  for(let i=0;i<density.count;i++){
    const height=slopeSamples.getY(i),cover=density.getX(i)
    if(height<10||height>182)assert.equal(cover,0,'Snowline or lakebed has a forest signature')
    else if(cover>.61)thickets++
    else if(height>27&&height<117&&cover<.19)glades++
  }
  assert.ok(thickets>640&&glades>430,'The Vesper tree line has no clearings or dense belts')
  mountain.geometry.dispose()
  mountain.material.dispose()
  assert.ok(existsSync('src/elsewhere/ropeway.ts'),'The ski lift has no route across the pass')
  const {cableways,suspension}=await load('elsewhere/ropeway')
  const crossings=new Set()
  for(const line of cableways){
    let prior=suspension(line,0)
    assert.ok(prior.x< -540&&ridgeAt(prior.x,prior.z)>66,'The west cable terminal ends above open water')
    const other=suspension(line,line.length)
    assert.ok(other.x>600&&ridgeAt(other.x,other.z)>66,'The east cable terminal ends above open water')
    const steps=Math.ceil(line.circuit/.166)
    const path=new Set()
    for(let step=1;step<=steps;step++){
      const pose=suspension(line,step*line.circuit/steps)
      assert.ok(Math.hypot(pose.x-prior.x,pose.y-prior.y,pose.z-prior.z)<.31,'A lift cabin jumped when it changed direction')
      for(const [road,center] of [['Fifth',.9],['Madison',155.7]]){
        if(Math.abs(pose.x-center)>9)continue
        assert.ok(pose.y-elevation(pose.z)>13,'Lift too low to clear street furniture')
        path.add(road)
        crossings.add(Math.round(pose.z/250))
      }
      prior=pose
    }
    assert.equal(path.size,2,'The lift no longer passes above both avenues')
    const start=suspension(line,0)
    assert.ok(Math.hypot(start.x-prior.x,start.y-prior.y,start.z-prior.z)<.001,'Bullwheel did not return the car to its bearing')
  }
  assert.ok(crossings.size>=3,'The short runs miss most of the ropeway')
  assert.ok(existsSync('src/elsewhere/village.ts'),'The pass has no inhabited lodges')
  const {settlements}=await load('elsewhere/village')
  const houses=settlements()
  const sideStreets=JSON.parse(readFileSync('src/manhattan/survey.json','utf8')).streets
  for(const lot of houses){
    // 13 m is the deepest plan, with a generous allowance for a porch.
    for(const [x,w] of [[.9,7],[155.7,8]]){
      assert.ok(Math.abs(lot.x-x)>w+4.55+8*lot.scale,'A porch blocks the boarding line')
    }
    for(const [z,w] of sideStreets){
      assert.ok(Math.abs(lot.z-z)>w*.5+7*lot.scale,'A gable crosses a side street')
    }
    for(const other of houses){
      if(other===lot)continue
      assert.ok(Math.abs(lot.x-other.x)>16||Math.abs(lot.z-other.z)>14,'Two roofs overlap on the same terrace')
    }
  }
  for(const z of [-2754,-1813,-1031,-265]){
    assert.ok(houses.some(p=>Math.abs(p.z-z)<100),'The village disappeared on a short service')
  }

  const towersByLocation=houses.filter(l=>l.style===3)
  assert.ok(towersByLocation.length>=5,'The pass lost its village towers')
  for(const lot of towersByLocation)for(const other of towersByLocation){
    if(lot===other)continue
    assert.ok(Math.hypot(lot.x-other.x,lot.z-other.z)>325,'Repeated towers form a solid row on the lakeshore')
  }
  const paints=new Set()
  for(const house of houses){
    assert.ok(typeof house.finish==='number','A lodge lacks a cladding specification')
    paints.add(house.finish)
  }
  assert.ok(paints.size>=9,'Only a few shades of timber appear in the village')
  for(const spot of [-2865,-1420,-610]){
    const bay=houses.filter(l=>l.x<100&&Math.abs(l.z-spot)<210)
    assert.ok(new Set(bay.map(h=>h.finish)).size>=3,'A complete stretch of facades is repeated')
  }
  {
    const {Site}=await load('elsewhere/site')
    const {verge}=await load('elsewhere/verge')
    const {FIFTH,MADISON,half}=await load('manhattan/line')
    const winter=new Site('alpine',0)
    const fittings=verge(winter,houses)
    assert.ok(fittings&&Array.from(fittings).length>=3,'The whole lake barrier and every chalet path are built together')
    for(const house of houses.filter((_,i)=>i%3===1)){
      const center=house.x<90?FIFTH:MADISON,side=Math.sign(house.x-center)
      const x=center+side*half(center)
      const z=house.z
      winter.update({x:center,z,yaw:0},12,false,false)
      winter.root.updateMatrixWorld(true)
      const rails=winter.root.getObjectByName('Larch rails')
      const drifts=winter.root.getObjectByName('Ploughed snow')
      for(const offset of [-.82,0,.82]){
        ray.ray.origin.set(x+side*5.2,45,z+offset)
        ray.ray.direction.set(0,-1,0)
        assert.equal(ray.intersectObject(rails,false).length,0,'No gate to a chalet')
        assert.ok(!ray.intersectObject(drifts,false).some(hit=>hit.point.y>elevation(z+offset)+.28),'A drift blocks a chalet gate')
      }
    }
    const paths=winter.root.getObjectByName('Packed chalet paths')
    assert.ok(paths,'There is no way across the snow to the door')
    for(const house of houses){
      const center=house.x<90?FIFTH:MADISON,side=Math.sign(house.x-center)
      const x=center+side*(half(center)+4.92),z=house.z
      ray.ray.origin.set(x,49,z)
      const gate=ray.intersectObject(paths,false)
      assert.ok(gate.length&&Math.abs(gate[0].point.y-elevation(z)-.178)<.031,'The path to the door misses the verge')
    }
    winter.dispose()
    const {businesses}=await load('elsewhere/village')
    assert.ok(businesses.length>=24,'The same eight businesses reappear along the lake')
    assert.equal(new Set(businesses).size,businesses.length)
  }
  assert.ok(existsSync('src/elsewhere/stone.ts'),'Orison has no natural bridges')
  const {arch,archedPasses}=await load('elsewhere/stone')
  for(const way of archedPasses){
    const g=arch(way.seed)
    const p=g.attributes.position
    let roof=Infinity
    for(let i=0;i<p.count;i++){
      const x=Math.abs(p.getX(i))*way.size
      if(x<12.4)roof=Math.min(roof,p.getY(i)*way.size)
      if(p.getY(i)*way.size<8){
        const foot=way.z+p.getZ(i)*way.size
        assert.ok(sideStreets.every(([z,w])=>Math.abs(foot-z)>w*.5),'The foot of an arch interrupts a cross street')
      }
    }
    assert.ok(roof>11&&roof<80,'The rock bridge crowds the signals or misses the street entirely')
    g.dispose()
  }
  for(const center of [.9,155.7]){
    for(const z of [-2400,-810]){
      assert.ok(archedPasses.some(p=>p.x===center&&Math.abs(p.z-z)<700),'A short service missed the natural bridge')
    }
  }
  assert.ok(existsSync('src/elsewhere/outpost.ts'),'Orison has no outposts')
  const {oreFields}=await load('elsewhere/outpost')
  const mines=oreFields()
  for(const m of mines){
    for(const [x,w] of [[.9,7],[155.7,8]]){
      assert.ok(Math.abs(m.x-x)>w+4.55+10*m.size,'An outpost enters the passenger lane')
    }
    for(const [z,w] of sideStreets)assert.ok(Math.abs(z-m.z)>w*.5+10*m.size,'Outpost over a crossing')
    for(const n of [...mines,...archedPasses.flatMap(a=>[-1,1].map(k=>({x:a.x+30*a.size*k,z:a.z,size:a.size*1.4})))]){
      if(m===n)continue
      assert.ok(Math.hypot(m.x-n.x,m.z-n.z)>10*(m.size+n.size),'Two sites overlap on Orison')
    }
  }
  for(const x of [.9,155.7]){
    for(const z of [-2400,-810]){
      assert.ok(mines.some(p=>p.kind==='dish'&&Math.abs(p.x-x)<56&&Math.abs(p.z-z)<700),'No tracking station on a short service')
    }
  }
  assert.ok(existsSync('src/elsewhere/flight.ts'),'The lunar mail run has no shuttles')
  const {circuits,fly}=await load('elsewhere/flight')
  const lanes=[.9,155.7]
  for(const i of circuits){
    const path=new Set()
    let prior=fly(i,0)
    for(let frame=1;frame<=4800;frame++){
      const a=fly(i,frame/30)
      const travel=Math.hypot(a.x-prior.x,a.y-prior.y,a.z-prior.z)
      assert.ok(travel>0&&travel<1.68,'An aircraft jumped across the sky')
      assert.ok(a.y-elevation(a.z)>79,'A flight path cuts through the mesa')
      for(const x of lanes)if(Math.abs(x-a.x)<.85)path.add(x)
      prior=a
    }
    assert.equal(path.size,2,'An orbital service never crossed one of the avenues')
  }
  const {seaLevel,waveTrains}=await load('elsewhere/water')
  assert.ok(Array.isArray(waveTrains)&&waveTrains.length>1,'Pelagos has no wave trains')
  const amplitude=waveTrains.reduce((sum,[,,,,a])=>sum+Math.abs(a),0)
  assert.ok(amplitude>.35,'The open sea is flat')
  for(let z=-3086;z<=166;z+=3.4){
    assert.ok(seaLevel+amplitude<elevation(z)-.43,'A crest goes through the passenger deck')
  }
  assert.ok(existsSync('src/elsewhere/reefs.ts'),'Pelagos has no sea stacks')
  const {shoals,cluster}=await load('elsewhere/reefs')
  for(let v=0;v<5;v++){
    const shape=cluster(v),p=shape.attributes.position
    for(let i=0;i<p.count;i++)assert.ok(Math.hypot(p.getX(i),p.getZ(i))<=1,'A column is outside its island')
    shape.dispose()
  }
  const {channels,slip}=await load('elsewhere/surface')
  const reefs=shoals()
  for(const stack of reefs){
    const {x,z,r}=stack
    if(x+r< -12.41||x-r>252.01||z+r< -3086.2||z-r>166.6)continue
    assert.ok(channels.some(([l,h])=>x-r>l&&x+r<h),'An island reaches the quay')
    assert.ok(sideStreets.every(([s,w])=>Math.abs(z-s)>w*.5+slip+r),'A stack blocks the cross street')
  }
  for(const x of [.9,155.7])for(const z of [-2600,-1900,-1160,-410]){
    assert.ok(reefs.some(s=>Math.hypot(s.x-x,s.z-z)<180&&s.h>42),'A district has no offshore skyline')
  }
  assert.ok(existsSync('src/elsewhere/rays.ts'),'There is no migration over the sea')
  const {migration,school}=await load('elsewhere/rays')
  const crossingPaths=new Set()
  for(const member of school){
    let previous=migration(member,0)
    for(let j=1;j<1600;j++){
      const t=j*.73
      const pose=migration(member,t)
      const speed=Math.hypot(pose.x-previous.x,pose.y-previous.y,pose.z-previous.z)/.73
      assert.ok(speed>1&&speed<37,'A flying ray stopped or teleported')
      previous=pose
      for(const reef of reefs){
        if(Math.abs(pose.z-reef.z)>reef.r+8||Math.abs(pose.x-reef.x)>reef.r+12)continue
        assert.ok(pose.y>seaLevel+reef.h+2,'A ray crosses a sea stack near '+[reef.x,reef.z])
      }
      if(pose.z>172||pose.z<-3090)continue
      for(const x of lanes){
        if(Math.abs(pose.x-x)>12)continue
        assert.ok(pose.y-elevation(pose.z)>13,'A ray dives through an overhead signal')
        crossingPaths.add(x)
      }
    }
  }
  assert.equal(crossingPaths.size,2,'Only one avenue sees the migration')
  assert.ok(existsSync('src/elsewhere/garden.ts'),'The marine colonies have no ferns')
  const {groves}=await load('elsewhere/garden')
  const gardens=groves(reefs)
  assert.ok(gardens.length>55,'The ferns are absent from the horizon')
  const rocks=Array.from({length:5},(_,v)=>new T.Mesh(cluster(v),new T.MeshBasicMaterial({side:T.DoubleSide})))
  for(const plant of gardens){
    const {x,z,y,size,stack}=plant
    const rock=rocks[stack.variant]
    rock.position.set(stack.x,seaLevel-1.13,stack.z)
    rock.scale.set(stack.r,stack.h+1.13,stack.r)
    rock.rotation.y=stack.yaw
    rock.updateMatrixWorld()
    ray.ray.origin.set(x,y+10,z)
    ray.ray.direction.set(0,-1,0)
    const top=ray.intersectObject(rock,false)[0]
    assert.ok(top&&top.point.y>=y&&top.point.y<y+size*.35,'A fan floats above its roots')
    for(const avenue of [.9,155.7]){
      assert.ok(Math.abs(x-avenue)>11+size,'A frond reaches the migration')
    }
  }
  for(const r of rocks){r.geometry.dispose();r.material.dispose()}
  assert.ok(existsSync('src/elsewhere/works.ts'),'The tidal fleet has no working power supply')
  const {farms}=await load('elsewhere/works')
  const mills=farms()
  assert.ok(mills.length>8,'The sea lanes miss the power stations')
  for(const mill of mills){
    for(const reef of reefs){
      assert.ok(Math.hypot(mill.x-reef.x,mill.z-reef.z)>reef.r+mill.r+1,'A rotor mast goes through basalt')
    }
    for(const x of lanes){
      assert.ok(Math.abs(mill.x-x)>mill.r+22,'A rotor mast crowds the sky route')
    }
  }
  assert.ok(existsSync('src/elsewhere/boulevard.ts'),'The period streets have no buildings')
  const {boulevard}=await load('elsewhere/boulevard')
  const parcels=boulevard('past')
  for(const p of parcels){
    const l=p.x-p.depth*.5,r=p.x+p.depth*.5
    for(const [x,w] of [[.9,7],[155.7,8]]){
      assert.ok(r<x-w-4.9||l>x+w+4.9,'A facade closes a bus stop')
    }
    assert.ok(sideStreets.every(([z,w])=>Math.abs(z-p.z)>(w+p.width)*.5+3.8),'A facade blocks a side street')
    for(const next of parcels){
      if(next===p)continue
      assert.ok(Math.abs(next.x-p.x)>=(next.depth+p.depth)*.5-.002||Math.abs(next.z-p.z)>=(next.width+p.width)*.5-.002,'Two lots overlap')
    }
  }
  for(const side of [1,2,3]){
    for(let i=57;i<97;i++){
      assert.ok(parcels.some(p=>p.side===side&&p.block===i),'Gap in 1936 building line')
    }
  }
  for(const z of [-2530,-1760,-1080,-217]){
    assert.ok(parcels.some(p=>p.kind==='tower'&&Math.abs(p.z-z)<331),'A district lacks a setback tower')
    assert.ok(parcels.some(p=>p.kind==='theatre'&&Math.abs(p.z-z)<331),'An evening service misses all signs of nightlife')
  }
  assert.ok(existsSync('src/elsewhere/fronts.ts'),'The period boulevard has no storefronts')
  const {addresses}=await load('elsewhere/fronts')
  const shops=addresses(parcels)
  const leases=new Set()
  for(const q of shops){
    leases.add(q.index)
    assert.ok(q.width>2.4&&q.width<10,'A shop is too narrow or wide for its frontage')
    const {x,y,z}=q
    for(const [center,w] of [[.9,7],[155.7,8]])assert.ok(Math.abs(x-center)>w+4.78,'Retail display across a pavement')
    assert.ok(Math.abs(y-elevation(z)-.17)<.008,'The threshold floats on the hill')
  }
  assert.ok(leases.size>=27,'One chain owns all the old shops')
  assert.ok(existsSync('src/elsewhere/park.ts'),'No leaves to shade the 1936 park')
  const {parkGrove,parkHeight}=await load('elsewhere/park')
  assert.ok(existsSync('src/elsewhere/meadow.ts'),'Every park opening leads into unbroken grass')
  const {meadow,parkEntrances,pathDistance}=await load('elsewhere/meadow')
  const lawns=meadow()
  let step=lawns.next()
  while(!step.done)step=lawns.next()
  const lawn=step.value
  const turf=new T.Mesh(lawn.g,new T.MeshBasicMaterial())
  const greenery=parkGrove(lawn.at)
  assert.ok(parkEntrances.length>=11)
  for(const z of parkEntrances){
    assert.ok(lawn.at(-12.04,z)>elevation(z)+.175&&lawn.at(-12.04,z)<elevation(z)+.224)
    const join=-23.3-4.89*Math.cos(.023*z)
    for(let x=join;x<-12.16;x+=.2)assert.ok(pathDistance(x,z)<.1,'A park path misses its gate')
  }
  assert.ok(greenery.length>900,'Too little forest to screen the far edge')
  for(const [i,p] of greenery.entries()){
    assert.ok(pathDistance(p.x,p.z)>2.21,'A maple blocks the gravel walk')
    if(i%53===0){
      ray.ray.origin.set(p.x,70,p.z)
      const hit=ray.intersectObject(turf,false)
      assert.ok(hit.length&&hit[0].point.y-p.y<.31&&hit[0].point.y-p.y>.13,'A tree is detached from a hill')
    }
  }
  assert.ok(existsSync('src/elsewhere/schist.ts'),'No exposed bedrock or shoreline planting in the 1936 park')
  const {outcrops,understory}=await load('elsewhere/schist')
  const clusters=outcrops()
  assert.ok(clusters.length>=23)
  for(const rock of clusters){
    const {x,z,rx,rz}=rock
    for(const plant of greenery){
      if(Math.abs(z-plant.z)>rz+2)continue
      assert.ok(((x-plant.x)/rx)**2+((z-plant.z)/rz)**2>=1,'A tree grows through solid rock')
    }
    for(let j=0;j<32;j++){
      const xx=x+rx*Math.cos(j),zz=z+rz*Math.sin(j)
      assert.ok(pathDistance(xx,zz)>2.21,'Rock blocks a meadow gate')
    }
  }
  const leaves=understory(lawn,clusters)
  let plantsBuilt=leaves.next()
  while(!plantsBuilt.done)plantsBuilt=leaves.next()
  const plants=plantsBuilt.value
  assert.ok(plants.bushes.length>=570&&plants.sedges.length>=2800,'A bare lawn around the bedrock')
  for(const p of [...plants.bushes,...plants.sedges]){
    const e=p.matrix.elements
    const x=e[12],y=e[13],z=e[14]
    const radius=Math.hypot(e[0],e[2])
    assert.ok(x+radius<-12.23&&pathDistance(x,z)>1.59+radius,'Brush spills into a path')
    assert.ok(y<lawn.at(x,z)&&y>lawn.at(x,z)-.23,'A root is detached from the hill')
  }

  assert.ok(existsSync('src/elsewhere/bridle.ts'),'The old avenue has no carriage rounds')
  const {routesThroughPark,carriageTrack}=await load('elsewhere/bridle')
  const {trestles:railPiers}=await load('elsewhere/viaduct')
  const courses=routesThroughPark.map(carriageTrack)
  assert.ok(courses.length>=4,'A long gap in the park carriage service')
  for(const course of courses){
    const {length,at}=course
    assert.ok(length>811)
    const start=at(0),end=at(length)
    assert.ok(Math.hypot(start.x-end.x,start.z-end.z)<.001)
    for(let t=.181;t<length;t+=.93){
      const p=at(t),q=at(t+.019),later=at(t+2.2)
      const speed=Math.hypot(q.x-p.x,q.z-p.z)/.019
      assert.ok(speed>.997&&speed<1.003,'A carriage does not roll at a steady gait')
      assert.ok((q.x-p.x)*p.dx+(q.z-p.z)*p.dz>.01892,'A carriage slides across the wheel treads')
      assert.ok(pathDistance(p.x,p.z)<.052,'Wheel ruts miss the path at '+[p.x,p.z])
      assert.ok(Math.abs(lawn.at(later.x,later.z)-lawn.at(p.x,p.z))<.113,'A sharp rise on the carriage loop')
      const left=lawn.at(p.x-p.dz*.87,p.z+p.dx*.87),right=lawn.at(p.x+p.dz*.87,p.z-p.dx*.87)
      assert.ok(Math.abs(left-right)<.081,'A coach leans on an excessive cross slope')
      for(const line of railPiers){
        if(Math.abs(p.z-line.z)>17)continue
        for(const x of line.piers)assert.ok(Math.abs(p.x-x)>3.69,'A park carriage scrapes a girder')
      }
      for(const [z,w] of sideStreets.filter((_,i)=>[59,65,79,86,97].includes(i+57))){
        assert.ok(Math.abs(p.z-z)>w*.5+4,'A carriage wanders into traffic')
      }
    }
  }
  turf.geometry.dispose()
  turf.material.dispose()
  for(const [z,w] of sideStreets.filter((_,i)=>[59,65,79,86,97].includes(i+57))){
    const border=w*.5
    for(const tree of greenery)assert.ok(Math.abs(z-tree.z)>border+1,'A trunk blocks a park gate')
    for(const x of [-33,-58,-139])for(const dz of [-border,0,border]){
      assert.ok(parkHeight(x,z+dz)<elevation(z+dz),'Grass grows through a cross street')
    }
  }
  assert.ok(existsSync('src/elsewhere/viaduct.ts'),'The period trains have no track')
  const {trestles,railTraffic}=await load('elsewhere/viaduct')
  assert.ok(trestles.length>=4,'A short run never sees a crossing')
  for(const line of trestles){
    for(const x of line.piers){
      assert.ok(Math.abs(x-.9)>11.53&&Math.abs(x-155.7)>12.47,'An ironwork pier crowds a berth')
    }
    assert.ok(line.head-elevation(line.z)>9.44,'The elevated line blocks an overhead signal')
    const seen=new Set()
    for(let j=0;j<220;j++){
      const traffic=railTraffic(line,j*.29)
      for(const [k,a] of traffic.entries()){
        for(const b of traffic.slice(k+1)){
          assert.ok(Math.abs(a.x-b.x)>12.1||Math.abs(a.z-b.z)>2.98,'A pair of carriages overlaps')
        }
        for(const x of [.9,155.7])if(Math.abs(a.x-x)<8)seen.add(x+'/'+Math.sign(a.z-line.z))
      }
    }
    assert.equal(seen.size,4,'One direction is missing above an avenue')
  }
  const {mailFlight}=await load('elsewhere/meridian')
  let prior=mailFlight(0)
  for(let i=1;i<=5500;i++){
    const a=mailFlight(i*.1)
    assert.ok(Math.abs(Math.hypot(a.x-prior.x,a.z-prior.z)-1.291)<.002,'Mail ship airspeed changes abruptly')
    assert.ok(Math.cos(a.yaw-prior.yaw)>.999,'Mail ship jumps on a turn')
    for(const dx of [-17,17])for(const dz of [-59,59]){
      const x=a.x+Math.cos(a.yaw)*dx+Math.sin(a.yaw)*dz
      const z=a.z-Math.sin(a.yaw)*dx+Math.cos(a.yaw)*dz
      assert.ok(x>-254&&x< -11&&z>-3085&&z<166&&a.y>elevation(z)+40,'The mail ship clipped the skyline')
    }
    prior=a
  }
  assert.ok(existsSync('src/elsewhere/canopy.ts'),'Canopy District has no skyline')
  const {towerLots,forms,skin}=await load('elsewhere/canopy')
  const district=towerLots()
  const species=new Set(district.map(p=>p.form))
  assert.ok(species.size>=6&&species.size===forms.length,'Only one tower type along the avenue')
  for(const [key,form] of forms.entries()){
    const geo=skin(key)
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial())
    const p=geo.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      assert.ok(Math.max(Math.abs(x),Math.abs(z))<=1,form+' overhangs its lot')
      assert.ok(y>=0&&y<=1,form+' exceeds its design height')
    }
    for(let h=.013;h<1;h+=.117){
      for(let i=0;i<6;i++){
        const a=i*2.399
        ray.ray.origin.set(2*Math.sin(a),h,2*Math.cos(a))
        ray.ray.direction.set(-Math.sin(a),0,-Math.cos(a))
        const hit=ray.intersectObject(mesh,false)[0]
        assert.ok(hit&&hit.distance<1.83,'A daylight gap in '+form+' at '+h)
      }
    }
    geo.dispose()
    mesh.material.dispose()
  }
  for(const p of district){
    for(const [x,w] of [[.9,7],[155.7,8]]){
      if(p.z>=-3086.2&&p.z<=166.6)assert.ok(Math.abs(x-p.x)>p.rx+w+4.9,'A tower blocks the platform')
    }
    for(const [z,w] of sideStreets)assert.ok(Math.abs(z-p.z)>p.rz+w*.5+4.2,'A tower rises in a crossing')
    for(const q of district){
      if(p!==q)assert.ok(Math.abs(p.x-q.x)>p.rx+q.rx||Math.abs(p.z-q.z)>p.rz+q.rz,'Two towers share a foundation')
    }
  }
  for(const side of [1,2,3]){
    const street=district.filter(t=>t.side===side)
    for(let i=57;i<97;i++)assert.ok(street.some(t=>t.block===i),'A street was demolished in 2316')
    for(const z of [-2713,-1921,-1089,-223]){
      assert.ok(street.some(t=>t.height>183&&Math.abs(t.z-z)<432),'A short service misses the skyline')
      assert.ok(street.some(t=>t.height<88&&Math.abs(t.z-z)<432),'A short service sees only towers')
    }
  }
  assert.ok(existsSync('src/elsewhere/guideway.ts'),'No aerial route in 2316')
  const {guide,ringLength,posts,fleet,car}=await load('elsewhere/guideway')
  const ride=new Set()
  let q=guide(0)
  for(let s=1;s<=Math.ceil(ringLength);s++){
    const p=guide(s)
    const speed=Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)
    assert.ok(speed>.9997&&speed<1.04,'Suspended railway is discontinuous or too abrupt')
    assert.ok(Math.cos(p.yaw-q.yaw)>.999,'Guide beam has an impossible bend')
    assert.ok(Math.abs(p.pitch)<.13&&Math.abs(p.roll)<.17,'Ride is steeper than designed')
    if(p.z>=-3086.2&&p.z<=166.6){
      const x=lanes.find(x=>Math.abs(p.x-x)<13)
      assert.notEqual(x,undefined,'The rail leaves its reserved corridor')
      assert.ok(p.y-elevation(p.z)>18.25,'The train catches a tree or a signal pole')
      if(Math.abs(x-p.x)<=3.25)ride.add(x)
    }
    for(const t of district){
      assert.ok(Math.abs(t.x-p.x)>t.rx+2.11||Math.abs(t.z-p.z)>t.rz+2.11,'A train clips the glass skyline near '+[p.x,p.z])
    }
    q=p
  }
  assert.equal(ride.size,2,'A tram never crosses one of the avenues')
  for(const pier of posts()){
    for(const [x,w] of [[.9,7],[155.7,8]])assert.ok(Math.abs(pier.x-x)>w+5.11,'A guide beam support is in the passenger lane')
    const rail=guide(pier.distance)
    assert.ok(rail.x-pier.x>2.06&&rail.x-pier.x<19.97,'Missing support span')
    assert.ok(Math.abs(rail.z-pier.z)<.01,'A column failed to meet the rail')
  }
  let close=0
  for(let i=0;i<500;i++){
    for(let j=0;j<fleet;j++){
      const a=car(j,0,i*.31),b=car(j,1,i*.31),next=car((j+1)%fleet,-1,i*.31)
      const length=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
      assert.ok(length>9.63&&length<10.32,'An articulated connection stretched')
      assert.ok(Math.hypot(a.x-next.x,a.y-next.y,a.z-next.z)>75,'Two tram sets collide')
      if(Math.hypot(a.x+.9,a.z+2726)<46)close++
    }
  }
  assert.ok(close>85,'No overhead service is visible during a short shift')
  assert.ok(existsSync('src/elsewhere/watershed.ts'),'The park in 2316 still has a paved plain')
  const {reservoirs,reservoir,bank,havens}=await load('elsewhere/watershed')
  const replacement=new T.Mesh(pavement('future'),new T.MeshBasicMaterial())
  const pools=new T.Mesh(reservoir(),new T.MeshBasicMaterial())
  const edges=new T.Mesh(bank(),new T.MeshBasicMaterial())
  ray.ray.direction.set(0,-1,0)
  for(const {lo,hi,level} of reservoirs){
    assert.ok(lo<hi,'Empty catchment')
    for(let z=lo+.3;z<hi;z+=17.63){
      assert.ok(level<elevation(z)&&level>elevation(z)-5,'Water stands above or too far below the path')
      for(const x of [-41,-97,-147]){
        ray.ray.origin.set(x,80,z)
        const wet=ray.intersectObject(pools,false)[0]
        assert.ok(wet&&Math.abs(wet.point.y-level)<.009,'A reservoir has a hole or an uphill current')
        assert.equal(ray.intersectObject(replacement,false).length,0,'A lake in the city was paved over')
      }
      if(z>lo+4)continue
      for(let x=-232;x<-10;x+=10.147){
        ray.ray.origin.set(x,80,z)
        assert.ok(ray.intersectObjects([edges,pools,replacement],false).length,'Gap in a park embankment')
      }
    }
  }
  for(const o of [replacement,pools,edges]){
    o.geometry.dispose()
    o.material.dispose()
  }
  const lilies=havens()
  for(const lily of lilies){
    const {x,z,r,y}=lily
    assert.ok(x+r< -34&&x-r> -154,'Terrace crosses the bank of the pool')
    assert.ok(reservoirs.some(q=>q.lo+r<z&&q.hi-r>z&&q.level===y),'Waterfall stands on a lock')
    for(const neighbour of lilies){
      if(neighbour!==lily)assert.ok(Math.hypot(x-neighbour.x,z-neighbour.z)>r+neighbour.r+6,'Two gardens overlap')
    }
  }
  for(const z of [-2738,-1826,-1069,-266]){
    assert.ok(lilies.some(p=>p.h>45&&Math.abs(p.z-z)<281),'No waterfall visible on a short service')
  }
  assert.ok(existsSync('src/elsewhere/terrace.ts'),'No elevated gardens on the future street')
  const {gallery}=await load('elsewhere/terrace')
  for(const [key,form] of forms.entries()){
    const g=gallery(key)
    const p=g.attributes.position,n=g.attributes.normal
    assert.ok(p.count>460,'Spare terrace on '+form)
    for(let i=0;i<p.count;i++){
      assert.ok(Number.isFinite(n.getY(i)),'Nonfinite surface on '+form)
      assert.ok(Math.max(Math.abs(p.getX(i)),Math.abs(p.getZ(i)))<1.195,'A deck projects too far from '+form)
      assert.ok(p.getY(i)>=0&&p.getY(i)<=1.08,'A terrace cuts through the street or floats above the roof of '+form)
    }
    g.dispose()
  }
  assert.ok(existsSync('src/elsewhere/arcade.ts'),'No shops under the sky gardens')
  const {concourse,brands}=await load('elsewhere/arcade')
  const rooms=concourse(district),signatures=new Set()
  assert.ok(brands.length>=24,'Too little variety in the new shops')
  for(const r of rooms){
    signatures.add(r.id)
    assert.ok(r.id>=0&&r.id<brands.length,'A room has no business name')
    assert.ok(r.w>6.3&&r.w<=15.99,'The arcades distort their street art')
    assert.ok(Math.abs(r.y-elevation(r.z)-.17)<.006,'A lobby floats above the ground')
    for(const a of [-r.w*.5,r.w*.5])for(const d of [0,1.43]){
      const x=r.x + a*Math.cos(r.yaw)+d*Math.sin(r.yaw)
      const z=r.z - a*Math.sin(r.yaw)+d*Math.cos(r.yaw)
      for(const [center,w] of [[.9,7],[155.7,8]])assert.ok(Math.abs(center-x)>w+4.99,'An entrance blocks boarding')
      for(const [street,width] of sideStreets)assert.ok(Math.abs(z-street)>width*.5+4.38,'A shop occupies a cross street')
    }
  }
  assert.equal(signatures.size,brands.length,'A future brand has no door')
  for(const t of district.filter(t=>t.side<4)){
    assert.ok(rooms.some(r=>r.tower===t),'A tower in 2316 has no ground floor lobby')
  }
  assert.ok(existsSync('src/elsewhere/airway.ts'),'No flying taxi service in the new district')
  const {skylanes,airTaxi}=await load('elsewhere/airway')
  const flightPlan=skylanes(district)
  assert.ok(flightPlan.length>=10,'Most blocks have no air service')
  for(const [k,path] of flightPlan.entries()){
    const visited=new Set()
    const halfway=airTaxi({...path,phase:0},0,path.period*.5)
    assert.ok(Math.abs(halfway.z-path.south)<.001,'Taxi jumped lanes at the exact half-circuit')
    let previous=airTaxi(path,0,0)
    const n=Math.ceil(path.period*12)
    const buildings=district.filter(p=>Math.abs(p.block-path.block)<2)
    if(k)assert.ok(path.block-flightPlan[k-1].block>=2,'Two air services share an approach')
    for(let j=1;j<=n;j++){
      const q=airTaxi(path,0,j*path.period/n)
      assert.ok(Math.abs(Math.hypot(q.x-previous.x,q.z-previous.z)-path.length/n)<.03,'A flying cab skipped a curve')
      assert.ok(Math.cos(q.yaw-previous.yaw)>.989&&Math.abs(q.roll-previous.roll)<.093,'The taxi changes attitude in a single frame')
      assert.ok(q.y-elevation(q.z)>26,'Air service cuts through the suspended railway')
      for(const p of buildings){
        const dx=Math.abs(p.x-q.x)-p.rx,dz=Math.abs(p.z-q.z)-p.rz
        assert.ok(Math.hypot(Math.max(0,dx),Math.max(0,dz))>5.49,'A wingtip touches a tower at '+[path.block,p.side,q.x,q.z])
      }
      for(const x of lanes)if(Math.abs(q.x-x)<.95)visited.add(x)
      previous=q
    }
    assert.equal(visited.size,2,'One street missed the air service')
  }
  assert.ok(existsSync('src/elsewhere/walks.ts'),'No public entrances for the water gardens')
  const {amenities,edgeRail}=await load('elsewhere/walks')
  const {nearBank}=await load('elsewhere/watershed')
  const grounds=amenities()
  for(const seat of grounds){
    assert.ok(seat.x+1.21< -10.82,'A bench blocks passenger access')
    assert.ok(Math.abs(seat.y-elevation(seat.z)-.17)<.002,'A bench floats above the pavement')
    for(const pier of posts()){
      assert.ok(Math.abs(pier.z-seat.z)>3.04||Math.abs(pier.x-seat.x)>4.41,'A bench intersects a train pier')
    }
  }
  for(const {lo,hi} of reservoirs){
    const rail=edgeRail(lo,hi)
    assert.ok(rail.length>18&&rail[0].z>lo+1.51&&rail.at(-1).z<hi-1.51,'An orchard entrance is blocked')
    for(const p of rail)assert.ok(p.x>=nearBank(p.z)&&p.x<nearBank(p.z)+.62,'A railing does not follow its embankment')
  }

  // Normal integration must work over several frames without introducing
  // seams or changing the shading on irregular triangles.
  assert.ok(existsSync('src/elsewhere/terrain.ts'),'Terrain processing still occupies a single frame')
  const {normals}=await load('elsewhere/terrain')
  const g=new T.PlaneGeometry(1821,2744,260,380)
  const {position:v}=g.attributes
  for(let i=0;i<v.count;i++)v.setZ(i,Math.sin(v.getX(i)*.051)*59+Math.cos(v.getY(i)*.121)*18)
  const control=g.clone()
  control.computeVertexNormals()
  let batches=0
  for(const _ of normals(g))batches++
  assert.ok(batches>=5&&batches<=36,'The terrain normals are not spread across manageable batches')
  const truth=control.attributes.normal.array
  const shaded=g.attributes.normal.array
  for(let i=0;i<shaded.length;i++){
    assert.ok(Number.isFinite(shaded[i])&&Math.abs(shaded[i]-truth[i])<.00001,'Normal changed at '+Math.floor(i/3))
  }
  const {strips}=await load('elsewhere/terrain')
  assert.equal(typeof strips,'function','No camera-specific terrain culling')
  g.rotateX(-Math.PI*.5)
  const rock=new T.MeshBasicMaterial()
  const assembly=strips(g,rock,261,'Test ridge',true)
  let field=assembly.next()
  while(!field.done)field=assembly.next()
  const group=field.value
  const lens=new T.PerspectiveCamera(66,1.52,.03,113)
  const xyz=new T.Vector3(),testClip=new T.Matrix4(),visibleIn=new T.Matrix4()
  const source=g.index.array
  const included=new Uint8Array(v.count)
  for(const [x,y,z,dx,dy,dz] of [[0,81,0,0,-.08,1],[0,-17,127,.6,.21,1],[21,7,-390,-.198,.063,-1],[521,1,81,-1,.012,.89]]){
    lens.position.set(x,y,z)
    lens.lookAt(x+dx,y+dy,z+dz)
    lens.updateMatrixWorld(true)
    group.update(lens)
    included.fill(0)
    let submitted=0
    for(const mesh of group.children){
      if(!mesh.visible)continue
      const {index,drawRange:{start,count}}=mesh.geometry
      submitted+=count
      for(let k=start;k<start+count;k++)included[index.getX(k)]=1
    }
    assert.ok(submitted>0&&submitted<source.length*.61,'Too many hidden triangles or the ridge is missing')
    // The camera far plane is intentionally too short. Terrain uses
    // depth compression on the GPU without changing x or y on screen.
    testClip.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse)
    visibleIn.copy(lens.matrixWorldInverse)
    for(let i=0;i<v.count;i++){
      xyz.fromBufferAttribute(v,i).applyMatrix4(visibleIn)
      if(xyz.z>=0)continue
      xyz.fromBufferAttribute(v,i).applyMatrix4(testClip)
      if(Math.abs(xyz.x)<.99&&Math.abs(xyz.y)<.99){
        assert.equal(included[i],1,'A camera missed a visible mountain vertex '+i)
      }
    }
  }
  group.children.forEach(mesh=>mesh.geometry.dispose())
  rock.dispose()
  g.dispose()
  control.dispose()

  // Three visits the same scenery through the main camera, reflections
  // and the shadow camera. A culled post still has to cast its shadow.
  {
    const {Site}=await load('elsewhere/site')
    const {scatter,pin}=await load('elsewhere/props')
    const site=new Site('tide',0)
    const pins=Array.from({length:16},(_,i)=>{
      const a=i*Math.PI*.125
      return pin(85*Math.sin(a),0,85*Math.cos(a),0,[.63,1.26,1],new T.Color(i,0,0))
    })
    const markers=scatter(site,'test marks',new T.SphereGeometry(1,12,12),site.paint,pins,{far:115,cast:true,mirror:true})
    site.update({x:0,z:0,yaw:0},0,false,false)
    const cam=new T.PerspectiveCamera(39,1,.1,250)
    const view=rear=>{
      cam.layers.set(rear?27:0)
      cam.lookAt(0,0,rear?-1:1)
      cam.updateMatrixWorld(true)
      site.root.traverse(o=>{if(o.isLOD)o.update(cam)})
      markers.onBeforeRender(undefined,undefined,cam)
      const count=markers.count
      const seen=[]
      for(let i=0;i<count;i++){
        const m=new T.Matrix4(),c=new T.Color()
        markers.getMatrixAt(i,m)
        markers.getColorAt(i,c)
        const at=new T.Vector3().setFromMatrixPosition(m)
        const source=new T.Vector3().setFromMatrixPosition(pins[c.r].matrix)
        assert.ok(at.distanceTo(source)<.001,'Instance colours moved to the wrong post')
        seen.push(c.r)
      }
      markers.onAfterRender()
      assert.ok(count<7&&seen.includes(rear?8:0),'Offscreen instances were drawn in the '+(rear?'reflection':'windshield'))
      assert.equal(markers.count,pins.length,'An offscreen post stopped casting shadows')
      return seen
    }
    const once=view(false)
    view(true)
    assert.deepEqual(view(false),once,'A mirror changed the primary view')
    site.dispose()
  }

  assert.ok(existsSync('src/elsewhere/ferry.ts'),'Lake Vesper has no local boat service')
  const {steamers,positionAt,lakeRun}=await load('elsewhere/ferry')
  assert.ok(steamers.length>=3)
  const towers=[]
  for(const l of cableways)for(const a of l.anchors){
    towers.push([78+Math.cos(l.angle)*(a-78),l.z-Math.sin(l.angle)*(a-78)])
  }
  const sightings=[false,false]
  for(let t=0;t<lakeRun;t+=.41){
    const boats=steamers.map(offset=>positionAt(t,offset))
    for(let i=0;i<boats.length;i++){
      const {x,z,dx,dz}=boats[i],next=positionAt(t+.03,steamers[i])
      assert.ok(x<=-37&&ridgeAt(x,z)<3,'A lake boat grazes the quay or the mountains')
      const speed=Math.hypot(next.x-x,next.z-z)/.03
      assert.ok(speed>5&&speed<9,'A ferry has jumped in its turn')
      assert.ok((dx*(next.x-x)+dz*(next.z-z))/(.03*speed)>.9999,'The ferry skates sideways')
      for(const [u,v] of towers)assert.ok(Math.hypot(u-x,v-z)>8.3,'A lake launch scrapes a cable support')
      for(let j=0;j<i;j++)assert.ok(Math.hypot(boats[j].x-x,boats[j].z-z)>85,'Two lake boats meet head on')
      if(t<74&&x>-58){
        for(const [n,lat] of [-2914,-1391].entries())if(z>lat+40&&z<lat+245)sightings[n]=true
      }
    }
  }
  assert.deepEqual(sightings,[true,true],'Both lengths of run should see a near-shore ferry pass')
  for(const offset of steamers){
    const p=positionAt(0,offset),q=positionAt(lakeRun,offset)
    assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<.002)
  }

  assert.ok(existsSync('src/elsewhere/skerries.ts'),'The alpine lake has no exposed bedrock or landings')
  const {skerries,shoal,lakeLevel,embankment}=await load('elsewhere/skerries')
  assert.ok(skerries.length>=3)
  for(const start of [-2914,-1367])assert.ok(skerries.some(p=>p.z-start<248&&p.z-start>1.28*Math.abs(p.x+4)+24),'The coach passes the first island while it is still in the weather bank')
  for(const isle of skerries){
    const {x,z,rx,rz,height}=isle
    assert.ok(rx>11&&rz>11&&height>2)
    const g=shoal(isle),body=new T.Mesh(g,new T.MeshBasicMaterial())
    // The landing must be dry but the complete perimeter must close
    // under the lake, including every terrain displacement.
    for(let i=0;i<160;i++){
      const a=i*Math.PI/80,c=Math.cos(a),s=Math.sin(a)
      ray.ray.origin.set(x+rx*c*.21,48,z+rz*s*.21)
      ray.ray.direction.set(0,-1,0)
      const high=ray.intersectObject(body,false)
      assert.ok(high[0]?.point.y>=lakeLevel+height-.023,'An island station hangs above broken rock')
      ray.ray.origin.set(x+rx*c*1.21,48,z+rz*s*1.21)
      const low=ray.intersectObject(body,false)
      assert.ok(low.length&&low[0].point.y<lakeLevel-.16,'An island ends at a vertical tear')
    }
    body.geometry.dispose()
    body.material.dispose()
    for(let t=0;t<lakeRun;t+=.42){
      const p=positionAt(t,0)
      const separation=Math.hypot(Math.max(0,Math.abs(x-p.x)-rx*1.2-14),Math.max(0,Math.abs(z-p.z)-rz*1.2))
      assert.ok(separation>11,'A launch hits a supply pier or an ice floe')
    }
  }
  const bluff=embankment()
  for(let i=0;i<bluff.attributes.position.count;i++){
    const p=bluff.attributes.position
    assert.ok(p.getX(i)<=-12.36&&p.getX(i)>=-31,'The revetment obstructs the road or the navigation channel')
    assert.ok(p.getY(i)<=elevation(p.getZ(i))+.192,'The lakeshore breaks through the sidewalk')
  }
  bluff.dispose()

  assert.ok(existsSync('src/elsewhere/beacons.ts'),'The Vesper navigation lights are dark')
  const {navigationLights}=await load('elsewhere/beacons')
  const {Site}=await load('elsewhere/site')
  const lightSite=new Site('alpine',2)
  for(const _ of navigationLights(lightSite)){}
  for(const isle of skerries){
    const bus={x:-4,z:isle.z,yaw:0}
    lightSite.update(bus,51,false,false)
    lightSite.root.updateMatrixWorld(true)
    const deckX=isle.x+1.1*isle.rx+5.47
    ray.ray.origin.set(deckX,42,isle.z)
    const stage=ray.intersectObject(lightSite.root,true)
    assert.ok(stage.length&&Math.abs(stage[0].point.y-lakeLevel-1.4)<.037,'A mooring pier misses the landing height')
    const rotor=lightSite.root.getObjectByName('Rotating beacon '+isle.z)
    assert.ok(rotor?.visible&&rotor.layers.isEnabled(27),'A rotating light is missing from the lake reflection')
    const start=rotor.rotation.y
    lightSite.update(bus,51.44,false,false)
    assert.ok(Math.abs(rotor.rotation.y-start)>.04)
    lightSite.update(bus,63,false,true)
    lightSite.root.updateMatrixWorld(true)
    const frozen=rotor.matrixWorld.clone()
    lightSite.update(bus,64,false,true)
    lightSite.root.updateMatrixWorld(true)
    assert.ok(frozen.equals(rotor.matrixWorld))
  }
  lightSite.dispose()

  assert.ok(existsSync('src/elsewhere/trot.ts'),'Nothing is pulling the park carriages')
  const {stride,trot}=await load('elsewhere/trot')
  assert.ok(stride>1.71&&stride<2.3)
  for(const fore of [true,false]){
    for(let i=0;i<=300;i++){
      const d=stride*i/300
      const pose=trot(d,fore,1)
      const next=trot(d+.00001,fore,1)
      const diagonal=trot(d,!fore,-1)
      const opposite=trot(d,fore,-1)
      const {elbow,knee,ankle,shoe}=pose
      const distance=(p,q)=>Math.hypot(p.y-q.y,p.z-q.z)
      assert.equal(!!shoe.y,!!diagonal.shoe.y,'Lost the diagonal pairs of the trot')
      assert.ok(shoe.y>0||opposite.shoe.y>0,'The gait changed to a four-beat walk')
      if(shoe.y===0&&next.shoe.y===0)assert.ok(Math.abs(next.shoe.z-shoe.z+.00001)<.0000001,'A planted foot slides')
      assert.ok(shoe.y>=0&&shoe.y<.36&&ankle.y-shoe.y>.108)
      const front=fore?.443:.491,back=fore?.448:.469
      assert.ok(Math.abs(distance(knee,ankle)-back)<.00001&&Math.abs(distance(knee,elbow)-front)<.00001,'A joint stretches on the lift')
      assert.ok(distance(next.knee,knee)<.00009,'A knee pops between frames')
      assert.ok(knee.y>ankle.y+.12&&elbow.y>knee.y+.12)
      const repeat=trot(d+stride,fore,1)
      assert.ok(distance(repeat.shoe,shoe)<.00001&&distance(repeat.knee,knee)<.00001)
    }
  }

  assert.ok(existsSync('src/elsewhere/carriage.ts'),'The park drives only carry footsteps')
  const {coaches}=await load('elsewhere/carriage')
  const coachSite=new Site('past',0)
  const fields=meadow()
  let patch=fields.next()
  while(!patch.done)patch=fields.next()
  const floor=patch.value
  for(const _ of coaches(coachSite,floor)){}
  for(const sample of [-2904,-1388,-868,-1889]){
    const bus={x:-4.2,z:sample,yaw:0}
    const active=name=>coachSite.root.getObjectByName(name)
    const coach=active('Park carriages'),horse=active('Harness horses')
    const wheels=active('Oak carriage wheels'),hooves=active('Horse shoes')
    const shadows=active('Carriage shade')
    const matrix=(object,i)=>{
      const m=new T.Matrix4()
      object.getMatrixAt(i,m)
      return m
    }
    const location=(object,i)=>new T.Vector3().setFromMatrixPosition(matrix(object,i))
    let close=0,spinning=0
    for(let t=1;t<150;t+=1.36){
      coachSite.update(bus,t,false,false)
      assert.ok(coach.count>0&&coach.count===horse.count&&coach.count===wheels.count/4&&hooves.count===horse.count*4)
      assert.ok(shadows.count>=horse.count*8,'No distinct contact on a carriage wheel or hoof')
      for(let j=0;j<horse.count;j++){
        const p=location(horse,j),car=location(coach,j)
        if(p.x>-36&&Math.abs(p.z-bus.z)<64)close++
        assert.ok(p.distanceTo(car)>2.92&&p.distanceTo(car)<4.35,'A trace has stretched')
        let min=1
        for(let k=0;k<4;k++){
          const w=matrix(wheels,j*4+k)
          const radius=new T.Vector3().setFromMatrixColumn(w,1).length()
          const x=w.elements[12],z=w.elements[14]
          assert.ok(pathDistance(x,z)<1.12,'A wheel left the carriage road')
          assert.ok(Math.abs(w.elements[13]-floor.at(x,z)-radius)<.051,'A carriage wheel levitates')
          const hoof=location(hooves,j*4+k)
          const up=hoof.y-floor.at(hoof.x,hoof.z)
          assert.ok(up>-.022&&up<.278,'An unplanted hoof')
          min=Math.min(min,up)
        }
        assert.ok(min<.055)
      }
      const old=matrix(wheels,0)
      coachSite.update(bus,t+.04,false,false)
      if(new T.Vector3().setFromMatrixColumn(matrix(wheels,0),1).distanceTo(new T.Vector3().setFromMatrixColumn(old,1))>.06)spinning++
    }
    assert.ok(close>30&&spinning>90,'Most of the carriage trade is out of sight or stationary')
    coachSite.update(bus,88,true,true)
    const still=matrix(hooves,0)
    coachSite.update(bus,113,true,true)
    assert.ok(matrix(hooves,0).equals(still))
  }
  coachSite.dispose()
  floor.g.dispose()

  assert.ok(existsSync('src/elsewhere/roofline.ts'),'A bare wall of towers faces the autumn park')
  const {roofs}=await load('elsewhere/roofline')
  const skyline=roofs()
  const silhouettes=new Set()
  let crowned=0
  for(const [i,b] of skyline.entries()){
    const west=b.x<-255
    const [w,d]=[b.w,b.d]
    if(west)assert.ok(b.x+w*.5<-268,'A western tower crowds the airship turn')
    for(let j=i+1;j<skyline.length;j++){
      const q=skyline[j]
      assert.ok(Math.abs(q.x-b.x)>.5*(w+q.w)||Math.abs(q.z-b.z)>.5*(d+q.d),'Overlapping skyline buildings')
    }
    silhouettes.add(b.style)
    if(b.decks.length>=3){
      crowned++
      assert.ok(b.decks[b.decks.length-1].scale<.62,'A skyline tower rises without setbacks')
    }
  }
  assert.ok(silhouettes.size>=4&&crowned>=37,'Too few shapes in the 1936 skyline')
  for(const z of [-2922,-1940,-1354,-510]){
    const west=skyline.filter(b=>b.x<-255&&Math.abs(b.z-z)<237&&b.decks.length>=3)
    assert.ok(new Set(west.map(b=>b.style)).size>=2,'An anonymous western horizon')
  }

  assert.ok(existsSync('src/elsewhere/vendors.ts'),'No afternoon edition at the park')
  const {newsstandSites}=await load('elsewhere/vendors')
  const stalls=newsstandSites()
  assert.ok(stalls.length>=11)
  for(const p of stalls){
    assert.ok(p.x+.856<=-10.14&&p.x-.57>=-11.76,'A stall overlaps the park wall or the walking path')
    assert.ok(Math.abs(p.y-elevation(p.z)-.17)<.001)
    for(const z of parkEntrances)assert.ok(Math.abs(p.z-z)>6.21,'A stand blocks the gravel walk')
    for(const line of railPiers)assert.ok(Math.abs(p.z-line.z)>line.span+2.3,'A stand sits in a girder')
  }
  for(const z of [-2941,-1389,-2153,-872]){
    assert.equal(new Set(stalls.filter(p=>Math.abs(p.z-z)<444).map(p=>p.kind)).size,2)
  }

  const {stockAt}=await load('elsewhere/windows')
  assert.equal(typeof stockAt,'function','The tailor and camera dealer stock the same display')
  assert.ok(new Set(shops.map(q=>stockAt(q.index))).size>=13)
  assert.notEqual(stockAt(21),stockAt(26))

  const {awningFrame}=await load('elsewhere/fronts')
  assert.equal(typeof awningFrame,'function','The awning has no fitted hanging edge')
  const hem=awningFrame().attributes.position
  for(const q of shops){
    if(!q.canopy)continue
    for(let k=0;k<hem.count;k++){
      assert.ok(q.height*.759+hem.getY(k)-.114>1.964,'The canopy is too low for a tall passenger')
      assert.ok(Math.abs(hem.getX(k))<=.501&&hem.getZ(k)<1.567)
    }
  }

  assert.ok(existsSync('src/elsewhere/goods.ts'),'No outside trade on Madison Avenue')
  const {merchandise,showroom}=await load('elsewhere/goods')
  const walks=merchandise(shops)
  assert.ok(walks.length>=160)
  const kinds=new Map()
  for(const p of walks){
    const {item,shop:q,kind}=p
    if(!kinds.has(kind)){
      const g=showroom(kind).geometry()
      g.computeBoundingBox()
      kinds.set(kind,g.boundingBox.clone())
      g.dispose()
    }
    const box=kinds.get(kind).clone().applyMatrix4(item.matrix)
    const left=q.x<70?.9:155.7,half=q.x<70?7:8
    assert.ok(Math.min(Math.abs(left-box.min.x),Math.abs(left-box.max.x))>half+4.04,'A display blocks a live street post')
    const low=box.min.z-q.z,high=box.max.z-q.z
    assert.ok((low>q.width*.135||high<-q.width*.135)&&Math.max(Math.abs(low),Math.abs(high))<q.width*.493,'An outside display blocks its entrance or a neighbouring store')
    const e=item.matrix.elements
    assert.ok(Math.abs(e[13]-elevation(e[14])-.17)<.013)
  }
  assert.ok(kinds.size>=5&&walks.filter(r=>r.kind==='cycle').length>=29,'Too little variation in the street markets')

  const {pin}=await load('elsewhere/props')
  const {canopyDepth}=await load('elsewhere/masonry')
  assert.equal(typeof canopyDepth,'function','A tree can grow through a hotel porch or cinema marquee')
  for(const p of parcels.filter(p=>p.side<=3)){
    const radius=p.kind==='theatre'?5.27:2.34
    const x=p.front+(p.side===2?3.03:-3.11)
    const scale=canopyDepth(p,[pin(x,p.y,p.z+radius-.15)],radius)
    assert.ok(scale*4.19<Math.abs(x-p.front)-.48&&scale>.41)
    assert.equal(canopyDepth(p,[pin(x,p.y,p.z+radius+2.3)],radius),1)
    assert.equal(canopyDepth(p,[pin(x+32,p.y,p.z)],radius),1)
  }

  const {axles}=await load('elsewhere/viaduct')
  assert.equal(typeof axles,'function','Crosstown trains are skating off their rails')
  for(const line of trestles){
    const at=railTraffic(line,4.87),after=railTraffic(line,4.879)
    for(const car of at){
      const next=after.find(q=>q.index===car.index&&q.dir===car.dir&&Math.abs(q.x-car.x)<1)
      if(!next)continue
      const a=axles(car),b=axles(next)
      assert.equal(a.length,4,'An axle missing from a train')
      for(const [k,m] of a.entries()){
        const r=m.elements[13]-line.head
        assert.ok(r>.301&&r<.414)
        const relative=new T.Vector3().setFromMatrixColumn(m,0)
        const moved=relative.angleTo(new T.Vector3().setFromMatrixColumn(b[k],0))
        assert.ok(Math.abs(moved*r-Math.abs(next.x-car.x))<1e-6,'An axle slips on the rail')
        for(const s of [-1,1]){
          const seat=new T.Vector3(0,0,s*.72).applyMatrix4(m)
          assert.ok(Math.abs(Math.abs(seat.z-car.z)-.72)<1e-6,'A wheel misses its rail')
          assert.ok(Math.abs(seat.x-car.x)>2.7&&Math.abs(seat.x-car.x)<4.7)
        }
      }
    }
  }

  assert.ok(existsSync('src/elsewhere/doves.ts'),'Only the driver notices the bus approaching the park')
  const {flocks,where,flightSeconds,doves}=await load('elsewhere/doves')
  const treePosts=parkEntrances.map(z=>pin(-8.58,elevation(z)+.17,z))
  const birds=flocks(treePosts)
  assert.ok(birds.length>=12)
  for(const {gate,members} of birds){
    assert.ok(members.length>=7)
    assert.ok(Math.max(...members.map(q=>q.delay))-Math.min(...members.map(q=>q.delay))>.17,'The whole flock launches in lockstep')
    const headings=members.map(q=>Math.sin(where(q,-1).yaw))
    assert.ok(Math.max(...headings)-Math.min(...headings)>1.07,'Every bird faces the same way')
    for(const q of members){
      const start=where(q,-.2),end=where(q,flightSeconds+1.9)
      assert.ok(start.x<-7.15&&start.x>-11.4&&Math.abs(start.z-gate)<2.3)
      assert.ok(Math.hypot(start.x+8.58,start.z-gate)>.91,'A bird stands on the tree grille')
      assert.ok(start.x===end.x&&start.z===end.z&&start.y===end.y)
      assert.ok(Math.abs(start.y-elevation(start.z)-.17)<.001)
    }
    const close=greenery.filter(tree=>tree.x>-44&&Math.abs(tree.z-gate)<37)
    for(let t=.01;t<=flightSeconds+1.3;t+=.034){
      const last=[]
      for(const q of members){
        const a=where(q,t),b=where(q,t+.001)
        const speed=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)*1000
        assert.ok(speed<22.1,'Startled birds exceed their flight speed')
        assert.ok(a.y>elevation(a.z)+.161&&a.x<-7.15,'A bird enters the bus lane or clips through the ground')
        if(t-q.delay>3&&t-q.delay<flightSeconds-3)assert.ok(a.y-elevation(a.z)>13.51)
        if(t-q.delay>.49&&t-q.delay<flightSeconds-.56){
          assert.ok(speed>3.6)
          assert.ok(Math.abs(Math.atan2(Math.sin(a.yaw-b.yaw),Math.cos(a.yaw-b.yaw)))<.013,'An abrupt yaw over the park')
          assert.ok(Math.sin(a.yaw)*(b.x-a.x)+Math.cos(a.yaw)*(b.z-a.z)>0,'A pigeon flies backwards')
        }
        for(const tree of close){
          if(tree.y+tree.size*8.31>a.y)assert.ok(Math.hypot(a.x-tree.x,a.z-tree.z)>tree.size*2.91,'The flock clips a tree')
        }
        for(const v of last)assert.ok(Math.hypot(v.x-a.x,v.z-a.z,v.y-a.y)>.31,'Pigeons overlap in flight')
        last.push(a)
      }
    }
  }
  {
    const birdLife=new Site('past',0)
    doves(birdLife,treePosts)
    const flock=birdLife.root.getObjectByName('Rock doves')
    const wing=birdLife.root.getObjectByName('Banded secondaries')
    const feathers=birdLife.root.getObjectByName('Primary feathers')
    const gate=birds[0].gate
    const update=(z,t,still=false)=>{
      birdLife.update({x:-4,z:gate-z,yaw:0},t,false,still)
      return [flock,wing,feathers].map(o=>{
        const m=new T.Matrix4()
        o.getMatrixAt(0,m)
        return m
      })
    }
    const away=update(53,17),warn=update(16,22),aloft=update(12,23),flap=update(10,23.041)
    assert.ok(flock.count>=7&&wing.count===flock.count*2&&feathers.count===wing.count)
    assert.ok(Math.abs(away[0].elements[13]-warn[0].elements[13])<.15)
    assert.ok(aloft[0].elements[13]-warn[0].elements[13]>3,'The birds ignore the approaching bus')
    for(const k of [1,2])assert.ok(Math.abs(flap[k].elements[1]-aloft[k].elements[1])>.021)
    const one=update(9,31,true),two=update(5,36,true)
    for(const k of [0,1,2])assert.ok(one[k].equals(two[k]),'Birds ignore reduced motion')
    birdLife.dispose()
  }

  assert.ok(existsSync('src/elsewhere/posters.ts'),'The gallery and cinema side streets are blank')
  const {posters}=await load('elsewhere/posters')
  const advertisements=posters(parcels)
  const issues=new Set()
  for(const a of advertisements){
    const {index,sign,plot:p,width,height,at}=a
    const e=at.matrix.elements
    issues.add(index)
    assert.ok(p.kind==='gallery'||p.kind==='theatre')
    assert.ok(Math.abs(e[12]-p.x)+width*.5<p.depth*.5-.72&&width>=8.3)
    assert.ok(e[13]-.5*height>elevation(e[14])+.41)
    assert.ok(e[13]+.5*height<p.y+6.31)
    assert.ok(Math.abs((e[14]-p.z)*sign-p.width*.5)<.14,'A poster is detached from a stone facade')
    assert.ok(e[10]*sign>.99,'A bill faces into the wall')
    for(const shop of shops)assert.ok(Math.hypot(e[12]-shop.x,e[14]-shop.z)>width*.51,'An exhibition buries a shop door')
  }
  assert.equal(issues.size,15,'An exhibition or picture is missing')
  assert.equal(advertisements.length,23,'Missing avenue approaches')

  assert.ok(existsSync('src/elsewhere/timetable.ts'),'No scheduled calls on the aerial railway')
  const {timetable}=await load('elsewhere/timetable')
  const clock=timetable(ringLength,posts())
  assert.ok(clock.visits.length===14&&clock.period>620&&clock.period<777)
  let nearest=Infinity,fastest=0,peak=0
  for(const [i,station] of clock.visits.entries()){
    assert.equal(station.index,i)
    const begin=clock.at(0,station.arrival)
    const end=clock.at(0,station.arrival+clock.dwell)
    const approach=clock.at(0,station.arrival-.01)
    const unload=clock.at(0,station.arrival+2)
    assert.equal(begin.distance,station.distance)
    assert.ok(Math.abs(begin.distance-approach.distance)<.001)
    assert.equal(begin.speed,0)
    assert.ok(begin.open===0&&approach.open===0&&end.open===0&&unload.open===1)
    assert.equal(unload.station,station)
    assert.ok(unload.speed===0)
    const gap=clock.visits[(i+1)%clock.visits.length].distance-station.distance
    assert.ok((gap+ringLength)%ringLength>clock.ramp*clock.cruise)
    assert.ok(station.side===(i<7?1:3),'Station on the wrong avenue')
  }
  const observed=new Set()
  for(let t=-9;t<clock.period*1.03;t+=.033){
    const first=clock.at(0,t),next=clock.at(1,t),tick=clock.at(0,t+.011)
    const pace=((tick.distance-first.distance+ringLength)%ringLength)/.011
    const speed=(first.speed+tick.speed)*.5
    assert.ok(Math.abs(pace-speed)<.001,'The aerial tram jumps at a timetable boundary')
    peak=Math.max(peak,Math.abs(first.speed-tick.speed)/.011)
    nearest=Math.min(nearest,(next.distance-first.distance+ringLength)%ringLength)
    fastest=Math.max(fastest,speed)
    if(first.open>.001){
      observed.add(first.station.index)
      assert.equal(first.speed,0,'Doors open on a moving tram')
    }
  }
  assert.equal(observed.size,14)
  assert.ok(nearest>96&&nearest<172,'Trams bunch at a berth')
  assert.ok(fastest>18.9&&peak<1.58&&peak>1.11,'Unconvincing acceleration')

  const {railSchedule,platforms}=await load('elsewhere/guideway')
  assert.ok(railSchedule&&platforms,'The timetable is disconnected from the guide beam')
  assert.equal(platforms.length,14)
  for(const berth of platforms){
    const p=berth.visit
    for(let d=-18.3;d<=18.4;d+=.217){
      const point=guide(p.distance+d)
      const lap=guide(p.distance+d+ringLength)
      assert.ok(Math.abs(lap.x-point.x)+Math.abs(lap.y-point.y)+Math.abs(lap.z-point.z)<.0001,'A later lap misses the station')
      assert.ok(Math.abs(point.x-berth.x)<.003&&Math.abs(point.y-berth.y)<.003)
      assert.ok(Math.abs(point.pitch)+Math.abs(point.roll)+Math.abs(Math.sin(point.yaw))<.001,
        'A tram cannot open its doors on a bend or gradient')
    }
    for(const set of [0,1,19]){
      const t=p.arrival+clock.period-set*clock.headway+2.16
      for(const body of [-1,0,1]){
        const at=car(set,body,t)
        assert.ok(Math.hypot(at.x-berth.x,at.y-berth.y)<.002)
        assert.ok(Math.abs(at.z-p.z-body*9.98*(p.side===1?1:-1))<.003)
        assert.ok(Math.abs(at.z-car(set,body,t+1).z)<.003,'A tram drifts down the platform')
      }
    }
  }

  assert.ok(existsSync('src/elsewhere/interchange.ts'),'No connection between the street and the suspended trains')
  const {stations:platformStops,elevator,stationTime,doorOffsets}=await load('elsewhere/interchange')
  assert.equal(platformStops.length,platforms.length)
  const routeLabels=new Set()
  for(const station of platformStops){
    const {x,y,z,visit,west,east,shaft,ground,walk,entry}=station
    routeLabels.add(station.name)
    assert.ok(west>x+1.68&&west<x+1.83&&east-west>4&&east<shaft-2.42)
    assert.ok(y-walk>3.41&&y-walk<3.55&&walk-elevation(z)>14.48)
    const axis=visit.side===1?.9:155.7
    assert.ok(shaft-.657-axis>(visit.side===1?7:8)+4.04,'The lift crowds a boarding zone')
    const building=district.find(p=>p.block===visit.block&&p.side===visit.side)
    assert.ok(Math.abs(building.z-z)<.002&&building.x-building.rx>shaft+.67)
    for(const unit of rooms.filter(q=>q.tower===building&&Math.abs(q.yaw)>.14&&Math.abs(q.yaw)<3)){
      assert.ok(Math.abs(unit.z-z)>unit.w*.5+4.17,'The lift opens inside a shop')
    }
    assert.equal(entry.length,6)
    for(const end of [-1,0,1])for(const door of doorOffsets(end!==0)){
      const s=visit.arrival+1.52
      const center=car(0,end,s)
      const face=Math.sign(Math.cos(center.yaw))*(end<0?-1:1)
      const opening=center.z-z+face*door
      assert.ok(entry.some(p=>Math.abs(p-opening)<.022),'The wrong side opens at the station')
    }
    const first=visit.arrival
    for(let t=first-1;t<first+clock.period;t+=.084){
      const step=stationTime(station,t)
      const carNow=clock.at(step.set,t)
      assert.ok(Math.abs(step.open-(carNow.station?.index===visit.index?carNow.open:0))<.001,
        'Platform lights show a boarding time for the wrong train')
      assert.ok(step.until>=0&&step.until<=29)
      for(const sign of [-1,1]){
        const a=elevator(station,sign,t),b=elevator(station,sign,t+.02)
        assert.ok(a.y>=ground-.001&&a.y<=walk+.001&&Math.abs(a.y-b.y)<.083)
        if(a.open>0)assert.ok(a.y===ground||a.y===walk,'A lift opens between floors')
        if(sign<0&&step.open>.43)assert.ok(a.open>.39&&Math.abs(a.y-walk)<.001,
          'The up lift misses the waiting train')
      }
    }
  }
  assert.equal(routeLabels.size,platformStops.length)

  assert.ok(existsSync('src/elsewhere/platform.ts'),'Aerial timetable but no platform')
  const {landingDeck,footbridge}=await load('elsewhere/platform')
  const slab=new T.Mesh(landingDeck().frame.geometry(),new T.MeshBasicMaterial({side:T.DoubleSide}))
  const link=new T.Mesh(footbridge().frame.geometry(),slab.material)
  ray.ray.direction.set(0,-1,0)
  // The slab is shared. Check its full width at one stop and both
  // seams of every span. Span lengths follow the tracks and all differ.
  for(const q of platformStops){
    slab.position.set(q.x,q.walk,q.z)
    slab.updateMatrixWorld()
    link.position.set(q.east,q.walk,q.z)
    link.scale.set(q.shaft-.661-q.east,1,1)
    link.updateMatrixWorld()
    if(q===platformStops[0])for(const dz of q.entry){
      for(let x=q.west+.046;x<q.east-.21;x+=.169){
        ray.ray.origin.set(x,q.walk+.7,q.z+dz)
        const p=ray.intersectObject(slab,false)[0]
        assert.ok(p&&Math.abs(p.point.y-q.walk)<.073,'A sky doorway has no boarding surface')
      }
    }
    const foot=q.shaft-.683
    for(const x of [q.east-.17,q.east-.01,q.east+.01,(q.east+foot)*.5,foot]){
      for(const dz of [-2.23,-.7,1.4,2.24]){
        ray.ray.origin.set(x,q.walk+.61,q.z+dz)
        const p=ray.intersectObjects([slab,link],false)[0]
        assert.ok(p&&Math.abs(p.point.y-q.walk)<.071,'Transfer from tram to lift is interrupted')
      }
    }
  }
  slab.geometry.dispose()
  link.geometry.dispose()
  slab.material.dispose()

  assert.ok(existsSync('src/elsewhere/courier.ts'),'No sliding doors on the Canopy trams')
  const {cabinet,pair,coachFace}=await load('elsewhere/courier')
  for(const lead of [true,false]){
    const shell=cabinet(lead)
    const coach=new T.Mesh(shell.body.geometry(),new T.MeshBasicMaterial({side:T.DoubleSide}))
    coach.updateMatrixWorld()
    for(const sign of [-1,1]){
      ray.ray.direction.set(-sign,0,0)
      for(const z of doorOffsets(lead))for(const dz of [-.641,0,.641]){
        for(const h of [.23,.98,1.44,1.99]){
          ray.ray.origin.set(sign*2,h-3.473,z+dz)
          const p=ray.intersectObject(coach,false)[0]
          assert.ok(!p||p.distance>1.31,'The side skin blocks an open tram doorway')
        }
        ray.ray.origin.set(sign*2,.02-3.473,z+dz)
        ray.ray.direction.set(0,-1,0)
        ray.ray.origin.x=sign*1.467
        const floor=ray.intersectObject(coach,false)[0]
        assert.ok(floor&&Math.abs(floor.point.y+3.473)<.009,'No floor at an entrance')
        ray.ray.direction.set(-sign,0,0)
      }
    }
    coach.geometry.dispose()
    coach.material.dispose()
  }
  for(let i=0;i<3;i++)for(let dir of [-1,1]){
    assert.equal(coachFace(i-1,dir===1?0:Math.PI),dir*(i===0?-1:1),'Wrong side prepared for passengers')
  }
  for(let k=0;k<=100;k++){
    const [inner,outer]=pair(k*.01)
    assert.ok(inner>=.18&&outer>inner-.001&&outer+.192<1.347,'Tram doors collide at an articulation')
    if(k===0)assert.ok(inner-.195<.002&&outer-inner<.39&&outer+.195>=.735)
    if(k===100)assert.ok(inner-.19>.719,'A folded door blocks a wheelchair')
    if(k>0)assert.ok(pair((k-1)*.01)[0]<inner,'A tram door reverses during travel')
  }

  assert.ok(existsSync('src/elsewhere/transfer.ts'),'Nobody uses the glazed lifts')
  const {changingTrains,gait}=await load('elsewhere/transfer')
  for(const q of platformStops){
    const epoch=q.visit.arrival
    const distance=q.shaft-q.x
    const path=new Map()
    const crossed=new Set()
    for(let i=-1;i<1250;i++){
      const t=epoch+i*.05
      const moving=changingTrains(q,t)
      const {open}=stationTime(q,t)
      for(const p of moving){
        const x=p.x-q.x,z=p.z-q.z
        assert.ok(x>.661&&x<=distance+.19&&Math.abs(z)<=3.704,'A transfer misses the deck')
        if(x>distance-.46){
          const ride=elevator(q,Math.sign(z),t)
          assert.ok(Math.abs(p.y-ride.y)<.03,'Someone floats inside a lift')
        }else assert.ok(Math.abs(p.y-q.walk)<.003,'Someone walks above the transfer corridor')
        if(Math.abs(x-1.728)<.291){
          assert.ok(Math.abs(Math.abs(z)-3.632)<.021&&open>.82,'A rider walks through a closed train door')
          crossed.add(z>0?'in':'out')
        }
        if(Math.abs(x-(distance-.562))<.279){
          const {open,y}=elevator(q,Math.sign(z),t)
          assert.ok(Math.abs(Math.abs(z)-1.99)<.037&&open>.82&&Math.abs(y-q.walk)<.01,
            'A rider walks through a closed lift gate')
          crossed.add(z<0?'down':'up')
        }
        if(x>=6.121)assert.ok(Math.abs(z)<3.404,'A rider clips a truss')
        const last=path.get(p.id)
        if(last){
          assert.ok(Math.hypot(last.x-p.x,last.z-p.z)<.108&&Math.abs(last.y-p.y)<.218,
            'A rider jumps discontinuously between floors')
          assert.equal(last.style,p.style)
        }
        for(const foot of [-1,1]){
          const pose=gait(p,foot)
          assert.ok(Math.abs(.445*(Math.cos(pose.upper)+Math.cos(pose.lower))-(pose.hip-pose.heel))<.002,
            'A knee misses the ankle')
          assert.ok(pose.heel>=.079&&pose.heel<.235)
        }
      }
      path.clear()
      for(const p of moving)path.set(p.id,p)
    }
    assert.equal(crossed.size,4,'A Skyway boarding deck is deserted')
  }

  assert.ok(existsSync('src/elsewhere/mosaic.ts'),'Canopy trees come straight out of unbroken paving')
  const {grilles,chevrons}=await load('elsewhere/mosaic')
  const {latitude}=await load('manhattan/line')
  const samples=[]
  for(const road of [.9,155.7])for(const side of [-1,1])for(let i=58;i<=96;i++){
    const z=latitude(i)+23
    for(const depth of [.69,1.31,2.78]){
      const x=road+side*((road===.9?7:8)+depth)
      samples.push(pin(x,elevation(z)+.17,z,i*.481,1))
    }
  }
  const guards=grilles(samples)
  assert.equal(guards.length,samples.length)
  for(let i=0;i<samples.length;i++){
    const ring=guards[i].matrix
    const from=samples[i].matrix.elements
    const center=new T.Vector3().setFromMatrixPosition(ring)
    assert.ok(Math.abs(center.x-from[12])<.001&&Math.abs(center.z-from[14])<.001)
    for(let k=0;k<24;k++){
      const radius=k*Math.PI/12
      const p=new T.Vector3(Math.sin(radius),0,Math.cos(radius)).applyMatrix4(ring)
      assert.ok(Math.abs(p.y-elevation(p.z)-.17)<.041,'A tree grille stands above the ground')
      assert.ok(Math.abs(p.x-.9)>7.16&&Math.abs(p.x-155.7)>8.16,'A grille covers a dropped curb')
    }
  }
  const footways=chevrons()
  assert.equal(footways.length,14)
  for(const [i,row] of footways.entries()){
    const q=platformStops[i]
    assert.ok(row.length>=5)
    for(const {x,y,z,yaw} of row){
      assert.ok(Math.abs(elevation(z)+.17-y)<.051)
      assert.ok(x>q.x&&x<q.shaft-.71)
      assert.ok(Math.abs(z-q.z)<27.5)
      assert.ok((q.z-z)*Math.cos(yaw)>0,'Directions point away from the lift')
    }
  }

  assert.ok(existsSync('src/elsewhere/botany.ts'),'The water gardens are a bare lawn')
  const {beds,sprigs}=await load('elsewhere/botany')
  const herbarium=beds()
  assert.ok(herbarium.length>2510&&herbarium.length<8500)
  const speciesSeen=new Set()
  for(let i=0;i<herbarium.length;i++){
    const {x,y,z,w,d,tile}=herbarium[i]
    if(i%47===0)speciesSeen.add(tile)
    assert.ok(w>.16&&d>1.2&&w<2.67&&d<3.7,'A patch has a broken footprint')
    assert.ok(x+w*.5< -17.42,'Flowers spill onto a paved walk')
    assert.ok(reservoirs.some(q=>q.lo+2.2<z-d*.5&&q.hi-2.2>z+d*.5),'A planter blocks a lock crossing')
    for(const span of [-.5,0,.5]){
      assert.ok(x-w*.5>nearBank(z+d*span)+.79,'A flower bed has roots in the water')
    }
    if(i%193!==1)continue
    ray.ray.origin.set(x,80,z)
    ray.ray.direction.set(0,-1,0)
    const foot=ray.intersectObject(edges,false)[0]
    assert.ok(foot&&Math.abs(foot.point.y-y)<.058,'A patch floats above a sloping bank')
  }
  assert.ok(speciesSeen.size>10,'Identical planting all along Fifth')
  const blossoms=sprigs(herbarium)
  const hues=new Set(blossoms.map(q=>q.hue))
  assert.ok(blossoms.length>872&&hues.size>=5)
  for(const q of blossoms){
    assert.ok(q.x< -17.37&&q.x>nearBank(q.z)+.74)
    assert.ok(Math.abs(elevation(q.z)+.29-q.y)<.07)
  }

  const {wild}=await load('elsewhere/blossoms')
  assert.equal(typeof wild,'function','A close flower bed is still a sheet of paper')
  const grassPatch=wild()
  const grassPoints=grassPatch.attributes.position,grassN=grassPatch.attributes.normal
  let shoots=0,tips=0
  const roots=new Set()
  for(let j=0;j<grassPoints.count;j++){
    assert.ok(Number.isFinite(grassN.getX(j)))
    if(grassPoints.getY(j)<0){
      shoots++
      roots.add(Math.round(grassPoints.getX(j)*116)+','+Math.round(grassPoints.getZ(j)*116))
    }
    if(grassPoints.getY(j)>.42)tips++
  }
  assert.ok(shoots>=368&&tips>83&&roots.size>=286,'Grass blades remain in a straight row')
  const florets=grassPatch.attributes.floret
  assert.ok(florets&&Array.from(florets.array).filter(k=>k>0).length>=170,'The closer grasses lose their flowers')
  assert.ok(grassPatch.index.count<2820,'The close grass is too heavy for every frame')
  grassPatch.dispose()

  assert.ok(existsSync('src/elsewhere/skyports.ts'),'No flying cab ever lands')
  const {skyports,pilot,deckHeight}=await load('elsewhere/skyports')
  const timetable2316=skyports(district)
  assert.equal(timetable2316.length,flightPlan.length)
  const docks2316=timetable2316.filter(q=>q.port)
  assert.ok(docks2316.length>=6)
  assert.equal(new Set(docks2316.map(q=>q.port.name)).size,docks2316.length)
  for(const line of docks2316){
    const dock=line.port
    assert.ok(dock.x+7<nearBank(dock.z)&&dock.x> -44,'Wings above a public walkway')
    assert.ok(dock.y-elevation(dock.z)>.24&&dock.y-elevation(dock.z)<2.1)
    assert.ok(reservoirs.some(q=>q.lo+12<dock.z&&q.hi-12>dock.z&&q.level===dock.level))
    for(const q of lilies)assert.ok(Math.hypot(q.x-dock.x,q.z-dock.z)-q.r>10,'A pad obstructs an orchard')
    let previous=pilot(line,0,-.05)
    let resting=0,north=false,south=false
    const headway=line.period/line.count
    for(let i=0;i<=Math.ceil(line.period*20);i++){
      const t=i*.05
      const p=pilot(line,0,t),next=pilot(line,1,t),again=pilot(line,0,t+headway)
      assert.ok(Math.hypot(p.x-previous.x,p.y-previous.y,p.z-previous.z)<.738,'A touchdown skips position')
      assert.ok(Math.cos(previous.yaw-p.yaw)>.993&&Math.abs(previous.roll-p.roll)<.071&&Math.abs(previous.pitch-p.pitch)<.039)
      assert.ok(Math.abs(p.y-previous.y)<.281,'The air taxi falls too steeply')
      assert.ok(Math.hypot(next.x-p.x,next.y-p.y,next.z-p.z)>8.1,'Two flights land together')
      assert.ok(Math.hypot(next.x-again.x,next.y-again.y,next.z-again.z)<.016)
      if(p.x> -17.1)assert.ok(p.y-elevation(p.z)>25.1,'A taxi drops into the elevated line')
      if(p.y-elevation(p.z)<12)assert.ok(p.x<nearBank(p.z)-5.9,'A landing clips a tree top')
      if(Math.abs(p.x)<2.2){
        if(p.z>dock.z)south=true
        else north=true
      }
      if(p.rest){
        resting++
        assert.ok(Math.hypot(p.x-dock.x,p.z-dock.z)<.002&&Math.abs(p.y-dock.y-deckHeight)<.001)
        assert.ok(Math.abs(p.pitch)+Math.abs(p.roll)+p.speed<.003,'A taxi moves while docked')
      }
      assert.ok(Math.abs(p.thrust-previous.thrust)<.091,'A rotor stops in flight')
      previous=p
    }
    assert.ok(resting>102&&north&&south,'A flying cab misses its circuit or skips its berth')
  }

  const {corridors,passage,rotorSpeed}=await load('elsewhere/skyports')
  assert.ok(corridors&&corridors.length===7,'Water Garden skyports have no approaches')
  for(const line of docks2316){
    const dock=line.port
    const walk=passage(dock)
    assert.ok(walk.from<walk.to&&walk.to===-17.216&&walk.length>6)
    assert.ok(Math.abs(Math.tan(walk.pitch))<.143,'A skyport bridge is too steep to walk')
    assert.ok(Math.abs(walk.z-dock.z)>5.4&&Math.abs(walk.y-elevation(walk.z)-.29)<.024)
    for(const bed of herbarium)assert.ok(Math.abs(bed.z-walk.z)>bed.d*.5+1.476,'Plants grow through a ramp')
    for(const post of posts())assert.ok(Math.hypot(post.x-walk.to,post.z-walk.z)>2.937)
    for(const boundary of reservoirs){
      if(walk.z<=boundary.lo||walk.z>=boundary.hi)continue
      const fence=edgeRail(boundary.lo,boundary.hi)
      assert.ok(fence.every(q=>Math.abs(q.z-walk.z)>1.48),'Garden railing blocks access to the skyport')
      assert.ok(fence.some(q=>q.gap&&Math.abs(q.z-walk.z)<2.23),'No passage through the railing')
    }
    for(let seconds=-line.period;seconds<line.period*2;seconds+=.0731){
      const a=pilot(line,0,seconds),b=pilot(line,0,seconds+.001)
      const velocity=(b.rotation-a.rotation)/.001
      assert.ok(Math.abs(velocity/rotorSpeed-a.thrust)<.0021,'A fan changes speed at a loop seam')
      if(a.open>0)assert.ok(a.rest&&a.extension===1,'The cabin unseals in flight')
    }
    assert.ok(pilot(line,0,3-line.offset).open>.985)
  }

  const {tender,armLength}=await load('elsewhere/skyports')
  assert.equal(typeof tender,'function','Nobody services the Water Garden landings')
  for(const line of docks2316){
    const gap=line.period/line.count
    let last=tender(line,-line.offset-.05)
    let visits=0,home=false
    for(let i=0;i<gap*40;i++){
      const t=i*.05-line.offset
      const cart=tender(line,t)
      const aircraft=pilot(line,Math.floor((i*.05)%line.period/gap)*-1,t)
      const {x,z,side,rise,depth,link}=cart
      assert.ok(Math.hypot(x-last.x,z-last.z)<.131,'The service trolley lurches across the deck')
      assert.ok(Math.cos(last.yaw-cart.yaw)>.986)
      assert.ok(Math.abs(Math.hypot(rise,side)-armLength)<.002,'The scissor link stretches')
      assert.ok(Math.hypot(x-4.228,z-4.32)>.549,'A trolley catches a post')
      assert.ok(z<6.134&&z>-.27&&x<4.18&&x> -1.2)
      if(depth>2.08){
        assert.ok(aircraft.open>.88&&aircraft.rest&&Math.abs(z)<.001,'A robot reaches through a closed cabin')
        if(link>.98){
          assert.ok(x-.169-depth<1.044&&x-.169-depth>.917)
          visits++
        }
      }
      if(x<-.4&&z>5.23)home=true
      last=cart
    }
    assert.ok(visits>43&&home,'A dock assistant misses the cab or the charging bay')
  }

  assert.ok(existsSync('src/elsewhere/wastes.ts'),'The red moon has no sand between the outposts')
  {
    const {erode}=await load('elsewhere/wastes')
    const build=erode(mines)
    let stage=build.next(),work=0
    while(!stage.done){work++;stage=build.next()}
    assert.ok(work>=9,'All the dunes are generated in one frame')
    const {grid,nx,height}=stage.value
    const p=grid.attributes.position
    assert.ok(p.count/nx>580&&p.count<205000&&grid.index.count===6*(nx-1)*(p.count/nx-1))
    const surface=new T.Mesh(grid,new T.MeshBasicMaterial())
    const probe=new T.Raycaster()
    probe.ray.direction.set(0,-1,0)
    const crest=[0,0,0]
    for(const [i,[z,w]] of sideStreets.entries()){
      for(let x=-10;x<250;x+=2.17){
        for(const dz of [0,-w*.5-3.74,w*.5+3.74]){
          assert.ok(height(x,z+dz)<elevation(z+dz)-.08,'A sand sheet covers a cross street')
        }
      }
      if(i===0)continue
      const center=(z+sideStreets[i-1][0])*.5
      const x=-62+41*Math.sin(i*.67)
      probe.ray.origin.set(x,62,center)
      const peak=probe.intersectObject(surface,false)[0]
      assert.ok(peak&&Math.abs(peak.point.y-height(x,center))<.0002,'The sand contact model disagrees with its mesh')
      for(const [j,[left,right]] of [[-87,-16],[14,139],[173,235]].entries()){
        let high=-100,low=100
        for(let x=left;x<=right;x+=2.5){
          const y=height(x,center)-elevation(center)
          high=Math.max(high,y)
          low=Math.min(low,y)
        }
        if(high-low>(j===0?1.82:.84))crest[j]++
      }
    }
    assert.ok(crest.every(k=>k>29),'A long section of the route has no rolling dunes '+crest)
    for(let z=-3086;z<166;z+=1.76){
      for(const x of [-10.18,.9,12.35,143.39,155.7,167.91]){
        assert.ok(height(x,z)<elevation(z)-.08,'The desert enters a live lane or platform')
      }
    }
    for(const q of mines)for(let k=0;k<11;k++){
      const x=q.x+q.size*7.95*Math.sin(k*.57)
      const z=q.z+q.size*7.95*Math.cos(k*.57)
      assert.ok(height(x,z)<elevation(z)+(q.x<0?-.368:.13),'A graded foundation was overtaken by shifting dunes')
    }

    assert.ok(existsSync('src/elsewhere/buttes.ts'),'Every pinnacle repeats a single distant silhouette')
    const {escarpments,tableRock}=await load('elsewhere/buttes')
    const stacks=escarpments(stage.value)
    assert.ok(stacks.length>395)
    const types=new Set(stacks.map(q=>q.style))
    assert.ok(types.size>=8)
    for(const id of types){
      const near=tableRock(id,true),far=tableRock(id,false)
      const p=near.attributes.position,q=far.attributes.position
      assert.equal(p.count,48*29)
      assert.equal(q.count,24*15)
      let span=0
      for(let j=0;j<p.count;j++){
        const r=Math.hypot(p.getX(j),p.getZ(j))
        if(p.getY(j)>.192&&p.getY(j)<.812)span=Math.max(span,r)
        assert.ok(Number.isFinite(r)&&r<1.38&&p.getY(j)<1.141,'Column escaped its landing zone')
      }
      assert.ok(span>.193,'A column is too thin to support its crown')
      for(let j=0;j<q.count;j++){
        const k=Math.floor(j/24)*96+(j%24)*2
        for(const read of ['getX','getY','getZ'])assert.ok(Math.abs(p[read](k)-q[read](j))<.0001,
          'A distant mesa changes shape in the foreground')
      }
      near.dispose()
      far.dispose()
    }
    for(const {x,y,z,r,h} of stacks){
      const occupied=x+1.38*r>-145&&x-1.38*r<301
      if(occupied)assert.ok(y+1.141*h<113.1,'Freight route meets a mesa')
      assert.ok(y-.57*h<height(x,z),'A mesa hangs above its base')
      if(z< -3123||z>203)continue
      for(const lane of [.9,155.7])assert.ok(Math.abs(x-lane)-1.38*r>13.47,'A buttress is over a sidewalk')
    }

    assert.ok(existsSync('src/elsewhere/rover.ts'),'The survey stations are silent between flights')
    const {surveys,calibrate,patrol,wheelRadius,trackWidth,axleGap,roadHeight,sampleSeconds}=await load('elsewhere/rover')
    const jobs=surveys()
    assert.ok(jobs.length>=15)
    let both=0
    for(const q of jobs){
      const mark=calibrate(q,stage.value)
      const t0=q.duration-q.offset
      const initial=patrol(mark,t0),stopped=patrol(mark,t0+sampleSeconds-.05)
      assert.ok(Math.abs(initial.x-q.home)<.001&&Math.abs(initial.z-q.z)<.001)
      assert.ok(Math.hypot(stopped.x-initial.x,stopped.z-initial.z)<.001&&stopped.speed===0)
      const finish=patrol(mark,2*q.duration-q.offset)
      assert.ok(Math.abs(finish.speed)<.001&&Math.abs(Math.cos(finish.yaw-initial.yaw)-1)<.001)
      const close=q.home<0?.9:155.7
      both|=close===.9?1:2
      let last=initial,flex=0,contact=0
      for(let t=.157;t<q.duration+.2;t+=.157){
        const v=patrol(mark,t0+t)
        const moved=Math.hypot(v.x-last.x,v.z-last.z)/.157
        assert.ok(moved<6.24&&Math.abs(v.speed-last.speed)<.42,'A survey rover jumps between dunes')
        assert.ok(Math.abs(v.x-close)>14.41)
        assert.ok(Math.abs(v.pitch)<.79&&Math.abs(v.roll)<.83,'A rover would capsize')
        assert.ok(sideStreets.every(([z,w])=>Math.abs(v.z-z)>w*.5+4.54))
        for(const ore of mines){
          if(Math.abs(v.z-ore.z)>24)continue
          assert.ok(Math.hypot(v.x-ore.x,v.z-ore.z)>9*ore.size+2.42,'A rover crosses an outpost')
        }
        for(const span of archedPasses){
          if(Math.abs(span.z-v.z)>31)continue
          assert.ok(Math.abs(span.x-v.x)>59,'Rover enters an arch foundation')
        }
        for(const stack of stacks){
          if(Math.abs(stack.z-v.z)>1.38*stack.r+2.81)continue
          assert.ok(Math.hypot(v.x-stack.x,v.z-stack.z)>1.38*stack.r+2.71,'Rover intersects an outcrop')
        }
        assert.equal(v.wheels.length,6)
        for(const [j,w] of v.wheels.entries()){
          const old=last.wheels[j]
          const path=Math.hypot(w.x-old.x,w.y-old.y,w.z-old.z)
          const roll=(w.angle-old.angle)*wheelRadius
          assert.ok(roll>=-.0001&&Math.abs(path-roll)<.096,'Wheel speed disagrees with the sand track')
          assert.ok(Math.abs(w.yaw-v.yaw)<.34)
          const dx=Math.sin(w.yaw),dz=Math.cos(w.yaw)
          let best=100
          for(let k=-5;k<=5;k++){
            const u=k*.2*wheelRadius
            const sand=roadHeight(height,w.x+dx*u,w.z+dz*u)
            const gap=w.y-sand-Math.sqrt(Math.max(0,wheelRadius*wheelRadius-u*u))
            best=Math.min(best,gap)
          }
          assert.ok(best<.021&&best>-.021,'A tire misses the actual terrain')
          const at=v.y-Math.sin(v.pitch)*w.axle*axleGap+Math.cos(v.pitch)*Math.sin(v.roll)*w.side*trackWidth
          const travel=at-w.y
          assert.ok(travel>.176&&travel<1.357,'Rover suspension cannot reach a wheel')
          flex=Math.max(flex,Math.abs(travel-.51))
          contact++
        }
        last=v
      }
      assert.ok(flex>.063&&contact>812)
    }
    assert.equal(both,3)

    assert.ok(existsSync('src/elsewhere/borer.ts'),'Survey crews cannot lower an instrument to the sand')
    const {linkRadius,sampleAt}=await load('elsewhere/borer')
    for(const q of jobs){
      const plan=calibrate(q,stage.value)
      const start=q.duration-q.offset
      let dipped=0,revolutions=0
      let previous
      for(let s=-.7;s<q.duration;s+=.0831){
        const v=patrol(plan,start+s)
        const body=new T.Matrix4().makeRotationFromEuler(new T.Euler(v.pitch,v.yaw,v.roll,'YXZ'))
        body.setPosition(v.x,v.y,v.z)
        const p=sampleAt(plan,v,body)
        const {shoulder,elbow,head,shaft,tip,turns,reach}=p
        assert.ok(Math.abs(shoulder.distanceTo(elbow)-linkRadius)<.00001,'Shoulder actuator telescoped')
        assert.ok(Math.abs(elbow.distanceTo(head)-linkRadius)<.00001,'Forearm is no longer rigid')
        assert.ok(Math.abs(shaft.length()-1)<.0001)
        const y=roadHeight(height,tip.x,tip.z)
        if(v.speed>.001){
          assert.equal(reach,0,'Survey head deployed while driving')
          assert.ok(tip.y-y>.431,'Folded survey equipment fouls the ground')
        }
        if(tip.y<y-.086){
          dipped++
          assert.equal(reach,1,'Bit entered rock before it was stationary')
          assert.ok(y-tip.y<.24&&Math.abs(shaft.y-1)<.0001)
          const r=Math.abs(tip.x-(q.home<0?.9:155.7))
          assert.ok(r>13.31,'Bit passes onto the pedestrian deck')
        }
        if(s>=0&&s<sampleSeconds){
          assert.ok(turns>=revolutions,'A core bit backs out during the cut')
          revolutions=turns
        }
        if(previous)assert.ok(tip.distanceTo(previous)<.69,'A sampler tip jumped')
        previous=tip
      }
      assert.ok(dipped>=11&&revolutions>=8,'Survey head never takes a core')
    }
    grid.dispose()
    surface.material.dispose()
  }

  {
    let broken=0,high=0,heavy=0
    for(const {seed,size} of archedPasses){
      const g=arch(seed),p=g.attributes.position
      let top=-Infinity,inner=Infinity,west=-Infinity,east=-Infinity
      for(let j=0;j<p.count;j++){
        const x=p.getX(j)*size,y=p.getY(j)*size
        top=Math.max(top,y)
        if(Math.abs(x)<3)inner=Math.min(inner,y)
        if(x< -10)west=Math.max(west,y)
        if(x>10)east=Math.max(east,y)
      }
      if(top>56)high++
      if(top-inner>22)heavy++
      if(Math.abs(west-east)>10)broken++
      g.dispose()
    }
    assert.ok(high>=2&&heavy>=3&&broken>=3,'The eight natural spans repeat one smooth arch')
  }

  {
    assert.ok(existsSync('src/elsewhere/manifold.ts'),'No service pumps carry water to the plateau')
    const {supply,stroke,throwLength,link}=await load('elsewhere/manifold')
    const {line,motors,cables}=supply()
    const {west,shore}=await load('elsewhere/surface')
    assert.equal(line.length,320)
    assert.equal(cables.length,80)
    assert.ok(motors.length>=15&&motors.length<=24)
    let edge
    for(const {matrix} of line){
      const a=new T.Vector3().applyMatrix4(matrix)
      const b=new T.Vector3(0,0,10).applyMatrix4(matrix)
      // Each block has its own grade. Do not rely on the order of the
      // blocks or assume the stop deck lies in a single flat plane.
      for(const p of [a,b]){
        assert.ok(Math.abs(p.y-elevation(p.z))<.0002)
        assert.ok(p.x-.53>=shore('ember').left&&p.x+.81<west-4.05,'Water line enters public space')
      }
    }
    for(const {matrix} of [...line].sort((a,b)=>a.matrix.elements[14]-b.matrix.elements[14])){
      const a=new T.Vector3().applyMatrix4(matrix)
      if(edge)assert.ok(edge.distanceTo(a)<.0002,'Leaking supply pipe joint')
      edge=new T.Vector3(0,0,10).applyMatrix4(matrix)
    }
    for(const q of motors){
      let min=2,max=-2,gauge=0,low=1
      let old=stroke(q,11.44)
      for(let t=11.45;t<21;t+=.041){
        const p=stroke(q,t)
        assert.ok(Math.abs(Math.hypot(p.x,p.y)-throwLength)<.0001)
        assert.ok(Math.abs(Math.hypot(p.x-p.piston,p.y)-link)<.0001,'Pressure pump lost a connecting rod')
        assert.ok(p.dial>.03&&p.dial<.962&&Math.abs(p.dial-old.dial)<.051,'Pressure gauge jumped')
        assert.ok(Math.abs(p.piston-old.piston)<.064)
        min=Math.min(min,p.piston)
        max=Math.max(max,p.piston)
        low=Math.min(low,p.dial)
        gauge=Math.max(gauge,p.dial)
        old=p
      }
      assert.ok(max-min>.436&&gauge-low>.161,'Water pump is stationary')
    }
  }

  {
    assert.ok(existsSync('src/elsewhere/airlock.ts'),'No one leaves the Orison habitats')
    const {sortie,port,airlocks}=await load('elsewhere/airlock')
    const {erode}=await load('elsewhere/wastes')
    const job=erode(mines)
    let step=job.next()
    while(!step.done)step=job.next()
    const bays=airlocks(mines)
    assert.equal(bays.length,mines.filter(p=>p.kind==='habitat').length)
    assert.ok(bays.length>28)
    for(const bay of bays){
      const {x,y,z,yaw,size,period}=bay
      const pod=new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(size,size,size)).setPosition(x,y,z)
      for(const h of [-1.44,0,1.44])for(let k=7.77;k<11.211;k+=.236){
        const point=new T.Vector3(h,port.floor,k).applyMatrix4(pod)
        const avenue=x<60?.9:155.7
        const curb=(avenue===.9?7:8)+4.04
        assert.ok(Math.abs(point.x-avenue)>curb,'An airlock crosses a passenger platform')
        assert.ok(point.y>step.value.height(point.x,point.z)+.047,'Sand drifted over the observation deck')
      }
      let open=0,closed=0,scanning=0,crossings=0
      const start=period-bay.offset
      let last=sortie(bay,start)
      for(let t=.041;t<period+.1;t+=.041){
        const q=sortie(bay,start+t)
        assert.ok(q.z>7.49*size&&q.z<10.41*size)
        assert.ok(Math.abs(q.z-last.z)<.059&&Math.cos(last.yaw-q.yaw)>.978,'A suit jumps across an airlock')
        assert.ok(Math.abs(q.door-last.door)<.067&&q.door>=0&&q.door<=1)
        if(Math.abs(q.z-port.door*size)<.527)assert.equal(q.door,1,'The airlock shut on an observer')
        if(q.door===1)open++
        if(q.door===0&&q.z>port.door*size)closed++
        if(q.focus>.921){
          scanning++
          assert.ok(q.speed===0&&q.z>port.door*size+.836,'An observer raises the camera indoors')
        }
        const clearance=port.door*size
        if((q.z-clearance)*(last.z-clearance)<0)crossings++
        const {a,b}=q
        const y=-.307*(Math.cos(a)+Math.cos(b))
        const front=.307*(Math.sin(a)+Math.sin(b))
        assert.ok(front>.112&&front<.537&&y>-.596&&y<.348,'Invalid rangefinder reach')
        if(q.focus===1)assert.ok(Math.abs(y-.217)<.032&&Math.abs(front-.379)<.036,'The rangefinder misses the helmet')
        last=q
      }
      assert.ok(open>143&&closed>122&&scanning>75&&crossings===2,'The habitat never cycles its outer door')
    }
    step.value.grid.dispose()
  }

  {
    assert.ok(existsSync('src/elsewhere/collector.ts'),'No articulation in the photovoltaic field')
    const {collectors,trackSun}=await load('elsewhere/collector')
    const {illumination}=await load('elsewhere/weather')
    const fields=mines.filter(q=>q.kind==='array')
    for(const m of [0,1,2]){
      const sun=illumination('ember',m).direction
      const pairs=collectors(mines,sun)
      assert.equal(pairs.length,fields.length*2)
      for(const q of pairs){
        let alignment=0,low=10,high=0
        let prev=trackSun(q,0)
        for(let t=.21;t<65;t+=.21){
          const p=trackSun(q,t)
          if(q.axis<0){
            const rise=q.rise+6.2/Math.tan(q.pitch)
            assert.ok(rise>5.891,'The front bank shades the second collector')
          }
          const normal=new T.Vector3(0,1,0).applyEuler(new T.Euler(p.angle,q.yaw,0,'YXZ'))
          if(normal.dot(sun)>.985)alignment++
          assert.ok(Math.abs(prev.angle-p.angle)<.106,'A tracking panel jumps from one pitch to another')
          const span=Math.hypot(p.y-1.004,p.z+.979)
          assert.ok(span>2.237&&span<4.121,'A solar actuator leaves its cylinder')
          const x=q.x+(q.axis+p.z)*Math.sin(q.yaw)*q.size
          const z=q.z+(q.axis+p.z)*Math.cos(q.yaw)*q.size
          assert.ok(Math.abs(x-(x<64?.9:155.7))>(x<64?11.29:12.29)&&Number.isFinite(z))
          low=Math.min(low,p.angle)
          high=Math.max(high,p.angle)
          prev=p
        }
        assert.ok(alignment>140&&high-low>.682,'The array rarely faces the sun or cannot stow')
      }
    }
  }

  {
    assert.ok(existsSync('src/elsewhere/bridge.ts'),'Orison freight never leaves the ground')
    const {cranes,hoist,stock}=await load('elsewhere/bridge')
    const queues=cranes(mines)
    assert.equal(queues.length,mines.filter(q=>q.kind==='freight').length)
    assert.ok(queues.length>12)
    for(const q of queues){
      const origin=q.period*6-q.offset
      const first=hoist(q,origin)
      let last=first
      const yard=[new Set(),new Set()]
      let empty=0,occupied=0
      for(let t=.074;t<6*q.period;t+=.074){
        const p=hoist(q,t+origin)
        const loaded=p.cargo.some(c=>c.y>5.511)
        assert.ok(Math.abs(p.y+p.rope-10.847)<.0001&&p.rope>1.694,'Hoist lines leave their drums')
        assert.ok(p.y>=stock-.0001&&p.y<9.63)
        assert.ok(Math.hypot(p.x-last.x,p.y-last.y,p.z-last.z)<.211,'The bridge jumps a bearing')
        const [a,b]=p.cargo
        for(const [i,c] of p.cargo.entries()){
          const saved=last.cargo[i]
          assert.ok(Math.hypot(c.x-saved.x,c.y-saved.y,c.z-saved.z)<.211,'A moving container jumped')
          if(c.y>stock+.007){
            assert.ok(p.lock>.9999&&Math.hypot(c.x-p.x,c.y-p.y,c.z-p.z)<.0001,'A container is suspended without a lock')
            occupied++
          }else yard[i].add(c.x.toFixed(2))
        }
        if(!loaded&&p.y>stock+.73)empty++
        assert.ok(Math.abs(a.x-b.x)>2.762||Math.abs(a.y-b.y)>2.795,'Two loads collide on a transfer')
        last=p
      }
      const end=hoist(q,origin+6*q.period)
      assert.ok(yard.every(p=>p.size===3)&&empty>283&&occupied>598,'A freight queue does not rotate through all berths')
      for(let k=0;k<2;k++)assert.ok(Math.abs(end.cargo[k].x-first.cargo[k].x)<.0001)
    }
  }

  {
    const {seaState}=await load('elsewhere/water')
    assert.equal(typeof seaState,'function','Nothing at sea can sample its own wave')
    const h=.0002
    let crest=-Infinity,trough=Infinity
    for(let j=0;j<1280;j++){
      const x=-26+j*.17,z=-3081+j*2.479,t=29+.413*j
      const p=seaState(x,z,t)
      const deriv=(dx,dz,dt)=>(seaState(x+dx,z+dz,t+dt).height-seaState(x-dx,z-dz,t-dt).height)/(2*h)
      assert.ok(Math.abs(p.dx-deriv(h,0,0))<.00001&&Math.abs(p.dz-deriv(0,h,0))<.00001)
      assert.ok(Math.abs(p.rise-deriv(0,0,h))<.00001,'Vertical current misses the wave')
      assert.ok(Math.abs(p.height-seaLevel)<amplitude+.0001)
      crest=Math.max(crest,p.height)
      trough=Math.min(trough,p.height)
    }
    assert.ok(crest-trough>.861,'Sea creatures are moving over still water')
  }

  {
    assert.ok(existsSync('src/elsewhere/shelf.ts'),'No chart of the tidal shelf')
    const {chart,coast}=await load('elsewhere/shelf')
    const {illumination}=await load('elsewhere/weather')
    const light=illumination('tide',0).direction
    function survey(reefs,towers){
      const work=chart(reefs,towers,light)
      let part=work.next(),slices=0
      while(!part.done){part=work.next();slices++}
      const map=part.value
      const {width,height,data}=map.image
      assert.equal(map.format,T.RGFormat)
      assert.ok(width*height<=1048576&&map.minFilter===T.LinearFilter)
      function sample(x,z){
        const i=Math.floor((x-coast.left)/coast.step)
        const j=Math.floor((z-coast.top)/coast.step)
        const at=(j*width+i)*2
        return {distance:data[at]/8-4,light:data[at+1]/255}
      }
      return {map,slices,sample}
    }
    const rock={x:-67,z:-1065,r:21,h:58}
    const one=survey([rock],[])
    const radius=.826*rock.r
    assert.ok(one.sample(rock.x,rock.z).distance<0)
    for(let i=0;i<25;i++){
      const d=radius+8
      const hit=one.sample(rock.x+d*Math.sin(i),rock.z+d*Math.cos(i))
      assert.ok(Math.abs(hit.distance-8)<1.477,'Distance to a stack disagrees with the coastline')
    }
    const range=rock.h/light.y
    const near=one.sample(rock.x-.517*range*light.x,rock.z-.517*range*light.z)
    const sun=one.sample(rock.x+.571*range*light.x,rock.z+.571*range*light.z)
    const far=one.sample(rock.x-1.366*range*light.x,rock.z-1.366*range*light.z)
    assert.ok(near.light<.11&&sun.light>.981&&far.light>.981,'A submerged shadow faces the wrong way')
    one.map.dispose()
    const all=survey(reefs,mills)
    assert.ok(all.slices>=6,'The whole sea floor is generated in one frame')
    for(const p of [...reefs,...mills]){
      if(p.x< -255||p.x>501||p.z< -3450||p.z>411)continue
      assert.ok(all.sample(p.x,p.z).distance<0,'A rock or turbine does not meet the waterline')
    }
    all.map.dispose()
  }

  {
    assert.ok(existsSync('src/elsewhere/breach.ts'),'No aquatic migration crosses the moonlit straits')
    const {grounds,breach,gravity}=await load('elsewhere/breach')
    const {seaState}=await load('elsewhere/water')
    const {blocks,shore}=await load('elsewhere/surface')
    const shoals=[...reefs,...mills]
    const pods=grounds(shoals)
    for(const sign of [-1,1]){
      const here=pods.filter(q=>Math.sign(q.x0)===sign&&q.size>.91)
      assert.ok(here.length>9,'One avenue misses the migration')
      for(const z of [-2830,-2110,-1410,-735,-41]){
        assert.ok(here.some(q=>Math.abs(q.z0-z)<284),'The sea is lifeless near '+[sign,z])
      }
    }
    let close=0,family=0
    const route=[...blocks()]
    for(const q of pods){
      const event=q.start+11*q.period
      const a=breach(q,event),b=breach(q,event+q.flight)
      const floor=seaState(a.x,a.z,event),landing=seaState(b.x,b.z,event+q.flight)
      assert.ok(Math.abs(floor.height-a.y)<.0001&&Math.abs(landing.height-b.y)<.0001,'A leap misses the crest at either end')
      assert.equal(breach(q,event+q.period*.83),null,'A migration resets above water')
      const arc=breach(q,event+.5*q.flight)
      if(q.size>.91&&arc.y>elevation(arc.z)+4)close++
      assert.ok(Math.hypot(b.x-a.x,b.z-a.z)>34&&Math.hypot(b.x-a.x,b.z-a.z)<55)
      assert.ok(q.flight>3.4&&q.flight<5.9)
      const others=pods.filter(p=>q!==p&&Math.abs(p.z0-q.z0)<9&&Math.abs(q.x0-p.x0)<6)
      const near=shoals.filter(p=>Math.abs(p.z-q.z0)<p.r+74)
      const green=gardens.filter(p=>Math.abs(p.z-q.z0)<p.size+74)
      const block=route.find(b=>arc.z>b.a&&arc.z<b.b)
      const h=.0004
      for(let t=0;t<q.flight;t+=.069){
        const p=breach(q,event+t)
        const u=breach(q,event+t-h),v=breach(q,event+t+h)
        const dx=(v.x-u.x)/(2*h),dy=(v.y-u.y)/(2*h),dz=(v.z-u.z)/(2*h)
        assert.ok(Math.abs((v.y+u.y-2*p.y)/h**2+gravity)<.0002,'An animal falls faster than gravity')
        assert.ok(Math.abs(Math.atan2(dx,dz)-p.yaw)<.0001&&Math.abs(Math.atan2(dy,Math.hypot(dx,dz))+p.pitch)<.0001)
        if(p.x>0){
          const [left,right]=channels[1]
          assert.ok(p.x-left>7&&right-p.x>7&&p.z-(block.a+slip)>7&&block.b-slip-p.z>7,'A dive lands on a pier')
        }else assert.ok(shore('tide').left-p.x>7,'A leap reaches the people')
        for(const rock of near){
          assert.ok(Math.hypot(p.x-rock.x,p.z-rock.z)>rock.r+7.12,'A dive hits the reef')
        }
        for(const f of green){
          if(f.y>p.y+4||p.y-f.y>f.size+4)continue
          assert.ok(Math.hypot(p.x-f.x,p.z-f.z)>f.size+3.73,'A dive hits a canopy')
        }
        for(const member of others){
          const r=breach(member,event+t)
          if(!r||r.y<seaLevel-.53)continue
          family++
          assert.ok(Math.hypot(p.x-r.x,p.y-r.y,p.z-r.z)>4.61*(q.size+member.size),'Two animals touch')
        }
      }
    }
    assert.ok(family>361&&close>19,'No pod travels together at eye level')

    // A maximum overlap of equal-radius circles either includes a
    // centre or two boundaries. Check both solutions for every pair.
    const {capacity,range,lifetime}=await load('elsewhere/wash')
    const ends=pods.flatMap(q=>[[q.x0,q.z0],[q.x1,q.z1]])
    function simultaneous(x,z){
      let k=0
      const inRange=(X,Z)=>(x-X)**2+(z-Z)**2<=range*range+.000001?1:0
      for(const q of pods){
        const launch=inRange(q.x0,q.z0),entry=inRange(q.x1,q.z1)
        k+=q.flight>lifetime?Math.max(launch,entry):launch+entry
      }
      assert.ok(k<=capacity,'Foam disappears early near '+[x,z])
    }
    assert.ok(range>110&&lifetime>3.1,'A splash disappears in clear view')
    for(const [x,z] of ends){
      simultaneous(x,z)
      for(const [X,Z] of ends){
        const d=Math.hypot(X-x,Z-z)
        if(d>2*range||d<.0001)continue
        const tangent=Math.sqrt(range**2-.25*d*d)/d
        simultaneous(.5*(X+x)+tangent*(Z-z),.5*(Z+z)-tangent*(X-x))
      }
    }
  }

  {
    for(let v=0;v<5;v++){
      const distant=[],close=[]
      const far=cluster(v,distant),near=cluster(v,close,true)
      assert.deepEqual(distant,close,'Sea stack detail changes the plant anchors')
      assert.ok(near.index.count>1.67*far.index.count,'A close column is still a smooth prism')
      assert.ok(near.index.count<3.9*far.index.count,'An erosion pass leaves too many small triangles')
      const p=near.attributes.position,ink=near.attributes.color
      const mesh=new T.Mesh(near,new T.MeshBasicMaterial({side:T.DoubleSide}))
      for(let i=0;i<p.count;i++){
        assert.ok(Math.hypot(p.getX(i),p.getZ(i))<=1&&p.getY(i)>=-.021&&p.getY(i)<1.009)
        assert.ok(ink.getX(i)>.051&&ink.getX(i)<2.01)
      }
      ray.ray.direction.set(0,-1,0)
      for(const q of close){
        ray.ray.origin.set(q.x+.00001,2,q.z+.00001)
        const [hit]=ray.intersectObject(mesh,false)
        assert.ok(hit&&Math.abs(hit.point.y-q.y)<.017,'A fractured column swallows a crown')
      }
      mesh.material.dispose()
      near.dispose()
      far.dispose()
    }
  }

  {
    const {reefs:build}=await load('elsewhere/reefs')
    const bay=new Site('tide',0)
    const work=build(bay)
    assert.equal(typeof work.next,'function','The closest reef builds in a single driving frame')
    let next=work.next(),slices=0
    while(!next.done){next=work.next();slices++}
    const {islands,ledges}=next.value
    assert.ok(slices>=5&&ledges.length===5&&ledges.every(group=>group.length>=19))
    assert.deepEqual(islands,reefs)
    assert.deepEqual(groves(islands,ledges),gardens,'Arrival terrain and planted terraces disagree')
    bay.dispose()
  }

  {
    const {colonies}=await load('elsewhere/garden')
    assert.equal(typeof colonies,'function','The lower tidal ledges are bare')
    const tops=Array.from({length:5},(_,i)=>{
      const top=[]
      cluster(i,top).dispose()
      return top
    })
    const pools=colonies(reefs,gardens,tops)
    assert.ok(pools.length>360&&new Set(pools.map(q=>q.color)).size>3)
    const group=tops.map((_,i)=>new T.Mesh(cluster(i,undefined,true),new T.MeshBasicMaterial({side:T.DoubleSide})))
    let low=0
    for(const {x,y,z,stack,size} of pools){
      const mesh=group[stack.variant]
      mesh.position.set(stack.x,seaLevel-1.13,stack.z)
      mesh.rotation.y=stack.yaw
      mesh.scale.set(stack.r,stack.h+1.13,stack.r)
      mesh.updateMatrixWorld()
      ray.ray.origin.set(x,y+1,z)
      ray.ray.direction.set(0,-1,0)
      const [hit]=ray.intersectObject(mesh,false)
      assert.ok(hit&&hit.point.y>y&&hit.point.y<y+.19*size,'A polyp misses the rock')
      assert.ok(Math.hypot(x-stack.x,z-stack.z)+.72*size<stack.r,'A colony reaches the swimming channel')
      assert.ok(size>.35&&size<4.31)
      if(y<seaLevel+5.3)low++
      for(const other of gardens)if(stack===other.stack)assert.ok(Math.hypot(x-other.x,z-other.z)>.043,'A colony is rooted inside a trunk')
    }
    assert.ok(low>81,'No coral reaches the waterline')
    for(const m of group){m.geometry.dispose();m.material.dispose()}
  }

  {
    const {plumes}=await load('elsewhere/plumes')
    const full=plumes(),remote=plumes(true)
    full.computeBoundingBox()
    remote.computeBoundingBox()
    assert.ok(remote.index.count*2.3<full.index.count,'Remote plumes still draw every lobe')
    assert.ok(remote.boundingBox.max.distanceTo(full.boundingBox.max)<.19&&remote.boundingBox.min.distanceTo(full.boundingBox.min)<.19,'The plumes change size when approached')
    full.dispose()
    remote.dispose()
  }

  {
    assert.ok(existsSync('src/elsewhere/revetment.ts'),'The seawall has no supports or means of rescue')
    const {walls,seat,ladder}=await load('elsewhere/revetment')
    const map=walls()
    const edge=new T.Mesh(pavement('tide'),new T.MeshBasicMaterial({side:T.DoubleSide}))
    assert.equal(map.length,400,'An outer edge or a side of an inlet is missing')
    const counts=new Set()
    let steps=0
    for(const q of map){
      assert.ok(q.length/q.bays>4.33&&q.length/q.bays<5.31,'Rail brackets have inconsistent spacing')
      const dx=Math.cos(q.yaw),dz=-Math.sin(q.yaw)
      const a=seat(q,0),b=seat(q,q.bays)
      for(const t of [.137,.521,.833]){
        const p=seat(q,q.bays*t)
        assert.ok(Math.abs((1-t)*a.y+t*b.y-p.y)<.0001,'Deck grade does not meet a bracket')
        ray.ray.origin.set(p.x,p.y+1,p.z)
        ray.ray.direction.set(0,-1,0)
        const [cap]=ray.intersectObject(edge,false)
        assert.ok(cap&&Math.abs(cap.point.y-p.y)<.0002,'A post floats off the platform')
        ray.ray.origin.set(p.x-dx,p.y-.493,p.z-dz)
        ray.ray.direction.set(dx,0,dz)
        const [face]=ray.intersectObject(edge,false)
        assert.ok(face&&Math.abs(face.distance-(1-q.inset))<.00021,'A fender is facing the road')
      }
      if(q.cross)continue
      const {bottom,count,spacing}=ladder(seat(q,4.257).y)
      counts.add(count)
      steps+=count
      assert.ok(spacing>.24&&spacing<.383&&bottom+spacing<seaLevel-amplitude,'A rescue ladder is too short or steeply spaced')
    }
    assert.ok(counts.size>4&&counts.size<=9&&steps>5300)
    ray.ray.direction.set(0,-1,0)
    edge.geometry.dispose()
    edge.material.dispose()
  }

  {
    assert.ok(existsSync('src/elsewhere/sounding.ts'),'The wind farms have no water survey')
    const {transects,course,sounding}=await load('elsewhere/sounding')
    const {seaState}=await load('elsewhere/water')
    const {blocks,shore}=await load('elsewhere/surface')
    const runs=[...blocks()]
    const voyages=transects(mills)
    assert.equal(voyages.length,mills.length)
    let dips=0,banks=0,tracked=0
    for(const route of voyages){
      const q=route.mill
      const wall=q.x>0?channels[1][1]:shore('tide').left
      const obstacles=reefs.filter(r=>Math.abs(q.z-r.z)<r.r+43)
      const band=runs.find(b=>b.z===q.z)
      const clock=43.11,period=route.leg*2+route.dwell*2
      const a=course(route,clock),b=course(route,clock+period)
      assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.00001,'A skiff teleports at the end of a circuit')
      const sampled=new Set()
      let before=sounding(route,clock)
      for(let j=1;j<903;j++){
        const dt=.0671,t=clock+j*dt
        const p=sounding(route,t)
        const {x,y,z,yaw,pitch,roll,rope,head,wet,cast}=p
        const dx=Math.sin(yaw),dz=Math.cos(yaw)
        assert.ok(Math.abs(roll)<.372&&Math.abs(pitch)<.251&&Math.abs(y-seaLevel)<amplitude)
        const bins=[]
        for(const w of [-.967,.967])for(const k of [-2.19,2.19])bins.push(seaState(x+dz*w+dx*k,z-dx*w+dz*k,t).height)
        assert.ok(Math.abs(.25*bins.reduce((a,b)=>a+b,0)-y)<.00001,'The hull detaches from the swell')
        if(Math.abs(roll)>.047)banks++
        assert.ok(Math.hypot(before.x-x,before.z-z)<dt*5.1&&Math.abs(before.y-y)<dt*1.69)
        assert.ok(Math.abs(Math.sin(before.yaw-yaw))<.137)
        const h=.00031
        const u=course(route,t-h),v=course(route,t+h)
        const vx=(v.x-u.x)/(2*h),vz=(v.z-u.z)/(2*h)
        assert.ok(Math.abs(vx-dx*p.speed)<.0001&&Math.abs(vz-dz*p.speed)<.0001,'The screw turns against the current')
        const surface=seaState(head.x,head.z,t)
        if(cast===1){
          dips++
          sampled.add(Math.sign(x-route.cx))
          assert.ok(p.speed<.001&&Math.abs(head.y-rope-surface.height+.671)<.001,'A sounding misses the wave')
        }
        assert.ok(rope>.536&&rope<5.74&&Math.abs(rope-before.rope)<3.67*dt)
        assert.ok(Math.abs(head.y-rope-surface.height-wet)<.0001,'Spray and cable hit at different times')
        const euler=new T.Euler(pitch,yaw,roll,'YXZ')
        const knot=new T.Vector3(0,2.91,-3.94).applyEuler(euler).add(new T.Vector3(x,y,z))
        assert.ok(knot.distanceTo(head)<.001,'Cable and deck disagree')
        const positions=[[head.x,head.z]]
        for(const w of [-1.22,1.22])for(const k of [-3.016,3.22]){
          const f=new T.Vector3(w,0,k).applyEuler(euler)
          positions.push([x+f.x,z+f.z])
        }
        for(const [px,pz] of positions){
          assert.ok(Math.abs(px-wall)>1.61,'A skiff reaches a fender')
          assert.ok(Math.hypot(px-q.x,pz-q.z)>q.r+.19,'A skiff collides with a generator')
          if(q.x>0)assert.ok(pz>band.a+slip+1.61&&pz<band.b-slip-1.61)
          for(const rock of obstacles)assert.ok(Math.hypot(px-rock.x,pz-rock.z)>rock.r+1)
        }
        if(p.speed>1.9)tracked++
        before=p
      }
      assert.equal(sampled.size,2,'The crew misses a sounding station')
    }
    assert.ok(dips>411&&banks>772&&tracked>1327)
  }

  // The trip camera can see well beyond the sharpest turn. At either
  // end of each avenue the road must meet something tangible, even on
  // a small screen or looking backwards through the rear window.
  {
    assert.ok(existsSync('src/elsewhere/terminus.ts'),'The avenue still ends in midair at East 97th')
    const {termini}=await load('elsewhere/terminus')
    const {Site}=await load('elsewhere/site')
    const {FIFTH,MADISON,latitude,width}=await load('manhattan/line')
    const shapes=new Set()
    for(const place of places){
      const site=new Site(place,0)
      termini(site)
      const hall=site.root.getObjectByName('Terminal halls')
      const machine=site.root.getObjectByName('Roof machinery')
      const light=site.root.getObjectByName('Terminal lights')
      for(const mesh of [hall,machine,light]){
        assert.ok(mesh?.isInstancedMesh&&mesh.layers.isEnabled(27),'Missing reflected hall on '+place)
        assert.ok(!mesh.castShadow,'Distant hall casts into the street shadow map')
        mesh.geometry.computeBoundingBox()
        const b=mesh.geometry.boundingBox
        assert.ok(b.max.z<=.0008||mesh===machine,'A hall intrudes into the surveyed road')
      }
      shapes.add(hall.geometry.attributes.position.count)
      const faces=hall.geometry.index.count+machine.geometry.index.count+light.geometry.index.count
      assert.ok(faces<31500,place+' terminal is too elaborate to see across a block')
      if(place==='future'){
        const base=site.root.getObjectByName('Skyline foundation')
        const {towerLots}=await load('elsewhere/canopy')
        assert.ok(base,'Empty sky beneath the towers')
        for(const tower of towerLots().filter(q=>q.side>=10)){
          site.update({x:tower.x,z:tower.z,yaw:0},4,false,false)
          site.root.updateMatrixWorld(true)
          ray.ray.origin.set(tower.x,elevation(tower.z)+.968,tower.z)
          ray.ray.direction.set(0,-1,0)
          const [hit]=ray.intersectObject(base,false)
          assert.ok(hit&&hit.distance<1.42,'A tower floats beyond the last cross street')
        }
        assert.ok(hall.geometry.boundingBox.max.y<13.49,'Skyway cars can strike their own terminal')
      }
      for(const [i,dir] of [[97,-1],[57,1]])for(const x of [FIFTH,MADISON]){
        const z=latitude(i),y=elevation(z),at={x,z:z-dir*139,yaw:0}
        site.update(at,4,true,false)
        site.root.updateMatrixWorld(true)
        for(const [mesh,what] of [[light,'lanterns'],[hall,'walls'],[machine,'mechanism']]){
          assert.ok(mesh.count>=1&&mesh.count<=2,place+' has no nearby '+what+' at '+i)
        }
        for(const dx of [-5.97,-1.2,3.58,5.97]){
          for(const d of [.013,width(i),12.14]){
            ray.ray.origin.set(x+dx,y+.053,z+dir*d)
            ray.ray.direction.set(0,-1,0)
            const [hit]=ray.intersectObject(hall,false)
            assert.ok(hit&&Math.abs(hit.point.y-y-.02)<.035,place+' loses the surface beyond '+i)
          }
          ray.ray.origin.set(x+dx,y+1.24,z+dir)
          ray.ray.direction.set(0,0,dir)
          const [front]=ray.intersectObject(hall,false)
          assert.ok(front&&front.distance>width(i)&&front.distance<63,
            place+' has no protected end to the avenue '+[x,i,dx])
        }
        // At 300 m a 24-bit depth buffer with the driver's 69 mm near
        // clip can step by almost 8 cm. Two levels of depth separation
        // prevent triangular holes in the bright glazing along a glide.
        const panes={
          past:[[1.756,2.43],[9.181,6.14]],
          future:[[2,4.34]],
          alpine:[[1.79,3.43],[4.09,3.43],[8.122,3.68]],
          ember:[[.3,4.4],[7.73,4.89]],
          tide:[[3.397,10.142]],
        }
        if(place==='past')for(let k=0;k<18;k++){
          const a=(k+.5)*Math.PI/18
          panes.past.push([4.287*Math.cos(a),11.219+4.287*Math.sin(a)])
        }
        for(const [u,v] of panes[place]){
          ray.ray.origin.set(x-dir*u,y+v,z)
          ray.ray.direction.set(0,0,dir)
          const [face]=ray.intersectObject(light,false),[under]=ray.intersectObject(hall,false)
          assert.ok(face&&under&&under.distance-face.distance>.17,place+' glazing can flicker on approach')
        }
        if(place==='alpine')for(const u of [-1.79,-1.59,1.59,1.79]){
          ray.ray.origin.set(x+u,y+12.67,z)
          ray.ray.direction.set(0,0,dir)
          assert.ok(ray.intersectObject(hall,false).length,'Gap under the roof ridge of the Vesper lodge')
        }
        const a=new T.Matrix4(),b=new T.Matrix4()
        machine.getMatrixAt(0,a)
        site.update(at,5,true,false)
        machine.getMatrixAt(0,b)
        assert.ok(!a.equals(b),place+' still has a frozen roof')
        site.update(at,6,true,true)
        machine.getMatrixAt(0,a)
        site.update(at,7,true,true)
        machine.getMatrixAt(0,b)
        assert.ok(a.equals(b),place+' machinery ignores reduced motion')
      }
      site.update({x:FIFTH,z:latitude(78),yaw:0},7,false,false)
      assert.ok(hall.count===0&&machine.count===0&&light.count===0,'Distant terminals render halfway down the line')
      site.dispose()
    }
    assert.equal(shapes.size,places.length,'Two worlds have the same terminal')
  }
  console.log('Five places •',stations,'calls •',tyres,'wheel heights • every turn')
}finally{await vite.close()}
