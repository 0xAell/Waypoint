import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {after,test} from 'node:test'
import {Box3,Line3,Ray,ShaderLib,Vector3} from 'three'
import {createServer} from 'vite'

// Real batches, no renderer. Use the same time uniform and the same
// instance transform for the morning sun, reflections and lit tips.
const app=await createServer({configFile:false,logLevel:'error',appType:'custom',
  server:{watch:null,hmr:false,ws:false,middlewareMode:true},optimizeDeps:{noDiscovery:true}})
after(()=>app.close())
const load=path=>app.ssrLoadModule('/src/album/worlds/'+path+'.ts')
const {World,plots,pin}=await load('world')
const {places}=await load('places')
const {conifers,willow,reeds,orchard}=await load('flora')

const tones=[0x22423c,0x355740,0x666e45],white=0xddeeff
const planted=[pin(-18,0,-110,1.21),pin(-18,0,-126,-.94)]
function stand(n,draw,check){
  const w=new World(places.find(p=>p.number===n),0)
  try{
    draw(w)
    w.site.update({x:-20,z:-110,yaw:0},12,false,false)
    check(w,w.site.root.children.filter(m=>m.isInstancedMesh))
  }finally{w.site.dispose()}
}
function compile(material){
  const lib=material.isMeshDepthMaterial?ShaderLib.depth:material.isMeshBasicMaterial?ShaderLib.basic:ShaderLib.lambert
  const source={...lib,uniforms:{...lib.uniforms}}
  material.onBeforeCompile(source)
  return source
}
const fir=w=>conifers(w,planted,tones,white,15,3.1)
const osier=w=>willow(w,planted,0x68503b,tones,0xffaf70)
const rush=w=>reeds(w,planted,tones,0xffaf70,true)
const apple=w=>orchard(w,planted,0x684238,tones,0xee6834,true)

// The actual plantings have differing yaws and scales. In the test
// below we also check that their horizontal scales match on both axes.
function bent(mesh,time,wind=1,matrix=planted[0].matrix){
  const {position,flex}=mesh.geometry.attributes
  const e=matrix.elements,scale=Math.hypot(e[0],e[2])
  const front=.126*e[12]+.051*e[14]
  const f=Math.min(1,time/.89)
  const strength=f*f*(3-2*f)*Math.max(.36,Math.min(1.29,.55+.45*wind))
  return Array.from({length:position.count},(_,i)=>{
    const delay=flex.getY(i)
    const gust=.28+.53*Math.sin(1.09*time-front-delay)+.19*Math.sin(2.17*time-.79*front-2.31*delay)
    const push=flex.getX(i)*gust*strength
    const p=new Vector3().fromBufferAttribute(position,i).applyMatrix4(matrix)
    p.x+=.927*push*scale
    p.y-=.091*push*push*e[5]
    p.z+=.375*push*scale
    return p
  })
}
function centre(points,start,count){
  const p=new Vector3()
  for(let i=0;i<count;i++)p.add(points[start+i])
  return p.multiplyScalar(1/count)
}

test('a gust goes through bark, lamps and sun shadows on the same clock',()=>{
  for(const [n,draw,parts] of [[43,fir,1],[71,apple,2],[119,osier,2],[119,rush,2]])stand(n,draw,(w,meshes)=>{
    assert.equal(meshes.length,parts,'new batch in the view')
    for(const m of meshes){
      const {position,flex}=m.geometry.attributes
      assert.ok(flex,n+' is rigid')
      assert.equal(flex.count,position.count)
      const sources=[compile(m.material)]
      if(m.castShadow)sources.push(compile(m.customDepthMaterial))
      for(const shader of sources){
        assert.match(shader.vertexShader,/attribute vec2 flex;/)
        assert.match(shader.vertexShader,/transformed\.xz\s*\+=/)
        assert.equal(shader.uniforms.seconds,w.site.u.seconds)
        assert.equal(shader.uniforms.breeze,w.brush.breeze)
      }
      let maximum=0
      for(let i=0;i<flex.count;i++){
        const strength=flex.getX(i)
        assert(Number.isFinite(strength+flex.getY(i))&&strength>=0)
        if(position.getY(i)<.19)assert.equal(strength,0,'sliding root')
        maximum=Math.max(maximum,strength)
      }
      assert.ok(maximum>.08&&maximum<.61,'unreadable or exaggerated motion on '+m.name)
    }
    w.site.update({x:-20,z:-110,yaw:0},110,false,true)
    assert.equal(w.site.u.seconds.value,0)
  })
  stand(98,apple,(_,meshes)=>assert.ok(meshes.every(m=>!m.geometry.attributes.flex),'city orchard changed'))
})

test('hanging lights, silver rushes and the ends of their stems stay together in wind',()=>{
  let gap=0,travel=0
  for(const draw of [rush,osier])stand(119,draw,(_, [plant,lamps])=>{
    const resting=bent(lamps,0)
    let moved=0
    for(const t of [0,7.81,12.4,75.19]){
      const body=bent(plant,t,1.71),lit=bent(lamps,t,1.71)
      for(const [i,p] of lit.entries())moved=Math.max(moved,p.distanceTo(resting[i]))
      if(draw===rush){
        // Eleven seed heads sit on tapered tubes with four sides.
        assert.equal(lit.length,11*12)
        for(let j=0;j<11;j++){
          const head=centre(lit,j*12,5)
          const stem=centre(body,body.length-110+j*10+5,4)
          gap=Math.max(gap,stem.distanceTo(head))
        }
      }else{
        // Find the end of each ribbon on the drooping willow sprays.
        assert.equal(lit.length,36*6)
        const index=plant.geometry.index,edge=new Vector3()
        for(let j=0;j<lit.length;j+=6){
          const join=centre(lit,j,2)
          let distance=Infinity
          for(let k=0;k<index.count;k++){
            const next=k%3===2?k-2:k+1
            edge.lerpVectors(body[index.getX(k)],body[index.getX(next)],.5)
            distance=Math.min(distance,join.distanceToSquared(edge))
          }
          gap=Math.max(gap,Math.sqrt(distance))
        }
      }
    }
    assert.ok(moved>.12&&moved<.6,'wind vanished or the spray overshot')
    travel=Math.max(travel,moved)
  })
  console.log('Lamp travel and attachment gap in metres',{travel,gap})
  assert.ok(gap<.003,'separated from a branch')
})

test('all ten fork bases meet the bent trunk and forty fruits hang from twigs',()=>{
  stand(71,apple,(_, [bark,fruit])=>{
    let trunk=0,loose=0
    for(const t of [0,7.81,12.4]){
      const wood=bent(bark,t,1.68),apples=bent(fruit,t,1.68)
      for(let i=0;i<10;i++){
        const root=centre(wood,48+i*24,5)
        const along=(1.19+.171*i+.51)/3.84*5,k=Math.floor(along)
        const core=centre(wood,k*8,7).lerp(centre(wood,(k+1)*8,7),along-k)
        trunk=Math.max(trunk,root.distanceTo(core))
      }
      assert.equal(apples.length,40*49)
      for(let j=0;j<apples.length;j+=49){
        const apple=new Box3().setFromPoints(apples.slice(j,j+49)).getCenter(new Vector3())
        let gap=Infinity
        for(const p of wood)gap=Math.min(gap,p.distanceToSquared(apple))
        loose=Math.max(loose,Math.sqrt(gap))
      }
    }
    console.log('Distance to the trunk axis and fruit centres',{trunk,loose})
    assert.ok(trunk<.055&&loose<.115,'floating fork or fruit')
  })
})

// Join identical corners across colour changes and creases. Every
// disconnected patch must touch the trunk or grow from the ground.
function patches(g){
  const index=g.index,position=g.attributes.position,groups=new Map()
  const link=[],known=new Map()
  for(let i=0;i<position.count;i++){
    const key=[position.getX(i),position.getY(i),position.getZ(i)].map(n=>Math.round(n*1e4)).join('/')
    if(!known.has(key))known.set(key,i)
    link.push(known.get(key))
  }
  function root(k){
    while(link[k]!==k)k=link[k]
    return k
  }
  for(let j=0;j<index.count;j+=3){
    const a=root(index.getX(j))
    link[root(index.getX(j+1))]=a
    link[root(index.getX(j+2))]=a
  }
  for(let i=0;i<position.count;i++){
    const key=root(i)
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(i)
  }
  return [...groups.values()]
}

// Slice across the crown from three window angles. Thin gaps between
// individual sprays are welcome. Long strips of bare pole are visible
// halfway across the field even at the smaller display size.
function bareTrunk(g,radius){
  const p=g.attributes.position,index=g.index
  let longest=0,thin=0
  for(const angle of [0,1,2]){
    const x=Math.cos(angle),z=Math.sin(angle)
    const across=i=>x*p.getX(i)+z*p.getZ(i)
    let run=0
    for(let j=0;j<60;j++){
      const y=(.281+j*.01)*15
      let lo=Infinity,hi=-Infinity
      for(let k=0;k<index.count;k++){
        const a=index.getX(k),b=index.getX(k%3===2?k-2:k+1)
        const u=p.getY(a),v=p.getY(b)
        if((u>y)===(v>y))continue
        const f=(y-u)/(v-u),d=across(a)*(1-f)+across(b)*f
        lo=Math.min(lo,d)
        hi=Math.max(hi,d)
      }
      if(hi-lo<.38*radius){
        thin++
        longest=Math.max(longest,++run)
      }else run=0
    }
  }
  return {longest,thin}
}

test('forests have different crowns, grounded shoots and boughs attached to a curved trunk',()=>{
  const profiles=new Set(),axis=new Line3(),nearest=new Vector3()
  let total=0,peak=0,vertices=0
  for(const n of [5,38,43,44,52,78,81,102,104,112])stand(n,fir,(_, [m])=>{
    const g=m.geometry,p=g.attributes.position
    const profile=Array(8).fill(0)
    for(let i=0;i<p.count;i++){
      const k=Math.max(0,Math.min(7,Math.floor(p.getY(i)/15*8)))
      profile[k]=Math.max(profile[k],Math.hypot(p.getX(i),p.getZ(i)))
    }
    profiles.add(profile.map(x=>Math.round(x*4)).join('/'))
    assert.ok(profile[0]>1.43&&Math.max(...profile)<3.95,'lost the planted undergrowth or exceeded the lot')
    const {longest,thin}=bareTrunk(g,Math.max(...profile))
    assert.ok(longest<7&&thin<31,'the trunk dominates the silhouette in '+n)
    const clusters=patches(g)
    for(const time of [0,15.1]){
      const points=bent(m,time,1.84)
      const spine=Array.from({length:8},(_,i)=>centre(points,i*6,5))
      for(const patch of clusters){
        if(patch.some(i=>points[i].y<0))continue
        let distance=Infinity
        for(let i=1;i<spine.length;i++){
          axis.set(spine[i-1],spine[i])
          for(const j of patch){
            axis.closestPointToPoint(points[j],true,nearest)
            distance=Math.min(distance,nearest.distanceToSquared(points[j]))
          }
        }
        assert.ok(distance<.065**2,'floating bough at '+n)
        total++
      }
    }
    peak=Math.max(peak,g.index.count/3)
    vertices=Math.max(vertices,p.count)
    const normal=g.attributes.normal
    for(let i=0;i<normal.count;i++){
      const length=Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))
      assert.ok(Math.abs(length-1)<.001,'bad folded branch normal at '+n)
    }
  })
  console.log('Distinct crown profiles and boughs',{profiles:profiles.size,total,peak,vertices})
  assert.ok(profiles.size>=8&&total>500&&peak<500)
  assert.ok(vertices<980,'duplicate corners increase the amount of wind animation')
})

test('the strongest wind clears both avenues and 39 crossings, and the window keeps its subject',async()=>{
  const {runningOrder}=await app.ssrLoadModule('/src/album/sequence.ts')
  const {FIFTH,MADISON,elevation,half,latitude,width}=await app.ssrLoadModule('/src/manhattan/line.ts')
  const {present,focus}=await app.ssrLoadModule('/src/album/saloon/landmarks.ts')
  const markers=JSON.parse(readFileSync('src/album/saloon/sights.json','utf8'))
  const {reedFocus,reedLot}=await load('river-lots')
  const {sky}=await load('sky'),{air}=await load('air'),{relief}=await load('relief')
  const lanes=[]
  function lane(x0,x1,z0,z1){
    lanes.push(new Box3(new Vector3(x0,-Infinity,z0),new Vector3(x1,Infinity,z1)))
  }
  for(const x of [FIFTH,MADISON])lane(x-half(x),x+half(x),latitude(97),latitude(57))
  for(let n=58;n<=96;n++)lane(FIFTH-half(FIFTH),252,latitude(n)-width(n),latitude(n)+width(n))
  const inLane=box=>lanes.some(l=>l.intersectsBox(box))
  const ray=new Ray(),hit=new Vector3(),p=new Vector3()
  let active=0,sites=0,reach=0,sightlines=0
  for(const n of runningOrder){
    const place=places.find(p=>p.number===n),w=new World(place,0)
    const piece=w.piece.bind(w),rows=[]
    w.piece=(name,pins,draw,options)=>{
      const start=w.site.root.children.length
      piece(name,pins,draw,options)
      for(const mesh of w.site.root.children.slice(start))if(mesh.isInstancedMesh)rows.push({name,pins,mesh})
    }
    try{
      sky(w);air(w)
      for(const _ of relief(w))void _
      for(const _ of place.build(w))void _
      const near=[]
      for(const {name,pins,mesh} of rows){
        const g=mesh.geometry,{position,flex}=g.attributes
        if(!flex)continue
        assert.ok(!['city','works'].includes(place.setting.horizon[0]),'street planting changed on '+n)
        assert.ok(['Orchard','Fir line','Weeping boughs','Reed islands'].includes(name),'a sculpture moves')
        let maximum=0
        for(let i=0;i<flex.count;i++)maximum=Math.max(maximum,flex.getX(i))
        g.computeBoundingBox()
        for(const {matrix} of pins){
          sites++
          const e=matrix.elements,scale=Math.hypot(e[0],e[2])
          assert.ok(Math.abs(scale-Math.hypot(e[8],e[10]))+Math.abs(e[1])+Math.abs(e[9])<1e-6)
          // Full shader excursion in either direction, including the far
          // side of a bend. Tighten the rotated box for the widest willows.
          const margin=1.29*maximum*scale
          reach=Math.max(reach,margin)
          const box=g.boundingBox.clone().applyMatrix4(matrix).expandByScalar(margin)
          if(inLane(box)){
            box.makeEmpty()
            for(let i=0;i<position.count;i++)box.expandByPoint(p.fromBufferAttribute(position,i).applyMatrix4(matrix))
            assert.ok(!inLane(box.expandByScalar(margin)),n+' '+name+' can enter a lane')
          }
          if(box.min.z<latitude(91)&&box.max.z>latitude(97))near.push({box,mesh,matrix})
        }
      }
      if(!near.length)continue
      active++
      const duration=place.duration??210
      for(const time of [0,34,42.1,69.9]){
        const cache=new Map()
        w.read({progress:time/duration,time,duration,energy:.71,preview:false},false)
        for(const lot of plots){
          const reeds=n===75&&reedLot(lot)
          if(lot.i<92||lot.i>95||!(reeds||present(n,lot)))continue
          const point=reeds?reedFocus(lot):focus(n,lot,markers[n-1])
          const dir=lot.lane<2?-1:1
          for(const ahead of [4,12,24])for(const offset of [-1,0,1]){
            const z=point.z+ahead*dir
            ray.origin.set(lot.centre+dir*4.14+lot.sign*.944,elevation(z)+1.747,z)
            ray.direction.set(point.x,point.y+offset,point.z).sub(ray.origin)
            const distance=ray.direction.length()
            ray.direction.normalize()
            sightlines++
            for(const row of near){
              if(!ray.intersectBox(row.box,hit)||ray.origin.distanceTo(hit)>=distance)continue
              if(!cache.has(row))cache.set(row,bent(row.mesh,time,w.brush.breeze.value,row.matrix))
              const vertices=cache.get(row),order=row.mesh.geometry.index.array
              for(let i=0;i<order.length;i+=3){
                const a=vertices[order[i]],b=vertices[order[i+1]],c=vertices[order[i+2]]
                if(ray.intersectTriangle(a,b,c,false,hit)&&ray.origin.distanceTo(hit)<distance-.02){
                  assert.fail(n+' '+row.mesh.name+' covers the subject at '+time+'s on E'+lot.i)
                }
              }
            }
          }
        }
      }
    }finally{w.site.dispose()}
  }
  console.log('Grove coverage',{active,sites,reach,sightlines})
  assert.ok(active>=37&&sites>=17000&&sightlines>=8400)
  assert.ok(reach<2,'motion can leave the frustum bounds')
})
