// Project both animated pupils onto the angled television glass. Head
// angles alone miss the seat offset, neck motion and flattened sockets.
import assert from 'node:assert/strict'
import {Euler,Matrix4,Vector3} from 'three'
import {coach} from './album-listeners-fixture.mjs'
import {bodyProfile} from './companySurfaces.mjs'

await coach(({board,song,phrase,screens,deck,edges})=>{
  const origin=new Vector3(),ray=new Vector3()
  const sheet=new Matrix4(),cover=new Matrix4()
  const cues=[phrase(13,16.5)]
  const seen=new Set()
  let samples=0,onGlass=0,high=0,wide=0,contacts=0,cuts=0
  // Include the approach and release, when the hand slides beside
  // the page. A fingertip must never disappear into the print.
  function checkPage(fig,arm){
    const {leaf,corner,item}=fig.extras
    const mesh=fig.meshes[0],{skinIndex,position}=mesh.geometry.attributes
    const fingers=[]
    const bones=[arm.wrist,arm.index,arm.fingers,arm.thumb].map(b=>mesh.skeleton.bones.indexOf(b))
    for(let j=0;j<position.count;j++)if(bones.includes(skinIndex.getX(j)))fingers.push(j)
    return ()=>{
      if(leaf.position.z<.0031)return
      fig.root.updateMatrixWorld(true)
      sheet.copy(corner.matrixWorld).invert().multiply(mesh.matrixWorld)
      cover.copy(item.matrixWorld).invert().multiply(mesh.matrixWorld)
      for(const j of fingers){
        const p=mesh.applyBoneTransform(j,origin.fromBufferAttribute(position,j))
        const fold=ray.copy(p).applyMatrix4(sheet)
        if(fold.x>.054&&fold.x<.08&&Math.abs(fold.y)<.077&&Math.abs(fold.z)<.001)cuts++
        p.applyMatrix4(cover)
        const u=Math.abs(p.x)*.985+p.z*.17,w=p.z*.985-Math.abs(p.x)*.17
        if(u<.098&&Math.abs(p.y)<.082&&w<.007&&w>-.012)cuts++
      }
    }
  }
  for(const [name,x,row] of [
    ['Alma',-.944,4],['Danny',.944,2],['Linn',-.503,6],['Imani',.503,9],
    ['Vera',-.912,10],['Ruth',.503,6],['Frank',-.944,2],['Rae',-.944,3],
    ['Kit',-.503,5],['June',.912,10],['Dara',-.378,7],['Leo',-.503,5],
  ]){
    const ride=board([[name,x,row]],x>0)
    const {fig,seat}=ride.cast[0]
    const screen=screens.findLast(s=>x*s.x>0&&seat.z-s.z>.8)
    seen.add(screen)
    const plane=new Matrix4().makeRotationFromEuler(new Euler(.51,.154*Math.sign(x),0,'YXZ'))
      .setPosition(screen.x,screen.y,screen.z).invert()
    const {leaf,corner}=fig.extras
    const arm=fig.sleeves.find(a=>a.side===1)
    const check=leaf&&checkPage(fig,arm)
    let held=0,first=0,last=0,marked=0
    for(let i=0;i<162;i++){
      fig.swayX=.054*Math.sin(i*.093)
      fig.swayZ=-.058*Math.cos(i*.116)
      const actor=ride.tick(song(12+i/30,cues))
      check?.()
      if(actor?.q.listening?.kind!=='screen'||actor.q.listening.weight<.99)continue
      fig.root.updateMatrixWorld(true)
      let u=0,v=0
      for(const {gaze} of fig.portrait.eyes){
        origin.setFromMatrixPosition(gaze.matrixWorld).applyMatrix4(plane)
        ray.set(0,0,-1).transformDirection(gaze.matrixWorld).transformDirection(plane)
        assert.ok(ray.z<0,'looking behind the television')
        origin.addScaledVector(ray,-origin.z/ray.z)
        u+=origin.x*.5
        v+=origin.y*.5
      }
      if(held++<5)first+=u/5
      last=.8*last+.2*u
      if(leaf&&leaf.position.z>.011){
        const lift=(-leaf.rotation.y-.171)/.337
        const place=corner.localToWorld(origin.set(.087,.022-.071*lift,-.005))
        const tip=arm.index.localToWorld(ray.set(-.011,-.121,-.037).multiplyScalar(arm.palmScale))
        if(place.distanceTo(tip)<.012)marked++
      }
      samples++
      if(Math.abs(u)<.26&&Math.abs(v)<.102)onGlass++
      high=Math.max(high,Math.abs(v))
      wide=Math.max(wide,Math.abs(u))
    }
    assert.ok(held>32,name+' missed the English phrase')
    assert.ok(last-first>.05,name+' did not follow the line across the screen')
    if(leaf){
      assert.ok(marked>held*.72,name+' lost the page during the glance')
      assert.ok(leaf.position.z<.004,'release the page once the reader looks back')
      contacts+=marked
    }
    ride.end()
  }
  // Start a line halfway through a turn, then try braking while a
  // different reader has a finger out. Never pull through the page.
  for(const [name,brake] of [['Imani',false],['Danny',true]]){
    const ride=board([[name,-.944,6]])
    ride.bus.v=0
    const {fig,q}=ride.cast[0],{leaf}=fig.extras
    const arm=fig.sleeves.find(a=>a.side===1)
    const check=checkPage(fig,arm)
    const words=brake?cues:[]
    let turned=false,marked=false,peak=0,last
    for(let i=0;i<560;i++){
      const time=12+i/30
      if(brake&&i===64)ride.bus.gLong=-3.8
      const actor=ride.tick(song(time,words))
      if(!words.length&&leaf.rotation.y<-.45)words.push(phrase(time+.05,time+3.6))
      if(!words.length)continue
      check()
      if(actor&&leaf.rotation.y<-2.87)turned=true
      if(actor&&Math.abs(leaf.rotation.y+.508)<.025)marked=true
      const hand=arm.wrist.getWorldPosition(new Vector3())
      if(last)peak=Math.max(peak,30*hand.distanceTo(last))
      last=hand
      if(time>words[0].end+.7)break
    }
    assert.ok(brake?q.event==='rough':turned,'unfinished page turn or missed safety cue')
    assert.ok(marked&&peak<4&&leaf.position.z<.004,'abrupt or unfinished release')
    ride.end()
  }
  console.log('Projected gaze on the seven installed screens',{samples,onGlass,high,wide,contacts})
  assert.equal(seen.size,screens.length)
  assert.equal(cuts,0,'fingers crossed a sheet or the closed stack')
  assert.ok(onGlass>samples*.97&&high<.117&&wide<.28,'eyes drifted off the glass')

  // A measured swell lifts the toe. The existing ankle solver keeps
  // the heel down and the leg inside the occupied row.
  let minimum=1,maximum=0
  for(const side of [-1,1]){
    const ride=board([['Wes',.503*side,6]],side>0)
    ride.bus.v=0
    const {fig}=ride.cast[0]
    const leg=fig.legs.find(l=>l.side===-side),mesh=fig.meshes[0]
    const {skinIndex,position}=mesh.geometry.attributes
    const boot=mesh.skeleton.bones.indexOf(leg.shoe),ids=[]
    for(let i=0;i<position.count;i++)if(skinIndex.getX(i)===boot)ids.push(i)
    assert.ok(ids.length>50)
    let low=Infinity,high=0,rest=0,travel=0
    for(let i=0;i<108;i++){
      ride.tick(song(12+i/30,[],i<39?.19:.87))
      if(i<32)continue
      fig.root.updateMatrixWorld(true)
      let floor=1
      for(const j of ids){
        const p=origin.fromBufferAttribute(position,j).applyMatrix4(leg.shoe.matrixWorld)
        floor=Math.min(floor,p.y-deck)
      }
      low=Math.min(low,floor)
      high=Math.max(high,floor)
      const toe=origin.set(0,-.086,-.177).applyMatrix4(leg.shoe.matrixWorld)
      if(i===32)rest=toe.y
      travel=Math.max(travel,toe.y-rest)
    }
    minimum=Math.min(minimum,low)
    maximum=Math.max(maximum,travel)
    assert.ok(travel>.012&&travel<.034,'the boot never caught the swell')
    assert.ok(low>-.003&&high-low<.005,'lost the planted heel')
    ride.end()
  }
  console.log('Planted heel and toe travel in metres',{minimum,maximum})

  // Compare clothing, hands and belongings at the same depth on a
  // shared bench. Keep the original grip even while looking elsewhere.
  let grip=0,outer=0,clearance=1,rays=0
  for(const [name,other,side,kind] of [
    ['Alma','Mira',-1,'screen'],['June','Vera',1,'window'],['Ruth','Frank',-1,'window'],
    ['Dara','Leon',1,'window'],['Kit','Inez',1,'tap'],
  ]){
    const ride=board([[name,.944*side,6],[other,.503*side,6]],side>0)
    const [a,b]=ride.cast
    const left=bodyProfile(a.fig,a.seat,name),right=bodyProfile(b.fig,b.seat,other)
    const plane=(a.seat.x+b.seat.x)/2
    const edge=edges[a.part.activity]
    const hand=a.fig.sleeves.find(arm=>arm.side===(edge.hand??(a.part.look%2?1:-1)))
    let seen=false
    for(let i=0;i<210;i++){
      for(const p of ride.cast){
        p.fig.swayX=.042*Math.sin(i*.072)
        p.fig.swayZ=-.056*Math.sin(i*.086)
      }
      const p=ride.tick(song(12+i/30,kind==='screen'?cues:[],kind==='tap'&&i>36?.91:.25))
      if(p!==a||p.q.listening.kind!==kind)continue
      seen=true
      const palm=origin.set(-hand.side*(edge.round?.036:.027),-.059,edge.round?0:-.015)
      const corner=ray.set(hand.side*edge.half,edge.y,edge.z??0)
      grip=Math.max(grip,hand.wrist.localToWorld(palm).distanceTo(a.fig.extras.item.localToWorld(corner)))
      if(i%13)continue
      left.profile(-side,plane,i)
      right.profile(side,plane,i)
      for(let j=0;j<left.depth.length;j++){
        const gap=-left.depth[j]-right.depth[j]
        if(!Number.isFinite(gap))continue
        clearance=Math.min(clearance,gap)
        rays++
      }
    }
    assert.ok(seen,name+' missed the '+kind+' gesture')
    outer=Math.max(outer,left.outer.x)
    ride.end()
  }
  console.log('Shared bench and held objects',{rays,clearance,outer,grip})
  assert.ok(rays>30000&&clearance>0&&outer<1.185&&grip<.003,'contact or clearance on a crowded bench')
})
