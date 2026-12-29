import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {Box3,Matrix4,PerspectiveCamera,Vector3} from 'three'
import {createServer} from 'vite'

const vite=await createServer({configFile:false,appType:'custom',logLevel:'error',
  server:{watch:null,hmr:false,ws:false,middlewareMode:true},optimizeDeps:{noDiscovery:true}})
after(()=>vite.close())
const world=file=>vite.ssrLoadModule('/src/album/worlds/'+file+'.ts')
const {World,plots,pin}=await world('world')
const {places}=await world('places')
const {wharf}=await world('wharf')
const ports=[1,3,12,37,39,42,47,75,77,94,101,103]
const point=(m,x=0,y=0,z=0)=>new Vector3(x,y,z).applyMatrix4(m)
const plate='Painted harbour'
const barrow='Morning auction'
const scrap='First sprat'
function visit(number,check,pins=[pin(0,0,0)]){
  const w=new World(places.find(p=>p.number===number),0)
  const disposed=new Set()
  let parts
  try{
    const random=JSON.stringify(w.rng)
    wharf(w,w.assembly(w.grade(pins),95))
    assert.equal(JSON.stringify(w.rng),random)
    parts=w.site.root.children.filter(m=>m.isInstancedMesh)
    const named=s=>parts.find(m=>m.name===s)
    const pose=(name,index=0)=>{
      const m=named(name)
      assert(m&&m.count>index,'Missing '+name)
      const matrix=new Matrix4()
      m.getMatrixAt(index,matrix)
      return matrix
    }
    for(const item of [...parts,...parts.map(m=>m.geometry),...new Set(parts.map(m=>m.material))]){
      assert(!item.map,'The port signs should be reliefs')
      item.addEventListener('dispose',()=>disposed.add(item))
    }
    const read=(time,{reduced=false,x=0,z=6,small=false,energy=.48}={})=>{
      w.read({time,duration:180,progress:time/180,energy,preview:false},reduced)
      w.site.update({x,z,yaw:0},time,small,reduced)
    }
    read(2.5)
    check({w,parts,named,pose,read})
  }finally{w.site.dispose()}
  assert.equal(disposed.size,parts.length*2+new Set(parts.map(m=>m.material)).size)
}
test('Carved signs distinguish the twelve ports with no extra textures',()=>{
  const designs=[]
  let triangles=0,draws=0
  for(const n of ports)visit(n,({parts,named})=>{
    draws=Math.max(draws,parts.length)
    const size=parts.reduce((a,m)=>a+m.geometry.index.count/3,0)
    triangles=Math.max(size,triangles)
    const geo=named(plate).geometry
    assert(!designs.some(a=>a.length===geo.attributes.position.array.length&&
      a.every((v,i)=>v===geo.attributes.position.array[i])),n+' reuses another port’s sign')
    designs.push(geo.attributes.position.array)
    for(const o of parts){
      assert(o.geometry.attributes.position.array.every(Number.isFinite))
      const normals=o.geometry.attributes.normal,p=new Vector3()
      for(let i=0;i<normals.count;i++)assert(p.fromBufferAttribute(normals,i).length()>.95,'Flat triangle on '+o.name)
    }
  })
  console.log(ports.length+' signs, '+draws+' draws, up to '+triangles+' triangles')
  assert(draws<=12&&draws>=9)
  assert(triangles<=14000)
})
test('The hanging board catches the music and the seller looks up at the passing coach',()=>{
  visit(12,({read,parts,pose})=>{
    const shot=()=>parts.map(m=>m.count?pose(m.name).elements:null)
    const look=(x,energy)=>{
      read(2.1,{x,z:5,energy})
      return {sign:pose(plate),face:pose('Salt beard'),all:shot()}
    }
    const left=look(-4,0)
    const right=look(4,0)
    assert(Math.abs(left.face.elements[8]-right.face.elements[8])>.36,'Keeper loses sight of coach')
    assert.notDeepEqual(look(-4,1).sign.elements,left.sign.elements)
    read(25)
    assert.deepEqual(look(-4,0).all,left.all)
    read(2,{reduced:true,x:-3})
    const still=shot()
    read(77,{reduced:true,x:3,energy:1})
    assert.deepEqual(shot(),still)
  })
})
test('A gloved hand offers one fish to the gull and the gull carries it away',()=>{
  visit(94,({named,pose,read,parts})=>{
    let hand=0,snatch=0,beak=0,swallow=0,peak=0,prior,bend=0,clearance=1
    for(let i=0;i<1320;i++){
      read(i/120)
      const upper=pose('Oilskin shoulder'), fore=pose('Waxed cuff'), glove=pose('Fisher’s glove')
      const a=point(pose('Shore leave'),.216,.502,.041),b=point(upper,0,.319),c=point(fore,0,.29)
      assert(a.distanceTo(point(upper))<.0001,'Dislocated shoulder')
      assert(b.distanceTo(point(fore))<.0001,'Open elbow')
      assert(c.distanceTo(point(glove))<.0001,'Broken wrist at '+i/120)
      bend=Math.max(bend,c.clone().sub(b).angleTo(point(glove,1).sub(c)))
      if(prior)peak=Math.max(peak,c.distanceTo(prior)*120)
      if(i%8===0){
        const p=new Vector3()
        for(const part of ['Waxed cuff','Fisher’s glove']){
          const positions=named(part).geometry.attributes.position,m=pose(part)
          for(let k=0;k<positions.count;k++){
            p.fromBufferAttribute(positions,k).applyMatrix4(m)
            const d=Math.hypot(p.x-.239,p.z-.107)
            if(d<.175)clearance=Math.min(clearance,p.y-1.075)
            if(Math.abs(d-.172)<.004&&p.z>.107)assert(p.y>1.067+.05*(p.z-.107)/.172,'Cuff clips tray')
          }
        }
      }
      prior=c
      for(const m of parts)if(m.count)assert(m.instanceMatrix.array.every(Number.isFinite),m.name)
      if(!named(scrap).count){swallow++;continue}
      const fish=point(pose(scrap))
      const close=point(pose(scrap),-.121).distanceTo(point(glove,.118,.022))<.0004
      const caught=fish.distanceTo(point(pose('Red spot'),-.176,-.016,0))<.0004
      if(close&&!caught)hand++
      if(caught&&!close)beak++
      if(close&&caught)snatch++
      assert(close||caught,'Flying bait')
    }
    console.log({hand,snatch,beak,swallow,peak,bend:bend*180/Math.PI,clearance})
    assert(peak<1.45&&bend<Math.PI/6&&clearance>.003)
    assert(hand>220&&beak>64&&snatch>20&&swallow>200)
  })
})
test('No part clips a kerb, touches a post, floats or trails off after the coach',()=>{
  for(const lane of [0,1,2,3]){
    const lot=plots.find(p=>p.lane===lane&&p.i===96)
    const site=lot.at(3.87,12)
    visit(ports[lane*3],({parts,named,pose,read})=>{
      const basis=site.matrix.clone().invert()
      for(const x of [-4.5,0,4.5]){
        const eye=point(site.matrix,x,1.58,5.2)
        const camera=new PerspectiveCamera(64,16/9,.04,280)
        camera.position.copy(eye)
        camera.lookAt(point(site.matrix,0,1.41,0))
        camera.updateMatrixWorld()
        for(const t of [0,.7,1.74,3.52,4.13,5.95,7.43,9.26]){
          const small=x<0
          read(t,{x:eye.x,z:eye.z,small,energy:1})
          const whole=new Box3(),sign=new Box3()
          const board=new Box3(new Vector3(-.56,-.764,-.054),new Vector3(.56,-.132,.088))
          const toBoard=pose(plate).invert().multiply(site.matrix),tmp=new Vector3()
          for(const m of parts){
            if(!m.count&&m.name===scrap)continue
            const matrix=pose(m.name),local=basis.clone().multiply(matrix)
            const p=m.geometry.attributes.position
            for(let i=0;i<p.count;i++){
              const q=new Vector3().fromBufferAttribute(p,i)
              if(m===named(plate))sign.expandByPoint(q.clone().applyMatrix4(matrix).project(camera))
              q.applyMatrix4(local)
              whole.expandByPoint(q)
              if(m!==named(barrow)&&!m.name.endsWith(' · lamps')){
                assert(Math.abs(q.x-1.25)>.06||Math.abs(q.z+.38)>.06,'Right post')
                assert(Math.abs(q.x+1.16)>.06||Math.abs(q.z+.38)>.06,'Left post')
                if(m!==named(plate)&&q.y>1.57){
                  assert(!board.containsPoint(tmp.copy(q).applyMatrix4(toBoard)),m.name+' hits sign')
                  assert(Math.hypot(q.x+.627,q.y-2.016,q.z-.207)>.14,'Left lamp')
                  assert(Math.hypot(q.x-1.25,q.y-1.677,q.z-.112)>.14,'Right lamp')
                }
              }
            }
          }
          const {min:a,max:b}=whole
          assert(a.x>=-1.55&&b.x<=1.55&&a.z>=-.91&&b.z<=.91,JSON.stringify(whole))
          assert(a.y>=-.01&&a.y<=.004&&b.y<2.65,JSON.stringify(whole))
          assert((sign.max.x-sign.min.x)*960>44&&(sign.max.y-sign.min.y)*540>44)
        }
      }
      read(0,{x:0,z:site.matrix.elements[14]+210})
      assert(parts.every(m=>!m.count))
    },[site])
  }
})
