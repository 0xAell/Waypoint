import {Matrix4,Vector3} from 'three'
import {clamp,lerp,smooth} from '../core/math'
import {bench} from '../bus/saloon'
import {saloonLine} from '../bus/runner'
import {band} from '../passengers/tailor'
import type {Figure} from '../passengers/figure'
import type {Point,Sculpt,Side} from '../passengers/sculpt'

const length=.889
const brass='#bf9455',rubber='#211b24',ash='#6e3227'

export const handleAt=(d:Side):Point=>[-d*.023,-.058,0]
export const gripAngle=1.16

// The grip never changes hands. Sculpt the knuckles around the derby
// rather than rotating an open palm through the shaft on every step.
export function caneGrip(b:Sculpt,d:Side,c:string){
  b.place(handleAt(d),[-gripAngle,0,0],()=>{
    b.loft(c,[
      [.017,.011,.018,0,d*.017],[.02,.032,.036,0,d*.012],
      [.031,.04,.046,-.002,d*.009],[.046,.036,.041,0,d*.012],
      [.054,.023,.028,0,d*.016],[.057,0,0,0,d*.018],
    ],13)
    b.stroke(c,[
      [d*.017,.032,.013,.022],[d*.022,.033,.035,.033],
      [d*.023,.024,.055,.032],[d*.021,.022,.073,.025],[d*.021,.021,.076,.002],
    ],10,10,.914)
    for(let i=0;i<4;i++){
      const z=(i-1.5)*.021
      const bend=i===3?.005:0
      b.stroke(c,[
        [d*.008,.036,z,.013],
        [-d*.012,.033,z,.013],
        [-d*.024,.02,z,.012],
        [-d*.025,-.001,z+.001,.011],
        [-d*.017,-.017+bend,z+.003,.01],
        [-d*.009,-.021+bend,z+.004,.007],
        [-d*.004,-.022+bend,z+.005,.001],
      ],12,7)
    }
    b.stroke(c,[
      [d*.032,.039,-.017,.018],[d*.032,.02,-.031,.016],
      [d*.022,.003,-.042,.014],[d*.012,-.013,-.043,.011],
      [d*.008,-.015,-.043,.001],
    ],10,7)
  })
}

// A polished derby grip, shock cord inside the segmented tube and a
// replaceable rubber foot. The passenger keeps it open on a short ride.
export function stick(b:Sculpt,f:Figure){
  f.extra(b,'cane',f.torso,[.17,.046,-.154],(_b,cane)=>{
    b.surface(.185,.21,()=>{
      b.stroke(ash,[
        [0,.002,-.062,.002],[0,.004,-.057,.015],[0,.004,-.036,.019],
        [0,-.001,.016,.015],[0,-.004,.044,.016],[0,-.018,.069,.013],[0,-.031,.073,.009],[0,-.036,.071,.002],
      ],14,10,.89)
      b.stroke('#ae6741',[
        [0,.018,-.051,.001],[0,.02,-.032,.002],[0,.014,.018,.0016],[0,.009,.046,.0012],
      ],8,5)
      b.bead(ash,[0,-.008,-.005],[.015,.022,.027],11)
      b.loft('#4c2530',[[-length+.026,.009,.009],[-.074,.011,.011],[-.037,.012,.012],[-.012,.012,.012]],12)
    })
    b.metal(()=>{
      for(let i=0;i<4;i++){
        const y=-.049-i*.206
        band(b,brass,y,.013,.013,.021,0,.002,12)
        band(b,'#403642',y+.002,.0138,.0138,.005,0,.001,12)
      }
      b.bead('#e3bb7c',[.011,-.085,0],[.004,.006,.004],7)
    })
    // Wrist loop hangs loosely, just clear of the cuff.
    b.stroke('#512024',[[0,-.036,.012,.003],[.013,-.108,.028,.004],[0,-.154,.023,.004],[-.009,-.121,.014,.004],[0,-.036,.012,.003]],12,6)
    f.extra(b,'ferrule',cane,[0,-length,0],()=>{
      b.loft(rubber,[[0,0,0],[0,.014,.014],[.004,.016,.016],[.012,.016,.016],[.019,.013,.013],[.043,.012,.012],[.047,.008,.008]],12)
      band(b,'#383038',.026,.014,.014,.005,0,.001,12)
    })
  })
}

const down=new Vector3(0,-1,0),ankle=new Vector3(),tip=new Vector3(),grip=new Vector3()
const inverse=new Matrix4()
function floor(f:Figure,x:number,z:number){
  if(f.footing)return f.footing.rise(x,z,.014)
  if(!f.onboard)return 0
  const p=f.root.position,a=f.root.rotation.y,k=f.scale
  const X=p.x+k*(x*Math.cos(a)+z*Math.sin(a))
  const Z=p.z+k*(z*Math.cos(a)-x*Math.sin(a))
  return .013/k*smooth(.427,.341,Math.abs(X-saloonLine(Z)))*smooth(-4.078,-3.96,Z)*smooth(5.218,5.093,Z)
}

// Lead the shoe over a sill. The ferrule cannot follow the sharp
// riser at walking speed. Look a few inches ahead and lift it on a
// gentle arc instead. The continuous bridge ignores this margin.
function stepHeight(f:Figure,x:number,z:number){
  let y=Math.max(-.045,floor(f,x,z))
  if(f.onboard&&f.footing&&f.root.position.x>.7){
    for(let margin=.042;margin<.52;margin+=.042)
      y=Math.max(y,f.footing.rise(x,z,.014+margin)-.61*margin)
  }
  return y
}

// Called after the two foot solves. The cane advances with the opposite
// foot. The ferrule uses the same street, sill, bridge plate and runner
// as the shoes. Compute the grip in root coordinates so breathing, leaning
// or a soft cushion cannot push the end of the stick through the floor.
export function plant(f:Figure,d:Side){
  const leg=f.legs[d>0?0:1],s=f.sit,k=f.scale
  f.hips.updateMatrix()
  f.torso.updateMatrix()
  leg.thigh.updateMatrix()
  leg.shin.updateMatrix()
  ankle.copy(leg.shoe.position).applyMatrix4(leg.shin.matrix).applyMatrix4(leg.thigh.matrix).applyMatrix4(f.hips.matrix)
  const aisle=f.seatPose?.aisle??0
  const chair=smooth(.33,.04,Math.abs(f.root.position.z-bench[1]))
  const edge=f.seatPose?.edge??0
  // Bring the handle close to the coat for a diagonal step between
  // the timetable and the folded leaf. The ferrule follows the hand.
  const {x:across,z:along}=f.root.position
  const gap=Math.abs(along+4.45)
  const close=f.onboard&&gap<.7?smooth(.052,.308,gap)*smooth(.716,1.42,across)*smooth(2.09,1.89,across):0
  const x0=d*(.219-.039*aisle-.039*close)
  const x1=chair*(f.seatSide*.104+edge*.038)/k
  const z1=(-.392+Math.abs(edge)*chair*.049)/k
  const x=lerp(x0,x1,s)
  const z=lerp(clamp(ankle.z-.105,-.393,.161),z1,s)
  const xh=lerp(x0,d*.068+(chair*f.seatSide*.024),s)
  const base=stepHeight(f,x,z)
  const step=floor(f,ankle.x,ankle.z)
  const swing=.071*smooth(.009,.133,ankle.y-.096-clamp(base,step-.034,step))*(1-s)
  const zh=lerp(-.166-.114*smooth(.025,.214,base),-.352,s)
  const y=Math.max(base,Math.min(0,base)+swing)+.001
  const height=Math.sqrt(length*length-(x-xh)**2-(z-zh)**2)
  inverse.multiplyMatrices(f.hips.matrix,f.torso.matrix).invert()
  tip.set(x,y,z).applyMatrix4(inverse)
  grip.set(xh,y+height,zh).applyMatrix4(inverse)
  const cane=f.extras.cane
  cane.position.copy(grip)
  cane.scale.y=tip.sub(grip).length()/length
  cane.quaternion.setFromUnitVectors(down,tip.normalize())
  return cane
}
