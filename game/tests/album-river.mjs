import assert from 'node:assert/strict'
import {after,test} from 'node:test'
import {Matrix4,PerspectiveCamera,Vector3} from 'three'
import {createServer} from 'vite'

const vite=await createServer({configFile:false,logLevel:'error',appType:'custom',
  server:{watch:null,hmr:false,ws:false,middlewareMode:true},optimizeDeps:{noDiscovery:true}})
after(()=>vite.close())
const load=path=>vite.ssrLoadModule('/src/'+path+'.ts')
const {World,plots}=await load('album/worlds/world')
const {littleSunGorge:place}=await load('album/worlds/songs/little-sun-gorge')
const {drop}=await load('album/worlds/ground')
const {Landmark}=await load('album/saloon/landmarks')
const {portrait,PictureShow}=await load('album/saloon/picture')
const {edit}=await load('album/saloon/cuts')
const {FIFTH,MADISON,half,elevation,latitude}=await load('manhattan/line')
const left={x:-.944,y:1.747,z:.31}
const water=z=>elevation(z)+.17-drop('river')
const point=m=>new Vector3().setFromMatrixPosition(m)
const bank=plots.find(p=>p.i===92&&p.lane===1)
const base=point(bank.at(13.1,2.3,1,-drop('river')).matrix)
const close=(a,b,eps=.001)=>assert(Math.abs(a-b)<eps,`${a} ≠ ${b}`)

test('75 · the main portrait retains its exact 13M lens and the window keeps priority',()=>{
  const bus={x:-4.55,z:-2941.4,y:elevation(-2941.4),yaw:Math.PI,v:0}
  const shot=portrait(75,bus,8.75)
  assert.deepEqual(shot.subject.toArray(),[60.9,elevation(-2944.4)+(7.6-.021*41),-2944.4])
  assert.deepEqual(shot.station.toArray(),[11.3,elevation(-2944.4)+6.71,-2944.4])
  close(shot.width,63.55)
  const view=new Landmark(left)
  view.update(75,bus,1,0)
  assert.deepEqual(view.point,{x:60.9,y:elevation(-2944.4)+7.6,z:-2944.4})
})

test('75 · every eight-second cut has an anchor along the two avenues',()=>{
  // Independent 4 m samples of the straights at the default left window.
  // A fresh look represents a new glance, not a cut during an existing one.
  const survey=[]
  for(const v of [0,8,11,13.41]){
    let samples=0,suns=0,banks=0,primary=0,extras=0
    for(const c of [-1,1]){
      const centre=c<0?FIFTH:MADISON
      const x=centre+c*(half(centre)-1.96),yaw=c<0?Math.PI:0
      for(let z=latitude(96)+16;z<=latitude(59)-16;z+=4){
        const road={x,y:elevation(z),z,v,yaw}
        samples++
        const shot=portrait(75,road,8)
        if(shot?.width>60)suns++
        else if(shot){
          banks++
          const end=z-c*v*8
          const furthest=Math.max(Math.abs(z-shot.subject.z),Math.abs(end-shot.subject.z))
          assert(Math.hypot(shot.subject.x-x,furthest)<284*.69,'outside low-detail range')
        }
        const view=new Landmark(left)
        view.update(75,road,1,0)
        if(!view.point)continue
        assert((view.point.x-x)*c<0,'look across aisle')
        if(view.point.y>elevation(view.point.z)+5)primary++
        else extras++
      }
    }
    survey.push({v,samples,suns,banks,primary,extras})
  }
  console.table(survey)
  assert.equal(survey[1].suns,979)
  assert.equal(survey[1].primary,540)
  assert(survey[1].extras>380,'no new window view between the suns')
  for(const row of survey)assert.equal(row.suns+row.banks,row.samples)
})

function gorge(check){
  const w=new World(place,0)
  const bus={x:-4.55,z:base.z,v:0,yaw:Math.PI}
  try{
    for(const _ of place.build(w))void _
    const read=(time,reduced=false,small=false)=>{
      w.read({time,progress:time/place.duration,duration:place.duration,energy:.37,preview:false},reduced)
      w.site.update(bus,time,small,reduced)
    }
    function pose(name){
      const obj=w.site.root.getObjectByName(name)
      assert(obj?.visible&&obj.count,name+' missing from the bank')
      for(let i=0;i<obj.count;i++){
        const m=new Matrix4()
        obj.getMatrixAt(i,m)
        if(point(m).distanceTo(base)<7)return m
      }
      assert.fail(name+' too far from the bank')
    }
    check(read,pose,bus,w)
  }finally{w.site.dispose()}
}

const stem='Amber reed',dropName='Sun caught at the tip · lamps',ring='Rings under the reed · lamps'
test('75 · the bead hangs from a swaying tip, falls under gravity and strikes the graded water',()=>{
  gorge((read,pose,bus)=>{
    const release=65.57
    read(release-.47)
    const earlier=pose(stem)
    for(const t of [release-.47,release-.19,release]){
      read(t)
      const tip=new Vector3(1.26,3.61,.72).applyMatrix4(pose(stem))
      const contact=new Vector3(0,.28,0).applyMatrix4(pose(dropName))
      assert(contact.distanceTo(tip)<.002,'droplet came loose before release')
    }
    assert(!earlier.equals(pose(stem)),'reed is still')
    const at=t=>{read(t);return point(pose(dropName))}
    const releasePos=at(release)
    const a=at(release+.2),b=at(release+.4),c=at(release+.6)
    close((a.y-2*b.y+c.y)/.04,-9.81,.003)
    close(a.x+c.x,2*b.x)
    close(a.z+c.z,2*b.z)
    const fall=Math.sqrt((releasePos.y-water(releasePos.z)-.086)/4.905)
    const hit=at(release+fall)
    close(hit.y,water(hit.z)+.086)
    read(release+fall+.23)
    const first=pose(ring)
    assert(point(first).distanceTo(hit)<.001)
    read(release+fall+.63)
    const later=pose(ring)
    assert(new Vector3().setFromMatrixScale(later).x>new Vector3().setFromMatrixScale(first).x)
    for(const s of [-1,1]){
      const edge=new Vector3(s,0,0).applyMatrix4(later)
      close(edge.y,water(edge.z)+.086)
    }
    read(213)
    read(release+fall+.63,false,true)
    assert.deepEqual(pose(ring).elements,later.elements,'seek or quality switch altered the ripple')
    read(22,true)
    const still=pose(stem)
    const suspended=new Vector3(0,.28,0).applyMatrix4(pose(dropName))
    assert(suspended.distanceTo(new Vector3(1.26,3.61,.72).applyMatrix4(still))<.002)
    read(181,true)
    assert.deepEqual(pose(stem).elements,still.elements,'reduced motion')
    bus.z+=181
    read(release,false,true)
    assert(point(pose(dropName)).distanceTo(releasePos)<.001,'low-detail portrait lost the bead')
  })
})

test('75 · the moving lens keeps the reed and its waterline inside the frame',()=>{
  gorge((read,pose,bus)=>{
    const shot=edit(75,place.duration,[],0).find(s=>s.kind==='portrait')
    const screen=new PictureShow({bus,foot:{sitting:true,walk:{active:false}},model:{setDriverView(){}}})
    const camera=new PerspectiveCamera(45,16/9,.02,500)
    for(let i=0;i<=48;i++){
      const time=shot.start+(shot.end-shot.start)*i/48
      read(time)
      screen.update({time,number:75},shot)
      assert.equal(screen.shotName,'portrait')
      assert(screen.pose(camera))
      const tip=new Vector3(1.26,3.61,.72).applyMatrix4(pose(stem))
      if((time>62&&time<63.12)||(time>66.46&&time<68.35)){
        const rim=new Vector3(0,0,.91).applyMatrix4(pose(ring)).project(camera)
        assert(rim.y>-.96,'waterline clipped at '+time)
      }
      for(const p of [tip,base.clone(),base.clone().add(new Vector3(0,4.64,0))]){
        p.project(camera)
        assert(Math.abs(p.x)<.81&&Math.abs(p.y)<.93&&Math.abs(p.z)<1)
      }
    }
  })
})
