import assert from 'node:assert/strict'
import {after,test} from 'node:test'
import {AdditiveBlending,Matrix4,Vector3} from 'three'
import {createServer} from 'vite'

// Exercise the same indexed geometry, pins, materials and presentation clock
// as the game. Compare in the local frame of one roadside assembly.
const app=await createServer({configFile:false,logLevel:'error',appType:'custom',
  server:{watch:null,hmr:false,ws:false,middlewareMode:true},optimizeDeps:{noDiscovery:true}})
after(()=>app.close())
const {places}=await app.ssrLoadModule('/src/album/worlds/index.ts')
const {World}=await app.ssrLoadModule('/src/album/worlds/world.ts')
const bus={x:-4.55,z:-2941.4,yaw:Math.PI}

function scene(number,check){
  const place=places.find(p=>p.number===number)
  const w=new World(place,0)
  try{
    const steps=place.build(w)
    if(steps)while(!steps.next().done){}
    const read=(seconds,reduced=false,energy=.47,previewLength)=>{
      const progress=seconds/place.duration,duration=previewLength??place.duration
      const time=previewLength?progress*duration:seconds
      w.read({time,progress,duration,energy,paused:false,preview:!!previewLength},reduced)
      w.site.update(bus,time,false,reduced)
    }
    const piece=name=>{
      const mesh=w.site.root.getObjectByName(name)
      assert(mesh,'Missing '+name+' from '+place.name)
      return mesh
    }
    check(read,piece)
  }finally{w.site.dispose()}
}

function pose(mesh,index=0){
  assert(mesh.visible&&mesh.count>index,mesh.name+' outside the departure view')
  const matrix=new Matrix4()
  mesh.getMatrixAt(index,matrix)
  return matrix
}

function points(mesh,base,index=0){
  const matrix=pose(base).invert().multiply(pose(mesh,index))
  const vertices=mesh.geometry.attributes.position
  return Array.from({length:vertices.count},(_,i)=>new Vector3().fromBufferAttribute(vertices,i).applyMatrix4(matrix))
}

test('11 · wool in front of both moving drapes, radiator entirely behind them',()=>{
  scene(11,(read,piece)=>{
    const room=piece('Deep window recess'),frame=piece('Tea on the sill')
    const panel=piece('Drawing back the curtains'),yarn=piece('Two lengths of red wool')
    // The cloth shader can bow in either direction. Include its full
    // excursion even when the unbent pleats happen to miss the radiator.
    const bow=.53
    for(const t of [1,22,45,53,71,121,143,167.662,168.91,169.312,170.145,211]){
      read(t)
      const folds=points(panel,room).map(p=>p.z)
      const back=Math.min(...folds)-bow,front=Math.max(...folds)+bow
      const thread=points(yarn,room)
      assert(thread.every(p=>p.z>front),'Yarn passes through the curtain folds at '+t)
      const fins=points(frame,room).filter(p=>p.x>4.45&&p.y<2.3&&p.z>0)
      assert(fins.length>20&&fins.every(p=>p.z<back),'Radiator catches the curtain hem at '+t)
    }
  })
})

test('11 · both ends stay fixed while the knot draws up with the tea',()=>{
  scene(11,(read,piece)=>{
    const room=piece('Deep window recess'),yarn=piece('Two lengths of red wool')
    const profile=t=>{
      read(t)
      const fibre=points(yarn,room)
      const centre=fibre.filter(p=>Math.abs(p.x)<.4)
      const anchors=[-1,1].map(s=>Math.max(...fibre.filter(p=>p.x*s>6.43).map(p=>p.y)))
      return {anchors,low:Math.min(...centre.map(p=>p.y))}
    }
    const cool=profile(106),hot=profile(168.91)
    for(const [i,y] of cool.anchors.entries()){
      assert(Number.isFinite(y)&&Math.abs(hot.anchors[i]-y)<.025,'A wool end came loose')
    }
    assert(hot.low>cool.low+.21,'The knot stayed slack when the tea warmed')
    assert.deepEqual(profile(106),cool)
  })
})

test('87 · cage and returning weight clear the sheave at both stops',()=>{
  scene(87,(read,piece)=>{
    const base=piece('Shaft and landings')
    const wheel=piece('Traction sheave')
    for(const [t,load] of [[14,'Descending car'],[147,'Counterweight']]){
      read(t)
      const rim=Math.min(...points(wheel,base).map(p=>p.y))
      const roof=Math.max(...points(piece(load),base).map(p=>p.y))
      assert(roof<rim-.1,load+' reaches into the sheave at '+t)
      const other=piece(t===14?'Counterweight':'Descending car')
      const bottom=Math.min(...points(other,base).map(p=>p.y))
      const bay=new Vector3().setFromMatrixPosition(pose(base).invert().multiply(pose(other)))
      const stops=points(base,base).filter(p=>Math.abs(p.x-bay.x)<2&&Math.abs(p.z)<1&&p.y<4)
      assert(Math.abs(bottom-Math.max(...stops.map(p=>p.y)))<.002,'Load missed the buffers at '+t)
    }
  })
})

test('87 · the paper wings lift on every descent without leaving the cage',()=>{
  scene(87,(read,piece)=>{
    const cage=piece('Descending car'),wings=piece('Folded flight feathers')
    const sample=(t,reduced=false)=>{
      read(t,reduced)
      const tips=points(wings,cage).concat(points(wings,cage,1))
      for(const p of tips)assert(Math.abs(p.x)<2.69&&Math.abs(p.z)<2.3&&p.y> -4.8&&p.y< -.7,
        'Wing catches a bar at '+t)
      return Math.max(...tips.map(p=>p.y))
    }
    const rest=sample(14)
    for(const t of [25.5,50,90,134.51])assert(sample(t)>rest+.45,'Wing missed the drop at '+t)
    assert(Math.abs(sample(14,true)-sample(134.51,true))<.001)
    assert.equal(sample(14),rest)
  })
})

test('78 · white petal folds retain shade before the sky and local glow are added',()=>{
  scene(78,(read,piece)=>{
    read(149.14,false,1)
    const faces=piece('White tepals').geometry.attributes.color
    // Lambert albedo above unity had erased almost every vein in the print.
    assert(Math.max(...faces.array)<=1.06,'The ivory faces emit more than full white')
    const ribs=piece('White tepals · lamps')
    const blue=ribs.geometry.attributes.color
    assert(Math.max(...blue.array)*ribs.material.color.b<1,'Ribs bleach the petal edges')
  })
})

test('78 · a bead hangs from the outer petal and lands in its leaf on a seek',()=>{
  scene(78,(read,piece)=>{
    const bead=piece('Thaw bead'),petals=piece('White tepals'),base=piece('Snowdrop through the crust')
    read(100)
    assert(!bead.visible,'The bud is wet before the frost opens')
    const view=t=>{
      read(t)
      return new Vector3().setFromMatrixPosition(pose(bead))
    }
    for(const t of [125,128,139,147.93]){
      const water=view(t)
      const tip=new Vector3(0,-6.31,.571).applyMatrix4(pose(petals,5))
      assert(water.distanceTo(tip)<.001,'Water not attached to the lip at '+t)
    }
    const early=view(148.93),mid=view(149.13),late=view(149.33)
    assert(early.y>mid.y&&mid.y>late.y)
    assert(Math.abs(early.y-2*mid.y+late.y+9.81*.2*.2)<.002,'The bead lost gravity')
    assert(early.distanceTo(view(148.93))<.001,'Thaw changed on rewind')
    read(149.57)
    const drop=points(bead,base)
    const bottom=drop.reduce((a,b)=>a.y<b.y?a:b)
    assert(points(base,base).some(v=>v.distanceTo(bottom)<.02),'The leaf missed the drop')
    read(152)
    assert(!bead.visible,'A second drop remained in midair')
  })
})

test('75 · fire glass retains a molten perimeter at full dawn and in the chant',()=>{
  scene(75,(read,piece)=>{
    const sun=piece('Molten flecks on the little sun · lamps')
    const power=()=>{
      const white=Math.max(...sun.geometry.attributes.color.array)
      return sun.material.color.r*white
    }
    read(23,false,1)
    const first=power()
    read(65.95,false,1)
    const dawn=power()
    // Before the shader's moving, view-dependent tint. A crest of four
    // here flattened both the core and most of the orange glass.
    assert(dawn>1&&dawn<1.5,'First dawn gain '+dawn)
    read(182,false,1)
    assert(first<dawn&&dawn<power()&&power()<1.7,'Lost the brighter last rise')
  })
})

test('75 · two amber currents turn independently against the moving sphere',()=>{
  scene(75,(read,piece)=>{
    const sun=piece('Molten flecks on the little sun · lamps')
    const currents=['North','South'].map(n=>piece(n+' honey current · lamps'))
    const sample=(t,reduced=false)=>{
      read(t,reduced)
      return currents.map(mesh=>{
        const arc=points(mesh,sun)
        assert(arc.every(p=>Math.abs(p.length()-5.11)<.167),'Current separated at '+t)
        return arc[0]
      })
    }
    const start=sample(54.57),end=sample(57.11)
    const turn=start.map((p,i)=>p.clone().cross(end[i]).y)
    assert(turn[0]*turn[1]< -1,'Currents do not shear across the surface')
    for(const t of [0,65.95,96,143.53,181,216])sample(t)
    assert.deepEqual(sample(54.57),start)
    const held=sample(54.57,true)
    sample(144,true).forEach((p,i)=>assert(held[i].distanceTo(p)<.001))
  })
})

test('47 · all nine gold knots sit on the copper between the bands',()=>{
  scene(47,(read,piece)=>{
    read(125.355)
    const wall=piece('The last brewing pot'),gold=piece('The last brewing pot · lamps')
    const knots=Array.from({length:9},()=>[])
    const light=gold.geometry.attributes.color
    const bed=Array(9).fill(0)
    for(const p of points(wall,wall)){
      const r=Math.hypot(p.x,p.z)
      if(p.y>8.237&&p.y<10.49&&r>5.74&&r<5.76)bed[(9+Math.round(Math.atan2(p.x,p.z)*9/(Math.PI*2)))%9]++
    }
    points(gold,wall).forEach((p,i)=>{
      if(light.getX(i)<1.1)return
      knots[(9+Math.round(Math.atan2(p.x,p.z)*9/(Math.PI*2)))%9].push(p)
    })
    for(const [i,knot] of knots.entries()){
      assert(knot.length>100,'Missing knot '+i)
      assert(bed[i]>35,'Knot '+i+' lacks a bed inset into the copper')
      const radius=knot.map(p=>Math.hypot(p.x,p.z))
      const high=Math.max(...radius),low=Math.min(...radius)
      assert(low<5.84&&high<5.96,'Knot '+i+' floats off the wall at radii '+[low,high])
      assert(high>5.89,'Lost the raised crossover')
      assert(knot.every(p=>p.y>8.237&&p.y<10.49),'Braid reaches the rim')
    }
  })
})

test('47 · heather on the vessel outcrop moves at the tips and opens twice',()=>{
  scene(47,(read,piece)=>{
    const cliff=piece('The last brewing pot'),flowers=piece('Heather at the lip · lamps')
    const sample=t=>{
      read(t)
      assert.equal(flowers.count,cliff.count*11)
      const matrix=pose(cliff).invert().multiply(pose(flowers,2))
      const root=new Vector3().setFromMatrixPosition(matrix)
      assert(root.y>3&&root.y<3.9&&Math.hypot(root.x,root.z)>7)
      const tips=points(flowers,cliff,2)
      const top=tips.reduce((a,b)=>a.y>b.y?a:b)
      assert(top.y<6.4,'Flowers obscure the knotwork')
      return {root,top,intensity:flowers.material.color.r}
    }
    for(const [a,b] of [[59,64],[118,125]]){
      const cold=sample(a),open=sample(b),wind=sample(b+1.77)
      assert(open.intensity>cold.intensity*2&&open.top.y>cold.top.y+.2)
      assert(wind.root.distanceTo(open.root)<.001&&wind.top.distanceTo(open.top)>.015)
    }
    const first=sample(64)
    sample(177)
    assert.deepEqual(first,sample(64))
  })
})

test('115 · a last trail rises from the missing mug to the first saved letter',()=>{
  scene(115,(read,piece)=>{
    const desk=piece('Desk in the evening'),trail=piece('Steam in dots · lamps')
    for(const t of [25,48.51,153]){
      read(t)
      assert(!trail.visible,'Steam remains at '+t)
    }
    const sample=(t,reduced=false,previewLength)=>{
      read(t,reduced,.47,previewLength)
      const line=[]
      for(let i=0;i<trail.count/desk.count;i++){
        const m=pose(desk).invert().multiply(pose(trail,i))
        const p=new Vector3().setFromMatrixPosition(m)
        if(p.y<13.6)assert(p.x< -8.8,'Steam crossed the lamps at '+t)
        line.push({p,size:m.getMaxScaleOnAxis()})
      }
      line.sort((a,b)=>a.p.y-b.p.y)
      assert(line[0].p.distanceTo(new Vector3(-9.317,7.925,4.261))<.7)
      assert(line.at(-1).p.distanceTo(new Vector3(-7.39,18.93,1.31))<1.1)
      return line.reduce((a,b)=>a.size>b.size?a:b).p.y
    }
    for(const end of [64.61,97.17,129.731]){
      const lower=sample(end+.59)
      const upper=sample(end+1.431)
      assert(upper-lower>3,'Archive pulse stalled at '+end)
      assert(Math.abs(sample(end+1.431,false,91)-upper)<.51,'Pulse missed the fold in the preview')
      assert.equal(sample(end+.59),lower)
    }
    assert.equal(sample(68,true),sample(130,true))
  })
})

test('115 · the brass key goes down on four folds, leaving room above the mint lamps',()=>{
  scene(115,(read,piece)=>{
    const desk=piece('Desk in the evening'),key=piece('Brass return')
    const keys=piece('Pressed keys'),bars=piece('Twenty-one green lamps · lamps')
    const sample=t=>{
      read(t,false,1)
      assert.equal(keys.count,desk.count*45)
      for(let i=0;i<21;i++){
        const top=points(bars,desk,i).reduce((y,p)=>Math.max(y,p.y),0)
        assert(top<13.7,'Bars overwhelm the letters at '+t)
      }
      const relative=pose(keys,29).invert().multiply(pose(key))
      assert(new Vector3().setFromMatrixPosition(relative).length()<.001,'Cap detached at '+t)
      return new Vector3().setFromMatrixPosition(pose(desk).invert().multiply(pose(key))).y
    }
    for(const end of [32.13,64.61,97.17,129.731]){
      const resting=sample(end-.63),pressed=sample(end)
      assert(resting-pressed>.3&&Math.abs(sample(end+.62)-resting)<.001)
      sample(end+4.37)
    }
  })
})

test('63 · neither flask reaches into the raised deck or its partner',()=>{
  scene(63,(read,piece)=>{
    const tower=piece('Two signal rooms')
    for(const t of [31,95,116,137,25,27,33,45,53,93,97,106,113,122,129.27,132,133.22,134.57,135.89,136.83,138.51,163]){
      read(t)
      for(const side of [-1,1]){
        const glass=piece('Elixir '+side+' · lamps'),brass=piece('Elixir '+side)
        const deck=piece('Counterweight and deck '+side)
        for(const p of points(glass,deck)){
          const x=-side*p.x
          assert(x< -.181||x>11.317||Math.abs(p.y)>.2865||Math.abs(p.z)>2.3355,
            'Glass intersects the deck at '+t+' s, '+p.toArray().map(v=>v.toFixed(3)))
        }
        for(const p of points(brass,tower).concat(points(glass,tower))){
          assert(side*p.x>.23,'Flasks touch at '+t)
        }
        const socket=new Vector3(-side*9.27,0,0).applyMatrix4(pose(deck))
        assert(socket.distanceTo(new Vector3().setFromMatrixPosition(pose(brass)))<.001)
      }
    }
  })
})

test('63 · each pair lags the accelerating spans, overshoots and settles independently of seeks',()=>{
  scene(63,(read,piece)=>{
    const tower=piece('Two signal rooms')
    const tilt=(t,reduced=false)=>{
      read(t,reduced)
      const [l,r]=[-1,1].map(s=>{
        const m=pose(tower).invert().multiply(pose(piece('Elixir '+s)))
        return new Vector3(0,-1,0).transformDirection(m).x
      })
      assert(Math.abs(l+r)<.001,'Both flasks lean the same way at '+t)
      return r
    }
    for(const [start,stop] of [[25.43,30.41],[89.13,94.17],[110.41,115.17],[131.79,136.59]]){
      const lag=tilt(start+2.31)
      assert(lag< -.103&&tilt(stop+.39)>.17)
      assert(tilt(stop+1.97)< -.061&&Math.abs(tilt(stop+5.11))<.05)
      assert(Math.abs(tilt(start+2.31,true))<.001)
      assert.equal(tilt(start+2.31),lag)
    }
  })
})

test('63 · a compressed preview keeps the suspension in sync with the deck',()=>{
  scene(63,(read,piece)=>{
    const swing=()=>{
      const deck=piece('Counterweight and deck 1'),glass=piece('Elixir 1')
      return new Vector3(0,-1,0).transformDirection(pose(deck).invert().multiply(pose(glass)))
    }
    read(136.93)
    const expected=swing()
    read(136.93,false,0,91)
    assert(swing().distanceTo(expected)<.001,'Preview and support clocks diverge')
  })
})

test('102 · windblown snow fades to clear air without drawing dark lines on the sky',()=>{
  scene(102,(read,piece)=>{
    const snow=piece('Ribbons of driven snow · lamps')
    const level=(t,reduced=false)=>{
      read(t,reduced)
      const {color,opacity}=snow.material
      assert(color.r>.89&&color.g>.89&&color.b>.89,'Wind darkens the snow at '+t)
      return opacity
    }
    const gale=level(57)
    assert(gale>.21&&gale<.61)
    assert(level(81)<gale*.17&&level(153.58)<gale*.17)
    assert.equal(level(57,true),0)
    assert.equal(snow.material.blending,AdditiveBlending)
    assert.equal(level(57),gale)
  })
})

test('102 · melting crystals travel on the actual midribs of the bending leaves',()=>{
  scene(102,(read,piece)=>{
    const leaf=piece('Opposite serrated leaves'),vein=piece('Opposite serrated leaves · lamps')
    const ice=piece('Rime on the midribs · lamps')
    read(8)
    assert(!ice.visible)
    read(121)
    // Average the six unique points of every ring in the central vein.
    // Its 39 straight segments stand proud of the leaf surface.
    const ribs=points(vein,leaf).slice(0,280)
    const path=Array.from({length:40},(_,i)=>ribs.slice(i*7,i*7+6).reduce((a,p)=>a.add(p),new Vector3()).divideScalar(6))
    const sample=(t,j)=>{
      read(t)
      const point=new Vector3().setFromMatrixPosition(pose(leaf,j).invert().multiply(pose(ice,j)))
      const n=path.findIndex(p=>p.x>=point.x-.0003)
      assert(n>0)
      const a=path[n-1],b=path[n]
      const centre=a.clone().lerp(b,(point.x-a.x)/(b.x-a.x))
      assert(point.distanceTo(centre)<.002,'Ice left its vein on leaf '+j+' at '+t)
      return point.x
    }
    for(let j=0;j<14;j++)for(const t of [57,121,146.85,147.91])sample(t,j)
    const first=sample(146.81,0),moved=sample(147.93,0)
    assert(moved>first+.8&&moved<9.637)
    assert.equal(sample(146.81,0),first)
    read(150.4)
    assert(!ice.visible,'Ice remains after the final thaw')
  })
})
