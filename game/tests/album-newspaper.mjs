import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {Box3,Matrix4,PerspectiveCamera,Vector3} from 'three'
import {createServer} from 'vite'

const vite=await createServer({configFile:false,appType:'custom',logLevel:'error',
  server:{watch:null,hmr:false,ws:false,middlewareMode:true},optimizeDeps:{noDiscovery:true}})
after(()=>vite.close())
const load=file=>vite.ssrLoadModule('/src/album/worlds/'+file+'.ts')
const {World,plots,pin}=await load('world')
const {places}=await load('places')
const {newspaper}=await load('newspaper')
const editions=[4,15,23,64,74,84,106,111]
const cover='Front page',back='Crossword',head='Newsagent',lamp='Reading room'
const point=(pose,x=0,y=0,z=0)=>new Vector3(x,y,z).applyMatrix4(pose)
const arms=[[-1,back,'Left'],[1,cover,'Right']]

function visit(n,check,sites=[pin(0,0,0)]){
  const w=new World(places.find(site=>site.number===n),0)
  const resources=new Set(),released=new Set()
  try{
    const state=JSON.stringify(w.rng)
    newspaper(w,w.assembly(w.grade(sites),95))
    assert.equal(JSON.stringify(w.rng),state)
    const parts=w.site.root.children.filter(m=>m.isInstancedMesh)
    for(const o of parts){
      assert(!o.material.map)
      resources.add(o)
      resources.add(o.geometry)
      resources.add(o.material)
    }
    for(const o of resources)o.addEventListener('dispose',()=>released.add(o))
    const named=name=>parts.find(m=>m.name===name)
    const pose=(name,index=0)=>{
      const part=named(name)
      assert(part&&part.count>index,'No '+name)
      const m=new Matrix4()
      part.getMatrixAt(index,m)
      return m
    }
    const read=(time,x=0,z=5,energy=.9,reduced=false,small=false)=>{
      w.read({time,progress:time/120,duration:120,energy,preview:false},reduced)
      w.site.update({x,z,yaw:0},time,small,reduced)
    }
    read(1)
    check({read,pose,named,parts})
  }finally{w.site.dispose()}
  assert.equal(resources.size,released.size)
}

test('Eight different front pages, no additional maps or detached geometry',()=>{
  const copies=[]
  let peak=0,calls=0
  for(const n of editions)visit(n,({parts,named})=>{
    const p=named(cover).geometry.attributes.position.array
    assert(!copies.some(a=>a.length===p.length&&a.every((v,i)=>v===p[i])))
    copies.push(p)
    calls=Math.max(calls,parts.length)
    peak=Math.max(peak,parts.reduce((s,m)=>s+m.geometry.index.count/3,0))
    for(const m of parts){
      const {position,normal}=m.geometry.attributes
      assert(position.array.every(Number.isFinite))
      const q=new Vector3()
      for(let i=0;i<normal.count;i++)assert(q.fromBufferAttribute(normal,i).length()>.98,'Bad triangle on '+m.name)
    }
  })
  console.log(copies.length+' covers, '+calls+' calls, up to '+peak+' triangles')
  assert(calls<=12&&peak<=14000)
})

test('Both folds meet, the wrists hold the corners, and the elbow lengths survive every phase',()=>{
  visit(84,({read,pose,parts})=>{
    let low=1,high=-1,peak=0
    const last=new Map()
    for(let i=0;i<=1260;i++){
      read(i/120,15*Math.cos(i/421),5,.55+.45*Math.sin(i/79))
      const left=pose(back),right=pose(cover)
      for(const y of [-.224,0,.224])assert(point(left,0,y).distanceTo(point(right,0,y))<.00001)
      const span=point(left,-.35).distanceTo(point(right,.35))
      high=Math.max(high,span)
      low=Math.min(low,span)
      for(const [s,which,name] of arms){
        const upper=pose(name+' sleeve'),fore=pose(name+' forearm')
        const wrist=point(pose(which),s*.346,-.059,-.074)
        assert(point(upper,0,.299).distanceTo(point(fore))<.0001,'Split elbow')
        assert(point(fore,0,.261).distanceTo(wrist)<.0001,'Open hand at '+i/120)
        if(i)peak=Math.max(peak,last.get(name).distanceTo(wrist)*120)
        last.set(name,wrist)
      }
      for(const m of parts)assert(m.instanceMatrix.array.every(Number.isFinite))
    }
    console.log({low,high,peak})
    assert(high>.674&&low<.52&&peak<1)
  })
})

test('The same instant reacts to the bus and the recording and can be replayed or held',()=>{
  visit(64,({read,pose,parts})=>{
    const snapshot=()=>parts.map(m=>pose(m.name).elements)
    read(.6,0,6,.13)
    const base=snapshot(),eye=pose(head)
    read(.6,0,6,.99)
    assert.notDeepEqual(snapshot(),base)
    read(.6,6,6,.13)
    assert(Math.abs(pose(head).elements[8]-eye.elements[8])>.28)
    read(370)
    read(.6,0,6,.13)
    assert.deepEqual(snapshot(),base)
    read(7,-3,4,.75,true)
    const still=snapshot()
    read(28,4,4,1,true)
    assert.deepEqual(snapshot(),still)
  })
})

test('Shop, vendor and coach keep their space on both grades and all four kerbs',()=>{
  for(let lane=0;lane<4;lane++){
    const pin=plots.find(p=>p.i===94&&p.lane===lane).at(3.82,11)
    visit(editions[2*lane],({parts,pose,read})=>{
      const basis=pin.matrix.clone().invert(),q=new Vector3()
      for(const x of [-5,0,5]){
        const eye=point(pin.matrix,x,1.59,5)
        const cam=new PerspectiveCamera(61,16/9,.1,200)
        cam.position.copy(eye)
        cam.lookAt(point(pin.matrix,0,1.27,0))
        cam.updateMatrixWorld()
        for(const t of [0,.65,2,4.7,5.6,7.7,9.9]){
          read(t,eye.x,eye.z,1,false,x<0)
          const whole=new Box3(),screen=new Box3()
          for(const p of parts){
            const world=pose(p.name),local=basis.clone().multiply(world)
            const v=p.geometry.attributes.position
            for(let j=0;j<v.count;j++){
              q.fromBufferAttribute(v,j).applyMatrix4(local)
              whole.expandByPoint(q)
              if(p.name!==lamp&&!p.name.endsWith(' · lamps')){
                assert(q.y>.929,'Counter hit by '+p.name)
                assert(q.x>-.317&&q.x<1.035&&q.y<1.937,'Frame hit by '+p.name)
              }
              if(p.name===cover||p.name===back)screen.expandByPoint(q.applyMatrix4(pin.matrix).project(cam))
            }
          }
          const {min:a,max:b}=whole
          assert(a.x>=-1.55&&b.x<=1.55&&a.z>=-.91&&b.z<=.91,JSON.stringify(whole))
          assert(a.y>=-.01&&a.y<=.004&&b.y<2.65)
          assert((screen.max.x-screen.min.x)*960>33,'Paper too narrow')
        }
      }
      read(0,pin.matrix.elements[12],pin.matrix.elements[14]+170)
      assert(parts.every(m=>m.count===0))
    },[pin])
  }
})
