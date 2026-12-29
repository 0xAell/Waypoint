import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Vector3} from 'three'

const app=await createServer({configFile:false,logLevel:'error',appType:'custom',
  server:{watch:null,hmr:false,ws:false,middlewareMode:true},optimizeDeps:{noDiscovery:true}})
const requested=process.argv.slice(2).map(Number)
try{
  const {places}=await app.ssrLoadModule('/src/album/worlds/index.ts')
  const {World,plots}=await app.ssrLoadModule('/src/album/worlds/world.ts')
  const bus={x:-4.1,z:-2941.4,yaw:Math.PI}
  const select=places.filter(p=>!requested.length||requested.includes(p.number))
  if(requested.length)assert.equal(select.length,requested.length)
  let checks=0,instances=0,objects=0
  for(const p of select){
    // Exclude service traffic, skin, road and sky. This test requires
    // change in the art itself while the bus remains at the same kerb.
    const w=new World(p,0)
    const steps=p.build(w)
    if(steps)while(!steps.next().done){}
    const duration=p.duration||200
    const stamp=(time,paused=false,reduced=false)=>{
      w.read({time,progress:time/duration,duration,energy:.47,paused,preview:false},reduced)
      w.site.update(bus,time,reduced,reduced)
      const state=[]
      w.site.root.traverse(o=>{
        if(!o.instanceMatrix)return
        state.push(o.visible?o.count:0)
        if(!o.visible)return
        assert(o.count<=o.instanceMatrix.count,p.id+' exceeded transform capacity for '+o.name)
        const a=o.instanceMatrix.array
        for(let i=0;i<o.count*16;i++){
          if(!Number.isFinite(a[i]))throw Error(p.id+' '+o.name+' at '+time)
          state.push(a[i])
        }
        instances+=o.count
      })
      checks++
      return state
    }
    const different=(a,b)=>a.length!==b.length||a.some((v,i)=>Math.abs(v-b[i])>.0001)
    const one=stamp(duration*.11),two=stamp(duration*.547),three=stamp(duration*.87)
    assert(one.length>34,p.id+' empty at departure')
    assert(different(one,two)||different(one,three),p.id+' lacks movement')
    assert(!different(two,stamp(duration*.547,true)),p.id+' paused pose drift')
    assert(!different(one,stamp(duration*.11)),p.id+' seek drift')
    const fixed=stamp(duration*.34,false,true)
    stamp(duration*.741,false,true)
    assert(!different(fixed,stamp(duration*.34,true,true)),p.id+' reduced motion drift')
    if(p.number===21){
      const door=w.site.root.getObjectByName('The missing oak door')
      stamp(205)
      assert(!door.visible)
      stamp(226)
      assert(door.visible&&door.count)
      stamp(44)
      assert(!door.visible)
    }
    if(p.number===23){
      const lift=w.site.root.getObjectByName('Rose lift')
      stamp(89)
      const start=lift.instanceMatrix.array[13]
      stamp(104)
      assert(start-lift.instanceMatrix.array[13]>18,'Lift did not descend on cue')
    }
    if(p.number===39){
      const platter=w.site.root.getObjectByName('Platter and grooves')
      const matrix=(time)=>{
        stamp(time)
        assert(platter.visible&&platter.count)
        return platter.instanceMatrix.array.slice(0,16)
      }
      const a=matrix(57.11)
      assert(!different(a,matrix(65.93)),'Platter drifted during the hold')
      assert(different(a,matrix(72.31)),'Platter did not resume')
      assert(!different(a,matrix(61.31)),'Seek changed the stopped groove')
    }
    if(p.number===43){
      const boards=w.site.root.getObjectByName('Scorched bridge planks')
      stamp(15)
      const before=boards.count
      assert(before>0&&before%23===0)
      stamp(23)
      assert(boards.visible&&boards.count<before,'Bridge did not break up in stages')
      stamp(32)
      assert(!boards.visible,'Scorched boards below the surface are still drawn')
      stamp(16)
      assert(boards.visible&&boards.count===before,'Bridge was not restored on seek')
    }
    if(p.number===45){
      // Read the actual instance transforms in local board squares.
      // Each answer must end at the diagonally opposite square.
      const bone=w.site.root.getObjectByName('Bone knight'),jet=w.site.root.getObjectByName('Jet knight')
      const anchor=plots.find(p=>p.i===95&&p.lane===1).at(26.973,12.917,1,-.117,-.117).matrix.invert()
      const square=piece=>{
        for(let i=0;i<piece.count;i++){
          const {x,z}=new Vector3().fromArray(piece.instanceMatrix.array,i*16+12).applyMatrix4(anchor)
          if(Math.abs(x)<14&&Math.abs(z)<14){
            return [x,z].map(v=>{
              const q=v/3.319+3.5
              assert(Math.abs(q-Math.round(q))<.0001&&q>-.001&&q<7.001,'Knight missed its target square')
              return Math.round(q)
            })
          }
        }
        throw Error('No knight on the departure board')
      }
      let last
      for(const time of [2,21,31,41,55,73,86,96,119,131,148,161,175,186,203]){
        stamp(time)
        const a=square(bone),b=square(jet)
        assert(a[0]+b[0]===7&&a[1]+b[1]===7)
        if(last)assert((last[0]-a[0])**2+(last[1]-a[1])**2===5,'Illegal knight move')
        last=a
      }
    }
    if(p.number===46){
      const pour=w.site.root.getObjectByName('Ribbon of tea')
      for(const t of [16.37,59.17,72.93,143.13,156.91]){
        stamp(t-2)
        assert(!pour.visible)
        stamp(t+1)
        assert(pour.visible&&pour.count)
        stamp(t+6)
        assert(!pour.visible)
        assert.equal(w.brush.sparks.value,0,'Rain still falling after the pour')
      }
    }
    if(p.number===47){
      const small=w.site.root.getObjectByName('Smaller ember · lamps')
      const large=w.site.root.getObjectByName('Last ember · lamps')
      stamp(163)
      assert(small.visible&&large.visible)
      stamp(180)
      assert(!small.visible&&large.visible)
      stamp(204)
      assert(!small.visible&&!large.visible)
    }
    if(p.number===49){
      const notes=w.site.root.getObjectByName('Seven lights · lamps')
      stamp(44)
      const first=notes.count
      assert(first>0)
      stamp(141)
      assert.equal(notes.count,first*7)
      stamp(170)
      assert(!notes.visible)
    }
    if(p.number===55){
      const eye=w.site.root.getObjectByName('Silver needle')
      const threads=[-1,1].map(s=>w.site.root.getObjectByName('Thread '+s+' · lamps'))
      const tip=new Vector3(),axis=new Vector3(),target=new Vector3()
      for(const t of [13,89,108,180,195,200,209,221,229,241,248]){
        stamp(t)
        // A retained cylinder has unit length along its local Y.
        // Its transformed +Y endpoint meets the centre of the eye.
        target.fromArray(eye.instanceMatrix.array,12)
        for(const strand of threads){
          let gap=Infinity
          for(let j=0;j<strand.count;j++){
            const matrix=strand.instanceMatrix.array
            tip.fromArray(matrix,j*16+12).addScaledVector(axis.fromArray(matrix,j*16+4),.5)
            gap=Math.min(gap,target.distanceTo(tip))
          }
          assert(gap<.001,'Loose thread at '+t+'s')
        }
      }
    }
    if(p.number===56){
      const top=w.site.root.getObjectByName('Emptying surface'),bottom=w.site.root.getObjectByName('Filling surface')
      for(let k=0;k<=20;k++){
        stamp(16.01+(141.83-16.01)*k/20)
        const a=top.instanceMatrix.array,b=bottom.instanceMatrix.array
        const r=Math.hypot(a[0],a[1],a[2])
        assert(Math.abs(r-Math.hypot(b[0],b[1],b[2]))<.00001)
        const fraction=(r**3-.139**3)/(5.19**3-.139**3)
        assert(Math.abs(fraction-(1-k/20))<.00001,'Hourglass lost sand')
      }
    }
    if(p.number===57){
      const studs=[-1,1].map(s=>w.site.root.getObjectByName('Four fading studs '+s+' · lamps'))
      stamp(61)
      assert(studs.every(s=>s.visible&&s.count%4===0))
      stamp(93)
      assert(!studs[0].visible&&studs[1].visible)
      stamp(179)
      assert(studs.every(s=>!s.visible))
    }
    if(p.number===59){
      const craft=w.site.root.getObjectByName('Photograph capsule')
      const roots=w.site.root.children.filter(m=>m.name==='Radiator foil')
      const scale=m=>Math.hypot(...m.instanceMatrix.array.slice(0,3))
      for(const t of [35,119,143,155,158.2,164,170,181,193]){
        stamp(t)
        const pos=new Vector3().fromArray(craft.instanceMatrix.array,12)
        for(const wing of roots){
          let shortest=Infinity
          for(let j=0;j<wing.count;j++)shortest=Math.min(shortest,
            pos.distanceTo(new Vector3().fromArray(wing.instanceMatrix.array,j*16+12)))
          assert(Math.abs(shortest-Math.hypot(1.51,.517)*scale(craft))<.0005,'Detached radiator')
        }
        if(t===164)assert(scale(craft)<.044)
        if(t>=181||t<135)assert(Math.abs(scale(craft)-1)<.0001)
      }
    }
    if(p.number===60){
      const strings=[1,2,3].map(i=>w.site.root.getObjectByName('Protector '+i))
      for(const t of [49,62,81,103,125,157,211]){
        stamp(t)
        assert(strings.every(m=>m.visible===(t===62||t===81||t>=125)))
      }
    }
    if(p.number===62){
      const heirs=['First son • sword','Second son • fortune','Third son • wildflower'].map(n=>w.site.root.getObjectByName(n))
      const atHome=m=>Math.hypot(...m.instanceMatrix.array.slice(0,3))>.9
      for(const [t,n] of [[20,3],[76,0],[128.8,1],[148.2,2],[194.5,3]]){
        stamp(t)
        assert.equal(heirs.filter(atHome).length,n)
      }
    }
    if(p.number===63){
      const gap=()=>{
        const spans=[-1,1].map(s=>w.site.root.getObjectByName('Counterweight and deck '+s))
        const dist=(n,a,b)=>{
          const c=new Vector3().fromArray(a,12)
          c.addScaledVector(new Vector3().fromArray(a,0),n)
          return c.distanceTo(new Vector3().fromArray(b,12))
        }
        for(const [i,s] of [-1,1].entries()){
          const deck=spans[i].instanceMatrix.array
          const flask=w.site.root.getObjectByName('Elixir '+s).instanceMatrix.array
          assert(dist(-s*9.27,deck,flask)<.001,'A flask detached from its span')
        }
        return 2*Math.abs(spans[0].instanceMatrix.array[1])
      }
      for(const t of [31,95,116,137]){
        stamp(t-6.31)
        assert(gap()<.001)
        stamp(t)
        assert(gap()>1.7)
      }
    }
    if(p.number===64){
      const inbound=w.site.root.getObjectByName('Returning lamp')
      const outbound=w.site.root.getObjectByName('Outbound lamp')
      for(const t of [31,107,167,183]){
        stamp(t)
        assert(inbound.instanceMatrix.array[13]-outbound.instanceMatrix.array[13]>17)
      }
    }
    if(p.number===65){
      const fish=w.site.root.getObjectByName('Silver answer')
      const stone=w.site.root.getObjectByName('Thrown stone')
      for(const [item,at] of [[fish,39.45],[fish,139.76],[stone,120.73]]){
        const h=t=>{
          stamp(t)
          assert(item.visible)
          return item.instanceMatrix.array[13]
        }
        const delta=.23
        assert(Math.abs((h(at-delta)+h(at+delta)-2*h(at))/(delta**2)+9.81)<.002)
      }
      stamp(121)
      assert(!w.site.root.getObjectByName('Moonlit spray · lamps').visible)
      stamp(121.5)
      assert(w.site.root.getObjectByName('Moonlit spray · lamps').visible)
    }
    if(p.number===66){
      const petals=w.site.root.getObjectByName('Four cherry petals')
      const city=w.site.root.getObjectByName('The city in her pocket')
      for(const t of [75.91,89.63,167.93,181.69]){
        stamp(t-3)
        const y=petals.instanceMatrix.array[13]
        stamp(t)
        assert(petals.visible&&y-petals.instanceMatrix.array[13]>6.93)
        stamp(t+4)
        assert(!petals.visible&&city.visible)
      }
    }
    if(p.number===67){
      const digits=w.site.root.getObjectByName('Articulated fingers')
      const tips=w.site.root.getObjectByName('Smooth fingertips')
      const lights=w.site.root.getObjectByName('A palmful of fireflies')
      for(const t of [3,61,90,155,171]){
        stamp(t)
        assert(digits.count%14===0&&digits.count>=28&&tips.count*14===digits.count*5)
        assert(lights.count%41===0)
      }
    }
    if(p.number===69){
      const steps=w.site.root.getObjectByName('A hundred footsteps · lamps')
      for(const t of [40,81.31,109]){
        stamp(t)
        assert(steps.visible&&steps.count>=100&&steps.count%100===0)
      }
      stamp(60)
      assert(!steps.visible)
    }
    if(p.number===70){
      const wing=w.site.root.getObjectByName('Eight flight feathers 1')
      for(const start of [36.19,115.49]){
        for(let j=0;j<8;j++){
          stamp(start+j*4.541+2.13)
          let count=0
          for(let k=0;k<8;k++){
            const a=wing.instanceMatrix.array
            if(Math.hypot(a[k*16],a[k*16+1],a[k*16+2])>.5)count++
          }
          assert.equal(count,j+1)
        }
      }
    }
    if(p.number===71){
      const swan=w.site.root.getObjectByName('Folded swan')
      for(const t of [145,164,230,255]){
        stamp(t)
        assert.equal(swan.visible,t===164||t===230)
      }
    }
    if(p.number===72){
      const clay=w.site.root.getObjectByName('Thirteen clay shards')
      const tips=w.site.root.getObjectByName('Thirteen green branches')
      stamp(102)
      assert(clay.count%13===0&&clay.visible&&!tips.visible)
      assert.equal(clay.instanceMatrix.array[5],1)
      stamp(106)
      assert(clay.instanceMatrix.array[5]<.7&&!tips.visible)
      stamp(192)
      assert(tips.count%13===0&&tips.visible)
    }
    if(p.number===74){
      const paper=w.site.root.getObjectByName('Letter from the night')
      const wings=[-1,1].map(s=>w.site.root.getObjectByName('Velvet wing '+s))
      for(const t of [40,65,72,75,88,103,146,160]){
        stamp(t)
        for(const [i,s] of [-1,1].entries()){
          const a=paper.instanceMatrix.array
          const root=new Vector3().fromArray(a,12)
          for(const [k,n] of [s*5.31,1.39,-.13].entries())root.addScaledVector(new Vector3().fromArray(a,4*k),n)
          assert(root.distanceTo(new Vector3().fromArray(wings[i].instanceMatrix.array,12))<.001,'Detached wing')
        }
      }
    }
    if(p.number===76){
      const seams=w.site.root.getObjectByName('Eighteen resin seams · lamps')
      const cone=w.site.root.getObjectByName('The last cone')
      stamp(55)
      assert(!seams.visible)
      stamp(84)
      assert(seams.visible&&seams.count%6===0)
      const first=seams.count
      stamp(139)
      assert.equal(seams.count,first*3)
      const h=t=>{stamp(t);return cone.instanceMatrix.array[13]}
      assert(Math.abs((h(119.93)+h(120.91)-2*h(120.42))/.49**2+9.81)<.001)
    }
    if(p.number===77){
      const panes=[0,1,2].map(n=>w.site.root.getObjectByName('Rose row '+n))
      const eye=w.site.root.getObjectByName('Morning jewel')
      const radii=t=>{
        stamp(t)
        const centre=new Vector3().fromArray(eye.instanceMatrix.array,12)
        return panes.map(piece=>{
          assert(piece.visible&&piece.count===eye.count*12)
          return centre.distanceTo(new Vector3().fromArray(piece.instanceMatrix.array,12))
        })
      }
      const a=radii(25),b=radii(115),c=radii(195)
      for(let j=0;j<3;j++){
        assert(b[j]>a[j]+1)
        assert(Math.abs(c[j]-a[j])<.001)
      }
    }
    if(p.number===78){
      const petals=w.site.root.getObjectByName('White tepals')
      const frost=w.site.root.getObjectByName('Forty rays of frost · lamps')
      stamp(4)
      assert(petals.count%6===0&&petals.visible&&!frost.visible)
      const y=petals.instanceMatrix.array[13]
      stamp(101)
      assert(petals.instanceMatrix.array[13]>y+10&&frost.visible)
    }
    if(p.number===79){
      const bolts=[0,1,2].map(n=>w.site.root.getObjectByName('Deadbolt '+n))
      const panel=w.site.root.getObjectByName('Sliding panel -1')
      const points=t=>{
        stamp(t)
        return [...bolts,panel].map(piece=>new Vector3().fromArray(piece.instanceMatrix.array,12))
      }
      const shut=points(9)
      for(const [t,n] of [[17.39,1],[18.39,2],[19.39,3],[74,0],[82.19,3],[195,0]]){
        const moved=points(t)
        assert.equal(moved.filter((pt,j)=>pt.distanceTo(shut[j])>4.11).length,n)
      }
      for(const t of [42,97,162])assert(Math.abs(points(t)[3].distanceTo(shut[3])-8.239)<.001)
    }
    if(p.number===80){
      const panes=[0,1,2].map(n=>w.site.root.getObjectByName('Courtyard responses '+n+' · lamps'))
      const sum=t=>{
        stamp(t)
        return panes.reduce((n,p)=>n+(p.visible?p.count:0),0)
      }
      assert.equal(sum(51),0)
      const one=sum(52.79)
      assert(one>0)
      for(const [t,n] of [[64.37,12],[94,36],[136,0],[142,0],[143.93,1],[182,36]]){
        assert.equal(sum(t),one*n)
      }
    }
    if(p.number===81){
      const eye=w.site.root.getObjectByName('Wayfinding needle')
      const thread=w.site.root.getObjectByName('Fourteen embroidered stitches · lamps')
      const tip=new Vector3(),v=new Vector3()
      for(const t of [4,19,29,37,48,61,74,97,113,142,150,151,159,171]){
        stamp(t)
        const centre=new Vector3().fromArray(eye.instanceMatrix.array,12)
        const a=thread.instanceMatrix.array
        let gap=Infinity
        for(let j=0;j<thread.count;j++){
          tip.fromArray(a,j*16+12).addScaledVector(v.fromArray(a,j*16+4),.5)
          gap=Math.min(gap,centre.distanceTo(tip))
        }
        assert(gap<.001,'Red thread missed the eye at '+t)
      }
    }
    if(p.number===82){
      const banks=[-1,1].map(s=>w.site.root.getObjectByName('Drifting bank '+s))
      const homes=[-1,1].map(s=>w.site.root.getObjectByName('House on the ice '+s))
      const off=[-1,1].map(s=>w.site.root.getObjectByName('House on the ice '+s+' · lamps'))
      for(const [t,minimum,n] of [[8,0,0],[35,3.7,1],[57,10.6,2]]){
        stamp(t)
        for(const [j,home] of homes.entries())assert.deepEqual(home.instanceMatrix.array,banks[j].instanceMatrix.array)
        const [a,b]=homes.map(p=>new Vector3().fromArray(p.instanceMatrix.array,12))
        assert(a.distanceTo(b)>=minimum)
        if(t===8)assert(a.distanceTo(b)<.001)
        assert.equal(off.filter(p=>p.material.color.r<.01).length,n)
      }
    }
    if(p.number===83){
      const drums=[-1,1].map(s=>w.site.root.getObjectByName('Printing drum '+s))
      const paper=w.site.root.getObjectByName('Seventeen sheets')
      const direction=m=>new Vector3().fromArray(m.instanceMatrix.array,0)
      for(const start of [57.917,105.917,153.917]){
        stamp(start-.1)
        assert(!paper.visible)
        stamp(start+3)
        assert(paper.visible)
        const before=drums.map(direction)
        stamp(start+3.1)
        for(let k=0;k<2;k++){
          const a=direction(drums[k]).angleTo(before[k])
          assert(Math.abs(a*(k===0?3.919:1.9595)-.2919)<.0001,'Drums slipped')
        }
        stamp(start+21)
        assert(!paper.visible)
      }
    }
    if(p.number===84){
      const cloth=w.site.root.getObjectByName('Velvet folds')
      for(const t of [8.4,39,44,62,72,129,145,247.3,269,277]){
        stamp(t)
        assert(cloth.count%36===0)
        const hem=(j,edge)=>{
          const a=cloth.instanceMatrix.array
          return new Vector3().fromArray(a,j*16+12).addScaledVector(new Vector3().fromArray(a,j*16),.893*.5*edge)
        }
        for(let j=0;j<36;j++)if(j%18)assert(hem(j,-1).distanceTo(hem(j-1,1))<.001,'Velvet seams parted')
        const opening=hem(17,1).distanceTo(hem(35,1))
        if([8.4,247.3,277].includes(t))assert(opening<.001)
        if(t===145)assert(opening>17)
      }
    }
    if(p.number===85){
      const bodies=[0,1,2,3].map(j=>w.site.root.getObjectByName('Circling car '+j))
      const tyres=[0,1].map(side=>w.site.root.getObjectByName('Rolling wheels '+side))
      const cups=w.site.root.getObjectByName('Two paper coffees')
      for(const t of [3,19.03,38,55.97,63.9,97,109,126,188]){
        stamp(t)
        assert.equal(cups.visible,t>=55.97&&t<=97)
        for(const tyre of tyres){
          assert.equal(tyre.count,bodies[0].count*8)
          for(const [j,body] of bodies.entries()){
            const hub=new Vector3().fromArray(tyre.instanceMatrix.array,32*j+12)
            const centre=new Vector3().fromArray(body.instanceMatrix.array,12)
            assert(Math.abs(hub.distanceTo(centre)-1.89)<.147,'Wheel left the car')
          }
        }
      }
    }
    if(p.number===86){
      const doors=[-1,1].map(s=>w.site.root.getObjectByName('Sliding entrance '+s))
      const snow=w.site.root.getObjectByName('Snow in the lamplight · lamps')
      for(const t of [8,65,73,87]){
        stamp(t)
        const [a,b]=doors.map(m=>new Vector3().fromArray(m.instanceMatrix.array,12))
        assert(Math.abs(a.distanceTo(b)-(t===65||t===73?2*.911*1.31:0))<.001)
        if(t>=73)assert(w.brush.sparks.value>.89)
        if(t===73)assert(snow.visible)
      }
    }
    if(p.number===87){
      const weights=['Descending car','Counterweight'].map(n=>w.site.root.getObjectByName(n))
      const ropes=[-1,1].map(s=>w.site.root.getObjectByName('Suspension rope '+s))
      const rows=w.site.root.getObjectByName('Five hundred lights · lamps')
      let first
      for(const t of [14,30,47,65,90,114,127,134,143,147,164]){
        stamp(t)
        let sum=0
        for(const [j,r] of ropes.entries()){
          const a=r.instanceMatrix.array,b=weights[j].instanceMatrix.array
          assert(new Vector3().fromArray(a,12).distanceTo(new Vector3().fromArray(b,12))<.001)
          sum+=a[5]
        }
        assert(Math.abs(sum-(31.917*2-28.71-6.719))<.0001,'Lift lost cable')
        if(t===14){
          first=rows.count
          assert(first>0&&first%25===0&&rows.geometry.index.count===36*20)
        }else if(t===65){
          // Ten rows are unlit. The eleventh retains 40% of its height.
          assert.equal(rows.count,first*15/25)
          assert(Math.abs(rows.instanceMatrix.array[5]-.4)<.001)
        }
        else if(t>145)assert(!rows.visible)
      }
    }
    if(p.number===88){
      const blinds=w.site.root.getObjectByName('Seventeen slats')
      for(const t of [5,41,72,97,144,191,220.31]){
        stamp(t)
        assert(blinds.count>=17&&blinds.count%17===0)
        const angle=Math.acos(blinds.instanceMatrix.array[5])
        if([41,97,191].includes(t))assert(angle<.07)
        else assert(angle>1.37)
      }
    }
    if(p.number===89){
      const rims=w.site.root.getObjectByName('Seven wake lights · lamps')
      const paper=w.site.root.getObjectByName('The envelope')
      stamp(104);assert(!paper.visible)
      stamp(112.77);assert(paper.visible)
      const start=new Vector3().fromArray(paper.instanceMatrix.array,12)
      stamp(115.17)
      assert(Math.abs(start.distanceTo(new Vector3().fromArray(paper.instanceMatrix.array,12))-7.79)<.001)
      stamp(127);assert(!paper.visible&&!rims.visible)
      stamp(130.13);assert(rims.visible)
      const one=rims.count
      for(let j=0;j<7;j++){
        stamp(130.13+2.76*j)
        assert.equal(rims.count,one*(j+1))
      }
    }
    if(p.number===90){
      const rolls=[-1,1].map(s=>w.site.root.getObjectByName('Wound film '+s))
      const leader=w.site.root.getObjectByName('Film leader')
      for(let j=0;j<=20;j++){
        stamp(duration*j/20)
        const a=leader.instanceMatrix.array
        const axis=new Vector3().fromArray(a,0),centre=new Vector3().fromArray(a,12)
        let area=0
        for(const [i,roll] of rolls.entries()){
          const b=roll.instanceMatrix.array
          const radius=Math.hypot(b[0],b[1],b[2])
          const edge=centre.clone().addScaledVector(axis,i?.5:-.5)
          const delta=edge.sub(new Vector3().fromArray(b,12))
          assert(Math.abs(delta.length()-radius)<.001)
          assert(Math.abs(axis.dot(delta)/axis.length())<.001,'Film left the tangent')
          area+=radius*radius
        }
        assert(Math.abs(area-(1.319**2+4.731**2))<.0001,'Missing stock on the reels')
      }
    }
    if(p.number===91){
      const candle=w.site.root.getObjectByName('Window candle')
      const flame=w.site.root.getObjectByName('Blue foot and golden mantle')
      const roses=w.site.root.getObjectByName('Red flowers on snow')
      stamp(3);assert(!flame.visible&&!roses.visible)
      for(const t of [19,44,100,100.71,104,109,177,199]){
        stamp(t)
        const a=candle.instanceMatrix.array,b=flame.instanceMatrix.array
        assert(Math.abs(a[13]+a[5]*7.731-b[13])<.0001)
        if(t===100.71){
          const y=roses.instanceMatrix.array[13]
          stamp(t+.7)
          const fall=4.905*((t+.7-100.617)**2-(t-100.617)**2)
          assert(Math.abs(y-roses.instanceMatrix.array[13]-fall)<.0001)
        }
        if(t===109)assert.equal(roses.count,13*candle.count)
      }
    }
    if(p.number===92){
      const doors=[-1,1].map(s=>w.site.root.getObjectByName('Platform door '+s))
      for(const t of [21,23,45.67,61,83.13,104,171,172.5,181,183.9,191,194]){
        stamp(t)
        const [a,b]=doors.map(m=>new Vector3().fromArray(m.instanceMatrix.array,12))
        const open=[21,45.67,61,104,171,181,191].includes(t)
        assert(Math.abs(a.distanceTo(b)-(open?2*.959:0))<.001)
      }
    }
    if(p.number===93){
      const shade=w.site.root.getObjectByName('Gnomon shadow')
      for(let step=0;step<=19;step++){
        stamp(duration*step/19)
        const a=shade.instanceMatrix.array
        assert(shade.count>=2)
        for(let i=0;i<shade.count;i++){
          const light=new Vector3().fromArray(a,i*16+8).multiplyScalar(3.417-.057)
            .sub(new Vector3().fromArray(a,i*16)).normalize()
          assert(light.dot(w.site.light.direction)>.99999,'Sundial shadow misplaced')
        }
      }
    }
    if(p.number===94){
      const water=w.site.root.getObjectByName('Twin spiral breakers').material.uniforms.water.value
      const spray=w.site.root.getObjectByName('Spray above the two lips · lamps')
      stamp(5);assert(!spray.visible&&water.y<.1)
      stamp(43.17)
      const t=water.x
      stamp(45.93);assert(Math.abs(t-water.x)<.0001)
      stamp(63);assert(spray.visible&&water.y>.879)
      stamp(101);assert(!spray.visible&&water.y<.1)
      stamp(149);assert(spray.visible&&water.y>1)
      stamp(191);assert(!spray.visible)
    }
    if(p.number===95){
      const keeper=w.site.root.getObjectByName('Keeper of the pool')
      const sides=[-1,1]
      const wings=['High wing ','Lower wing '].flatMap(n=>sides.map(s=>w.site.root.getObjectByName(n+s)))
      for(const t of [0,8,37,40.17,45.11,46.97,81,85,109,116.07,117.91,152,155,166,175,179]){
        stamp(t)
        assert.equal(keeper.visible,![0,85,155,179].includes(t))
        for(const [i,wing] of wings.entries()){
          assert.equal(wing.visible,keeper.visible)
          if(!keeper.visible)continue
          const a=keeper.instanceMatrix.array,b=wing.instanceMatrix.array
          const root=new Vector3().fromArray(a,12)
            .addScaledVector(new Vector3().fromArray(a,0),.317*sides[i%2])
            .addScaledVector(new Vector3().fromArray(a,4),i<2?.097:-.071)
            .addScaledVector(new Vector3().fromArray(a,8),-.37)
          assert(root.distanceTo(new Vector3().fromArray(b,12))<.001,'Wing detached')
        }
      }
    }
    if(p.number===96){
      const bolts=[-1,1].map(s=>w.site.root.getObjectByName('Spring bolt '+s))
      const springs=[-1,1].map(s=>w.site.root.getObjectByName('Return spring '+s))
      for(const t of [1,8.611,24,25.331,29,53.731,69,78.17,88]){
        stamp(t)
        const [a,b]=bolts.map(o=>new Vector3().fromArray(o.instanceMatrix.array,12))
        if([1,29,88].includes(t))assert(a.distanceTo(b)<.001)
        if([24,69].includes(t))assert(Math.abs(a.distanceTo(b)-7.238)<.001)
        for(const [i,s] of springs.entries()){
          const r=s.instanceMatrix.array,j=i?1:-1
          const tip=new Vector3().fromArray(r,12).addScaledVector(new Vector3().fromArray(r,0),-3.137*j)
          assert(Math.abs(tip.distanceTo(i?b:a)-4.93)<.001,'Spring left bolt')
        }
      }
    }
    if(p.number===97){
      const shells=[-1,1].map(s=>w.site.root.getObjectByName('Shell valve '+s))
      const sword=w.site.root.getObjectByName('Sword brooch')
      stamp(5)
      const surfaceHeight=shells[0].instanceMatrix.array[13]
      for(const t of [5,59,91,107,118,124,133,153,172,214,257]){
        stamp(t)
        const [a,b]=shells.map(o=>new Vector3().fromArray(o.instanceMatrix.array,12))
        assert(a.distanceTo(b)<.001,'Shell hinge broken')
        assert.equal(sword.visible,t<119.317)
        if([124,133].includes(t))assert(Math.abs(surfaceHeight-a.y-29.31)<.001)
        if([5,214,257].includes(t))assert(Math.abs(surfaceHeight-a.y)<.001)
      }
    }
    if(p.number===98){
      const letter=w.site.root.getObjectByName('The plum envelope')
      const palms=[-1,1].map(s=>w.site.root.getObjectByName('Warm fingers '+s))
      const cuffs=[-1,1].map(s=>w.site.root.getObjectByName('Woollen sleeves '+s))
      const water=w.site.root.getObjectByName('Five rings after impact · lamps')
      for(const t of [46.2,60.9,93.7,104,114.3,145.3,153.8,164.1,179.6,226.7]){
        for(const h of [-1,0,1]){
          stamp(t+h)
          const count=palms.filter((m,i)=>{
            const a=new Vector3().fromArray(m.instanceMatrix.array,12)
            assert(a.distanceTo(new Vector3().fromArray(cuffs[i].instanceMatrix.array,12))<.001)
            return a.distanceTo(new Vector3().fromArray(letter.instanceMatrix.array,12))<.001
          }).length
          assert(count>=1&&(!h?count===2:true),'Lost the letter at '+t)
        }
      }
      stamp(227.768)
      const start=letter.instanceMatrix.array[13]
      for(const t of [228,228.133,228.97,229.39,229.4]){
        stamp(t)
        assert(Math.abs(start-letter.instanceMatrix.array[13]-4.905*(t-227.768)**2)<.0001)
        assert.equal(water.visible,t===229.4)
      }
      stamp(234);assert.equal(water.count,5*letter.count)
    }
    if(p.number===99){
      const pair=[0,1].map(i=>w.site.root.getObjectByName('Two fireflies '+i))
      const scale=m=>Math.hypot(...m.instanceMatrix.array.slice(0,3))
      for(const cycle of [[89.5,91.2,93.1,94.9,98.3,99.8,103.9,105.7,107.7,109.5],
                          [177.9,179.7,181.4,183.3,192.6,194.4,196.3,198.1]]){
        for(const [j,t] of cycle.entries()){
          stamp(t+1.19)
          assert(Math.abs(scale(pair[0])-1)<.001)
          assert(Math.abs(scale(pair[1])-.931*(1-.37*(j+1)/cycle.length))<.001)
        }
      }
    }
    if(p.number===100){
      const tank=w.site.root.getObjectByName('Heart reservoir')
      const dial=w.site.root.getObjectByName('Gauge needle')
      const wheels=w.site.root.getObjectByName('Fuel wheels')
      const fire=w.site.root.getObjectByName('Red flame')
      for(const [i,t] of [67.3,69.3,71.4,73.5,75.8,77.7,79.8,81.9].entries()){
        stamp(t+1.413)
        const state=1-(i+1)/8
        assert(Math.abs(fire.material.uniforms.level.value-state)<.0001)
        assert.equal(fire.visible,state>0)
        for(let j=0;j<8;j++)assert(Math.abs(wheels.instanceMatrix.array[j*16+5]-(j<=i?-1:1))<.001)
        const a=tank.instanceMatrix.array,b=dial.instanceMatrix.array
        assert(Math.abs(b[5]/a[5]-Math.cos(2.357-4.71*state))<.001)
        const stem=new Vector3().fromArray(a,12).addScaledVector(new Vector3().fromArray(a,8),3.913)
        assert(stem.distanceTo(new Vector3().fromArray(b,12))<.001)
      }
    }
    if(p.number===102){
      const trunk=w.site.root.getObjectByName('Nettle internodes')
      const hair=w.site.root.getObjectByName('Sixty-one stinging hairs')
      const petals=w.site.root.getObjectByName('Scarlet clusters')
      for(const t of [3,21,47,57,83,97,127,147,151,173]){
        stamp(t)
        const a=trunk.instanceMatrix.array
        assert.equal(trunk.count%23,0)
        for(let j=0;j<trunk.count;j++){
          if(j%23===22)continue
          const tip=new Vector3().fromArray(a,16*j+12).add(new Vector3().fromArray(a,16*j+4))
          assert(tip.distanceTo(new Vector3().fromArray(a,16*j+28))<.001)
        }
        if(t<90)assert(!petals.visible)
        if(t>100)assert.equal(petals.count,trunk.count*13/23)
        if(t<150)assert.equal(hair.count,trunk.count*61/23)
        else assert(!hair.visible)
      }
    }
    if(p.number===103){
      const jaw=w.site.root.getObjectByName('The brine giant')
      const shards=w.site.root.getObjectByName('The breaking crust')
      const suns=w.site.root.getObjectByName('Morning star · lamps')
      for(const t of [4,47.4,67,119.3,138.391,190.6,247.9,263.8]){
        stamp(t)
        if(t===138.391){
          const y=shards.instanceMatrix.array[13]
          stamp(t+.71)
          const h=.71*(10.91+6.719*.5-4.905*.71)
          assert(Math.abs(shards.instanceMatrix.array[13]-y-h)<.001)
          assert.equal(shards.count%53,0)
        }
        if([47.4,119.3,190.6,247.9,263.8].includes(t)){
          assert(Math.hypot(...suns.instanceMatrix.array.slice(0,3))>.43)
        }
        assert(jaw.visible)
      }
    }
    if(p.number===104){
      const paper=w.site.root.getObjectByName('Ten erased pages')
      const spindle=w.site.root.getObjectByName('Threaded shaft')
      const nuts=[-1,1].map(s=>w.site.root.getObjectByName('Wrinkled shell '+s))
      for(let i=0;i<10;i++){
        stamp(37.93+i*.617)
        assert.equal(paper.count%10,0)
        for(let j=0;j<10;j++){
          if(i===j-1)continue
          assert(Math.abs(paper.instanceMatrix.array[j*16+5]-(j<=i?-1:1))<.001)
        }
      }
      stamp(91)
      const start=spindle.instanceMatrix.array.slice(0,16)
      for(let i=0;i<31;i++){
        stamp(98+i*.411)
        const a=spindle.instanceMatrix.array
        const c=Math.cos((start[13]-a[13])*2*Math.PI/2.231)
        assert(Math.abs(c-(start[0]*a[0]+start[2]*a[2]))<.001)
      }
      stamp(103.917)
      assert(Math.abs(start[13]-spindle.instanceMatrix.array[13]-3.719)<.001)
      stamp(105)
      const [a,b]=nuts.map(m=>new Vector3().fromArray(m.instanceMatrix.array,12))
      assert(Math.abs(a.distanceTo(b)-2*(4.119+.039))<.001)
    }
    if(p.number===105){
      const money=w.site.root.getObjectByName('Seven moon coins')
      const cloth=w.site.root.getObjectByName('Travelling cloak')
      const vertices=cloth.geometry.attributes.position
      stamp(89.31)
      assert.equal(money.count,7*cloth.count)
      const copy=vertices.array.slice()
      for(let j=0;j<7;j++){
        stamp(96.14+j*.617)
        assert.equal(money.count,(6-j)*cloth.count)
      }
      stamp(89.31,true)
      assert.deepEqual(vertices.array,copy)
    }
    if(p.number===106){
      const [left,right]=[-1,1].map(s=>w.site.root.getObjectByName('Porcelain half '+s))
      const stitches=w.site.root.getObjectByName('Copper lacing · lamps')
      const hands=['Hour','Minute','Seconds'].map(n=>w.site.root.getObjectByName(n+' hand'))
      for(const t of [3,15.81,16.51,17.97,19,20.391,47.71,48.519,77.529,119.73]){
        stamp(t)
        const gap=new Vector3().fromArray(left.instanceMatrix.array,12)
          .distanceTo(new Vector3().fromArray(right.instanceMatrix.array,12))
        if(t<=16.917)assert(Math.abs(gap-7.016)<.001)
        if(t>=20.391)assert(Math.abs(gap-.182)<.001)
        if(t<=15.831)assert.equal(stitches.count,0)
        if(t>=18.153){
          assert.equal(stitches.count,20*left.count)
          for(let i=0;i<20;i++){
            const a=stitches.instanceMatrix.array
            const len=new Vector3().fromArray(a,i*16+4).length()
            assert(Math.abs(len-Math.hypot(gap+1.742,1.717))<.001)
          }
        }
        if(t>77.529&&t<98.91)continue
        const seconds=9*3600+7*60+37.31+t-Math.max(0,Math.min(29.01,t-48.519))+(t>98.91?21.17:0)
        for(const [j,d] of [43200,3600,60].entries())
          assert(Math.abs(hands[j].instanceMatrix.array[5]-Math.cos(2*Math.PI*seconds/d))<.0001)
      }
    }
    if(p.number===107){
      const plane=w.site.root.getObjectByName('Red glider')
      const hull=w.site.root.getObjectByName('Forecast vessel')
      const stars=w.site.root.getObjectByName('Twelve star ports · lamps')
      for(const t of [5,23,43,81.51,92.11,95.01,105.13,123.37,159.13]){
        stamp(t)
        assert(plane.visible)
        if(t<77||t>103)assert.equal(hull.count,0)
        if(t===95.01)assert.equal(stars.count,12*hull.count)
      }
      const {pilot}=await app.ssrLoadModule('/src/album/worlds/songs/the-forecast-sea.ts')
      const {Object3D}=await import('three')
      const o=new Object3D(),u=new Object3D(),v=new Object3D(),f=new Vector3()
      for(let i=0;i<duration*120;i++){
        const t=i/120
        pilot(t,o)
        pilot(t-.003,u,false)
        pilot(t+.003,v,false)
        f.set(1,0,0).applyQuaternion(o.quaternion)
        assert(f.dot(v.position.sub(u.position).normalize())>.999999)
        assert(o.position.y>5.7)
      }
    }
    if(p.number===108){
      const ramps=w.site.root.getObjectByName('Sliding ramparts')
      const tapers=w.site.root.getObjectByName('Vanishing light · lamps')
      for(const t of [4,25,31,41.41,43,51,74,83,96,107,116,129.19]){
        stamp(t)
        const width=new Vector3().fromArray(ramps.instanceMatrix.array,12)
          .distanceTo(new Vector3().fromArray(ramps.instanceMatrix.array,28))
        assert(width>14.17&&width<31.95)
        if(t===31||t===96||t===129.19)assert(width<14.19)
        if(t===4||t===51||t===74)assert(width>31.83)
        if([41.41,43,107,129.19].includes(t))assert.equal(tapers.count,0)
        else assert.equal(tapers.count*2,9*ramps.count)
      }
    }
    if(p.number===109){
      const car=w.site.root.getObjectByName('Scarlet car')
      const wire=w.site.root.getObjectByName('Two wire spans')
      const shoe=w.site.root.getObjectByName('Copper shoe')
      const arm=w.site.root.getObjectByName('Scissor pantograph')
      const roses=w.site.root.getObjectByName('Seven red roses')
      const threads=w.site.root.getObjectByName('Paired scarlet threads · lamps')
      const point=(mesh,i,k=12)=>new Vector3().fromArray(mesh.instanceMatrix.array,16*i+k)
      for(let j=0;j<99;j++){
        const t=duration*j/99
        stamp(t)
        const p=point(shoe,0)
        let length=0
        for(let k=0;k<2;k++){
          assert(point(wire,k).distanceTo(p)<.001)
          length+=point(wire,k,4).length()
          const a=point(arm,k).addScaledVector(point(arm,k,4),1.731)
          const b=point(arm,k+2).addScaledVector(point(arm,k+2,4),1.731)
          assert(a.distanceTo(b)<.001)
          assert(point(arm,k+2).distanceTo(p)<.001)
        }
        assert(Math.abs(length-2*Math.hypot(17.71,2.071))<.001)
        if(t>35.79&&t<47.93||t>94.79&&t<106.9){
          assert.equal(roses.count,7*car.count)
          assert.equal(threads.count,2*car.count)
        }
        if(t<33.41||t>50.73&&t<92.51||t>111.29)
          assert(!roses.visible)
      }
    }
    if(p.number===110){
      const {Matrix4}=await import('three')
      const folds=[-1,1].map(s=>[0,1,2].map(k=>w.site.root.getObjectByName('Ticket fold '+s+' '+k)))
      const point=(mesh,x,y)=>new Vector3(x,y,0).applyMatrix4(new Matrix4().fromArray(mesh.instanceMatrix.array))
      for(let i=0;i<101;i++){
        const time=i<80?21+i*.31:45+(i-80)*5.917
        stamp(time)
        const nose=point(folds[0][0],0,0)
        for(const [j,halves] of folds.entries()){
          const s=j?1:-1
          for(const panel of halves)assert(point(panel,0,0).distanceTo(nose)<.0005)
          const [spine,side,corner]=halves
          const tip=point(spine,-14.971,s*1.831)
          assert(tip.distanceTo(point(side,-14.971,s*1.831))<.0005)
          const hinge=point(corner,-4.191,s*4.191)
          assert(hinge.distanceTo(point(side,-4.191,s*4.191))<.0005)
        }
        assert(point(folds[0][0],-14.971,0).distanceTo(point(folds[1][0],-14.971,0))<.0005)
      }
    }
    if(p.number===111){
      const pins=w.site.root.getObjectByName('Fifty-six little pins')
      const quill=w.site.root.getObjectByName('A single feather')
      const sky=w.site.root.getObjectByName('Skylight in the eaves · lamps')
      for(const [t,f] of [[35.873,0],[44.403,.891],[82.467,1],[104.683,1],[115.737,0],[124.601,0],[142.177,.73],[160.076,0]]){
        stamp(t)
        assert(pins.visible&&quill.visible)
        assert.equal(pins.count,quill.count*56)
        assert(Math.abs(sky.material.color.r-(.137+f*(1.031+.317*.47)))<.0001)
      }
    }
    if(p.number===112){
      const ice=w.site.root.getObjectByName('Impressions in powder')
      const g=ice.geometry
      const y=g.getAttribute('position')
      stamp(30.646)
      const initial=y.array.slice()
      const raw=g.getAttribute('color').array.slice()
      stamp(158.48)
      const full=y.array.slice()
      let total=0
      const prints=new Uint32Array(12)
      for(let i=0;i<y.count;i++){
        const change=full[3*i+1]-initial[3*i+1]
        if(change>.1)prints[Math.floor(((y.getZ(i)+5.131)/27.413)*12)]++
        total+=change
      }
      assert(prints.every(n=>n>23),prints.toString())
      let prev=0
      for(const t of [1,30.646,30.831,40,47,61,77,82,112.905,120,139,153,158.48,165.7]){
        stamp(t)
        let v=0
        for(let i=0;i<y.count;i++){
          assert(y.getY(i)>=initial[3*i+1]&&y.getY(i)<=full[3*i+1])
          v+=y.getY(i)-initial[3*i+1]
        }
        assert(v>=prev)
        if(t<=30.646)assert.equal(v,0)
        if(t>=77&&t<=112.905)assert(Math.abs(v/total-.527)<.0001)
        if(t>=158.48)assert.equal(v,total)
        prev=v
      }
      stamp(30.646,true)
      assert.deepEqual(y.array,initial)
      assert.deepEqual(g.getAttribute('color').array,raw)
    }
    if(p.number===113){
      const right=w.site.root.getObjectByName('Ice companion · lamps')
      const warm=w.site.root.getObjectByName('Warm companion · lamps')
      const pins=w.site.root.getObjectByName('Sixteen ridge lights')
      const bridge=[-1,1].map(s=>w.site.root.getObjectByName('Twisting smoke '+s+' · lamps'))
      for(const t of [7,27.51,29.36,81,133.9,134.01,136.917,141,145,199.07,199.72,202.5]){
        stamp(t)
        assert.equal(pins.count,16*warm.count)
        assert.equal(right.count,t>27.51&&t<199.72?warm.count:0)
        if(t===133.9||t===136.917){
          const a=bridge[0].instanceMatrix.array,b=bridge[1].instanceMatrix.array
          let d=0
          for(let j=0;j<bridge[0].count;j++)
            d=Math.max(d,new Vector3().fromArray(a,j*16+12).distanceTo(new Vector3().fromArray(b,j*16+12)))
          if(t===133.9)assert(d<.0001)
          else assert(d>7.91)
        }
        if(t===145||t===81)assert(!bridge[0].visible)
      }
    }
    if(p.number===114){
      const {Matrix4}=await import('three')
      const stem=w.site.root.getObjectByName('Crescent thread · lamps')
      const moon=w.site.root.getObjectByName('Willow moon')
      const leaf=w.site.root.getObjectByName('The copper leaf')
      let y=Infinity
      for(const t of [4,88.77,89,89.5,90,90.5,90.91,108.01,109.17,111.19,121.71,147.317,161.13]){
        stamp(t)
        const tip=new Vector3().fromArray(stem.instanceMatrix.array,12)
          .sub(new Vector3().fromArray(stem.instanceMatrix.array,4))
        const start=new Vector3().fromArray(moon.instanceMatrix.array,12)
        assert(tip.distanceTo(start)<.0005)
        const h=leaf.instanceMatrix.array[13]
        if(t<=89||t>90.91){if(Number.isFinite(y))assert(Math.abs(h-y)<.001)}
        else assert(h<y)
        y=h
        const size=Math.cbrt(new Matrix4().fromArray(moon.instanceMatrix.array).determinant())
        if(t<=108.01)assert(size<.173)
        if(t>=111.19)assert(size>.999)
      }
    }
    if(p.number===115){
      const clock=w.site.root.getObjectByName('Desk clock 1')
      const drafts=w.site.root.getObjectByName('New draft · lamps')
      const bars=w.site.root.getObjectByName('Twenty-one green lamps · lamps')
      const other=w.site.root.getObjectByName('The other mug')
      const ghost=w.site.root.getObjectByName('Only the outline · lamps')
      for(const [t,count] of [[7,0],[42,1],[55,2],[76,2],[91,3],[110,3],[124,4],[134,4],[154,4],[156,0]]){
        stamp(t)
        assert.equal(drafts.count,count*clock.count)
        assert.equal(bars.count,t>=155.617?0:21*clock.count)
        assert.equal(other.visible,t<50)
        assert.equal(ghost.visible,t>50)
        const minutes=19*60+20+5*Math.min(114,Math.floor(t*177/240))
        assert(Math.abs(clock.instanceMatrix.array[5]-Math.cos(Math.PI*minutes/30))<.0001)
      }
    }
    if(p.number===116){
      const lamp=w.site.root.getObjectByName('Bowed park lamp · lamps')
      const candle=w.site.root.getObjectByName('Glass tongues of fire · lamps')
      const chain=w.site.root.getObjectByName('Two iron chains')
      const seat=w.site.root.getObjectByName('An empty swing')
      const leaf=w.site.root.getObjectByName('Leaf on the seat')
      for(const t of [1,7,23,39.117,42,3118/60,3173/60,58,81.3,82.71,99.7,119,7831/60,7886/60,133,161.3]){
        stamp(t)
        const a=chain.instanceMatrix.array
        const tip=new Vector3().fromArray(a,12).addScaledVector(new Vector3().fromArray(a,4),-11.413)
        const flat=new Vector3().fromArray(seat.instanceMatrix.array,12)
        assert(tip.distanceTo(flat)<.0005)
        const h=new Vector3().fromArray(leaf.instanceMatrix.array,12).distanceTo(flat)
        if(t>=39.117)assert(Math.abs(h-Math.hypot(.713,.139,.371))<.0005)
        if(t===3173/60)assert(Math.abs(lamp.material.color.r-2.917*.27)<.0001)
        if(t===58||t===7831/60)assert(Math.abs(lamp.material.color.r-2.917)<.0001)
        if(t>=7886/60)assert(lamp.material.color.r<.0001)
        assert(candle.visible)
        assert(Math.abs(candle.instanceMatrix.array[5])>.317)
      }
    }
    if(p.number===118){
      const picture=w.site.root.getObjectByName('A fish in the picture · lamps')
      const screen=w.site.root.getObjectByName('The little television')
      const head=w.site.root.getObjectByName('Violet · face')
      const petal=w.site.root.getObjectByName('A flower for Violet')
      const {Matrix4}=await import('three')
      for(const t of [13,33.13,49.71,74.93,79.113,89.13,97.47,98.19,99.6,99.617,103.91,106.91,111.317,113.19,131.591,155.31]){
        stamp(t)
        if(t<30.71)assert(!petal.visible)
        if(t>=79.113){
          const ear=new Vector3(2.517,2.613,1.617).applyMatrix4(new Matrix4().fromArray(head.instanceMatrix.array))
          assert(ear.distanceTo(new Vector3().fromArray(petal.instanceMatrix.array,12))<.0005)
        }
        if(t<=99.617)assert(!picture.visible)
        if(t>100)assert(picture.visible&&screen.visible)
      }
    }
    objects+=w.site.root.children.length
    w.site.dispose()
  }
  console.log(JSON.stringify({worlds:select.length,checks,objects,instances}))
}finally{await app.close()}
