import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
import {Box3,Matrix4,PerspectiveCamera,Triangle,Vector3} from 'three'

const vite=await createServer({configFile:false,appType:'custom',logLevel:'error',
  server:{watch:null,hmr:false,ws:false,middlewareMode:true},optimizeDeps:{noDiscovery:true}})
after(()=>vite.close())
const load=name=>vite.ssrLoadModule('/src/album/worlds/'+name+'.ts')
const {World,plots,pin}=await load('world')
const {places}=await load('places')
const {atelier}=await load('atelier')
const numbers=[2,31,34,45,46,63,80,90,118]
const panel='En plein air'
const prop='Striped rain fly'
const center=(m,x=0,y=0,z=0)=>new Vector3(x,y,z).applyMatrix4(m)
function close(a,b,tol=.0001){
  assert(Math.abs(a-b)<tol, `${a} differs from ${b} by ${Math.abs(a-b)}`)
}

function build(number,check,addresses=[pin(0,0,0)]){
  const w=new World(places.find(p=>p.number===number),0)
  try{
    const random=JSON.stringify(w.rng)
    atelier(w,w.assembly(w.grade(addresses),95))
    assert.equal(JSON.stringify(w.rng),random,'The art should not shift any other thing on this street')
    const meshes=w.site.root.children.filter(o=>o.isInstancedMesh)
    const named=name=>meshes.find(o=>o.name===name)
    const read=(time,reduced=false,bus={x:0,z:0,yaw:0},small=false)=>{
      w.read({time,progress:time/150,duration:150,energy:1,preview:false},reduced)
      w.site.update(bus,time,small,reduced)
    }
    const pose=(name,index=0)=>{
      const mesh=named(name)
      assert(mesh&&mesh.count>index,'Missing '+name)
      const m=new Matrix4()
      mesh.getMatrixAt(index,m)
      return m
    }
    read(1)
    check({w,meshes,named,pose,read})
  }finally{w.site.dispose()}
}
test('A different little oil at each stop, even under a single cold shader budget',()=>{
  const skins=[]
  let peak=0,draws=0
  for(const n of numbers)build(n,({meshes,named,read,pose})=>{
    const calls=meshes.length
    const total=meshes.reduce((a,o)=>a+o.geometry.index.count/3,0)
    peak=Math.max(total,peak)
    draws=Math.max(calls,draws)
    assert(calls<=12,calls+' draw calls')
    assert(total<=14000,total+' triangles')
    const art=named(panel+' · lamps').material.map
    assert(art.generateMipmaps)
    const {width,height,data}=art.image
    assert(width>=192&&height>=137)
    const values=new Set()
    let light=0,dark=0
    for(let i=0;i<data.length;i+=4){
      const sum=data[i]+data[i+1]+data[i+2]
      if(sum>579)light++
      if(sum<252)dark++
      values.add((data[i]<<16)+(data[i+1]<<8)+data[i+2])
      assert.equal(data[i+3],255)
    }
    assert(values.size>1400&&light>300&&dark>300, 'Pigments too flat on '+n)
    for(const earlier of skins){
      let changes=0
      for(let i=0;i<data.length;i+=4) if(Math.abs(earlier[i]-data[i])+Math.abs(earlier[i+1]-data[i+1])+Math.abs(earlier[i+2]-data[i+2])>74)changes++
      assert(changes>.12*width*height,n+' repeats an earlier picture')
    }
    skins.push(data)
    const shot=()=>meshes.map(m=>pose(m.name).elements)
    const sample=shot()
    read(27.8)
    assert.notDeepEqual(shot(),sample)
    read(1)
    assert.deepEqual(shot(),sample,'Scrubbing must reproduce the same pose')
    read(2,true)
    const quiet=shot()
    read(55,true)
    assert.deepEqual(shot(),quiet)
  })
  console.log(numbers.length+' paintings, '+draws+' draws, '+peak+' triangles each')
})

test('A dry step on each side of the road and room for the rain fly in the frame',()=>{
  for(const lane of [0,1,2,3]){
    const lot=plots.find(p=>p.i===94&&p.lane===lane)
    const at=lot.at(3.87,12)
    build(34,({meshes,named,pose,read})=>{
      const local=at.matrix.clone().invert()
      for(const small of [false,true]){
        const eye=center(at.matrix,.31,1.55,6.2)
        const cam=new PerspectiveCamera(63,16/9,.01,500)
        cam.position.copy(eye)
        cam.lookAt(center(at.matrix,0,1.16,0))
        cam.updateMatrixWorld()
        for(const t of [0,1.8,4.1,7.6,10.8,22,30]){
          read(t,false,{x:eye.x,z:eye.z,yaw:0},small)
          const bounds=new Box3(),screen=new Box3()
          for(const mesh of meshes){
            if(!mesh.count&&mesh.name==='Gold on the water · lamps')continue
            const m=pose(mesh.name)
            const p=mesh.geometry.attributes.position
            for(let i=0;i<p.count;i++){
              const v=new Vector3().fromBufferAttribute(p,i).applyMatrix4(m)
              bounds.expandByPoint(v.clone().applyMatrix4(local))
              if(mesh===named(panel+' · lamps'))screen.expandByPoint(v.project(cam))
            }
          }
          const {min:a,max:b}=bounds
          assert(a.x>=-1.55&&a.z>=-.91&&b.x<=1.55&&b.z<=.91,JSON.stringify(bounds))
          assert(a.y>=-.01&&a.y<.005&&b.y<2.65,JSON.stringify(bounds))
          assert((screen.max.x-screen.min.x)*960>61 && (screen.max.y-screen.min.y)*540>60, 'Easel too small')
        }
        read(1,false,{x:eye.x,z:eye.z+180,yaw:0},small)
        assert(meshes.every(m=>!m.count),'A detached piece remains')
      }
    },[at])
  }
})

test('Pinned grip, stable elbow, bristles meeting the actual wet edge',()=>{
  build(90,({meshes,named,pose,read})=>{
    const rel=name=>pose(prop).invert().multiply(pose(name))
    const touch=()=>center(rel('Sable and ferrule'),0,0,.254)
    const paint=()=>center(rel('Gold on the water · lamps'),1,0,0)
    const wet=named('Gold on the water · lamps')
    // Space in the far hand for the palette and its raised dabs.
    const palette=new Box3(new Vector3(-.669,.09,.087),new Vector3(-.301,.154,.315))
    const coat=new Matrix4().makeTranslation(-.786,0,.54).multiply(new Matrix4().makeRotationY(2.27))
    const point=new Vector3()
    let contact=0, glance=0, reach=0, brushSpeed=0, previous
    for(let i=0;i<1500;i++){
      read(i/120)
      const tip=touch()
      if(previous)brushSpeed=Math.max(brushSpeed,previous.distanceTo(tip)*120)
      previous=tip
      const upper=rel('Smock sleeve'), lower=rel('Rolled cuff')
      const shoulder=center(rel('Linen apron'),-.184,.477,.053)
      close(center(upper).distanceTo(shoulder),0)
      close(center(upper,0,.314).distanceTo(center(lower)),0)
      close(center(lower,0,.263).distanceTo(center(rel('Sable and ferrule'))),0)
      if(i%12===0){
        const toPalette=coat.clone().multiply(rel('Linen apron').invert())
        for(const name of ['Smock sleeve','Rolled cuff','Sable and ferrule']){
          const arm=toPalette.clone().multiply(rel(name)),p=named(name).geometry.attributes.position
          for(let j=0;j<p.count;j++){
            point.fromBufferAttribute(p,j).applyMatrix4(arm)
            assert(!palette.containsPoint(point),name+' in palette')
          }
        }
      }
      if(tip.z<.003&&wet.count&&tip.distanceTo(paint())<.001)contact++
      if(center(rel('Street portrait'),0,0,1).z>.59)glance++
      reach=Math.max(reach,tip.z)
      assert(tip.z>=-.0002, 'Brush inside canvas')
      for(const mesh of meshes)if(mesh.count){
        assert(mesh.instanceMatrix.array.every(Number.isFinite),mesh.name)
      }
    }
    assert(brushSpeed<1.41,'Fast brush '+brushSpeed)
    assert(contact>=84 && glance>104 && reach>.09,JSON.stringify({contact,glance,reach}))
    console.log('Brush speed '+brushSpeed.toFixed(2)+' m/s, '+contact+' close samples')
  })
})

test('The front of the canvas is clear of struts and clamps',()=>{
  build(45,({named})=>{
    const support=named(prop).geometry
    const p=support.attributes.position
    const sightline=new Box3(new Vector3(-.549,.963,-.002),new Vector3(.549,1.75,.06))
    const triangle=new Triangle()
    for(let i=0;i<support.index.count;i+=3){
      const [a,b,c]=support.index.array.subarray(i,i+3)
      triangle.setFromAttributeAndIndices(p,a,b,c)
      assert(!sightline.intersectsTriangle(triangle),'Tripod clips through the oil')
    }
  })
})

test('Changing streets releases the canvas, its shared noise and all the parts once',()=>{
  const history=new Map()
  for(const n of numbers)build(n,({w,meshes,named})=>{
    const artwork=named(panel+' · lamps').material.map
    assert(!history.has(artwork),'The last visit still owns this piece')
    const track=new Set([artwork,w.brush.field.value,...meshes,
      ...meshes.map(m=>m.geometry),...meshes.map(m=>m.material)])
    for(const item of track){
      history.set(item,0)
      item.addEventListener('dispose',()=>history.set(item,history.get(item)+1))
    }
  })
  for(const [item,count] of history)assert.equal(count,1,item.name||item.type)
})

// Optional integration check for a machine with Playwright Chromium.
// Set WAYPOINT_ATELIER_WEBGL=1 to exercise the real shaders in one tiny,
// silent canvas. No HTTP server, controller, track list or audio graph.
if(process.env.WAYPOINT_ATELIER_WEBGL==='1')test('Back-to-back visits return GPU resources to the baseline',async()=>{
  const {build:bundle}=await import('vite')
  const {chromium}=await import('playwright')
  const {quietPage}=await import('./quiet.mjs')
  const source=`
    import * as T from 'three'
    import {World,pin} from '/src/album/worlds/world.ts'
    import {atelier} from '/src/album/worlds/atelier.ts'
    const renderer=new T.WebGLRenderer()
    renderer.setSize(96,96)
    const gl=renderer.getContext(),scene=new T.Scene()
    scene.fog=new T.FogExp2(0x2f3b5f,.005)
    scene.add(new T.HemisphereLight(0xfff5dc,0x685c83,1.1))
    const camera=new T.PerspectiveCamera(40,1,.1,220)
    camera.position.set(0,1.52,4)
    camera.lookAt(0,1.22,0)
    function usage(){
      renderer.render(scene,camera)
      return {...renderer.info.memory,programs:renderer.info.programs.length}
    }
    const baseline=usage()
    function visit(number){
      const w=new World({number,name:'Paint',accent:'#ffcc77',setting:{}},0)
      const row=w.assembly(w.grade([pin(0,0,0)]),95)
      // A visit with just the platform uses the shared world noise.
      if(number===0)w.piece('Bench',row,b=>b.box(1,1,1,0x909090,[0,1,0]))
      else atelier(w,row)
      w.read({time:1,duration:60,progress:1/60,energy:.33},false)
      w.site.update({x:0,z:0,yaw:0},1,false,false)
      scene.add(w.site.root)
      const live=usage()
      const maps=[w.brush.field.value]
      if(number!==0)maps.push(w.site.root.getObjectByName('En plein air · lamps').material.map)
      const handles=maps.map(t=>renderer.properties.get(t).__webglTexture)
      const loaded=handles.every(h=>h&&gl.isTexture(h))
      w.site.dispose()
      const disposed=usage()
      return {number,live,loaded,disposed,release:handles.every(h=>!gl.isTexture(h)),error:gl.getError()}
    }
    const visits=[0,...${JSON.stringify(numbers)},0,2].map(visit)
    window.proof={baseline,visits}
    renderer.dispose()
    renderer.forceContextLoss()
  `
  const output=await bundle({configFile:false,logLevel:'error',
    plugins:[{name:'local-visit',resolveId(id){if(id==='visit'||id.endsWith('/visit'))return '\0visit'},
      load(id){if(id==='\0visit')return source}}],
    build:{write:false,minify:false,lib:{entry:'visit',formats:['iife'],name:'Visit'}}})
  const browser=await chromium.launch({headless:true,args:['--mute-audio']})
  try{
    const page=await browser.newPage({viewport:{width:96,height:96},offline:true})
    const errors=[]
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    page.on('pageerror',e=>errors.push(e.message))
    await page.evaluate(quietPage)
    await page.addScriptTag({content:output[0].output[0].code})
    const proof=await page.evaluate(()=>window.proof)
    assert.deepEqual(errors,[])
    for(const v of proof.visits){
      assert.equal(v.error,0)
      assert(v.loaded&&v.release,JSON.stringify(v))
      assert.equal(v.live.textures,proof.baseline.textures+(v.number?2:1))
      assert.deepEqual(v.disposed,proof.baseline)
    }
    console.log(proof.visits.length+' visits reclaimed, one shared noise and one extra painting')
  }finally{await browser.close()}
})
