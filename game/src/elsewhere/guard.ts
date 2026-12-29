import * as T from 'three'
import {Builder} from '../core/builder'
import {pin,rod,scatter,wire,type Pin} from './props'
import {ladder,refuge,seat,walls,type Wall} from './revetment'
import type {Site} from './site'

const slate=0x27384b,copper=0xcc8149,zinc=0x739597,cream=0xe2e5d9,alarm=0xf2681e
const pitch=.313

/** A bracket every fifth rung keeps the uprights clear of the wall. */
function steps(n:number){
  const b=new Builder('indexed')
  for(const s of [-1,1]){
    b.box(.078,pitch*n,.063,zinc,[-.518,pitch*n*.5,.318*s])
    for(let k=0;k<n;k+=5)b.box(.359,.088,.097,slate,[-.381,pitch*(k+.11),.318*s])
  }
  for(let j=0;j<n;j++){
    const y=(j+.5)*pitch
    b.box(.068,.049,.637,j%5===0?alarm:cream,[-.518,y,0])
  }
  return b
}

function gate(){
  const b=new Builder('indexed')
  for(const s of [-1,1]){
    const z=.413*s
    b.cyl(.059,.063,1.19,zinc,[0,.59,z],undefined,7)
    b.box(.153,.131,.146,copper,[0,.079,z])
    rod(b,[0,1.164,z],[-.521,1.066,.318*s],.049,alarm)
    rod(b,[-.521,1.066,.318*s],[-.518,-.163,.318*s],.049,alarm)
    b.box(.113,.191,.119,cream,[-.52,.713,.318*s])
    b.cyl(.074,.074,.132,slate,[0,1.063,z],undefined,7)
  }
  for(const y of [.644,1.074]){
    b.box(.081,.099,.838,alarm,[0,y,0])
    for(const z of [-.23,0,.23])b.box(.087,.105,.109,cream,[0,y,z])
  }
  b.box(.092,.514,.071,zinc,[0,.866,0])
  b.box(.138,.277,.331,slate,[0,.86,0])
  for(let j=0;j<3;j++)b.box(.152,.036,.111,cream,[0,.797+j*.063,.01])
  for(const s of [-1,1])b.box(.152,.194,.023,cream,[0,.849,s*.073])
  return b
}

function ring(){
  const b=new Builder('indexed')
  b.box(.258,.372,.19,zinc,[.039,.759,0])
  b.torus(.33,.078,alarm,[.171,.785,0],[0,Math.PI*.5,0])
  for(const [z,y] of [[0,.455],[0,1.115],[.33,.785],[-.33,.785]]){
    b.box(.163,z?.121:.169,z?.169:.121,cream,[.171,y,z])
  }
  wire(b,[.191,.891,-.33],[.191,.891,.33],.014,cream,.581,11)
  wire(b,[.204,.834,.34],[.204,.819,-.34],.013,copper,.524,10)
  return b
}

function pier(){
  const b=new Builder('indexed')
  b.box(.44,1,.71,slate,[-.415,.5,0])
  b.box(.29,.916,.51,zinc,[-.562,.53,0])
  b.box(.33,.171,.837,slate,[-.53,.887,0])
  b.box(.153,.069,.847,copper,[-.653,.937,0])
  b.box(.082,.792,.178,slate,[-.719,.431,0])
  b.box(.253,.258,.914,0x274349,[-.536,.129,0])
  return b
}

// Reuse the alignment scratch space while fitting 6,690 bays.
const tilt=new T.Matrix4(),scale=new T.Vector3()
function segment(q:Wall,start:number,end:number){
  const a=seat(q,start),b=seat(q,end)
  const p=pin(a.x,a.y,a.z,q.yaw)
  const width=q.length*(end-start)/q.bays
  const rise=b.y-a.y
  tilt.makeRotationX(-Math.atan2(rise,width))
  p.matrix.multiply(tilt).scale(scale.set(1,1,Math.hypot(rise,width)))
  return p
}

export function* guardrail(site:Site,paint:T.Material){
  const standards:Pin[]=[],rails:Pin[]=[],eyes:Pin[]=[],rings:Pin[]=[],gates:Pin[]=[]
  const ribs:Pin[]=[],sills:Pin[]=[]
  const sizes=new Map<number,Pin[]>()
  for(const [i,q] of walls().entries()){
    sills.push(segment(q,0,q.bays))
    for(let j=0;j<q.bays;j++){
      const a=seat(q,j)
      const p=pin(a.x,a.y,a.z,q.yaw)
      standards.push(p)
      if(j%4===0)eyes.push(p)
      if(j%3===1){
        const {bottom}=ladder(a.y)
        ribs.push(pin(a.x,bottom,a.z,q.yaw,[1,a.y-bottom,1]))
      }
      if(j===4&&!q.cross){
        rings.push(p)
        const b=seat(q,refuge)
        const {bottom,count,spacing}=ladder(b.y)
        const half=.412*q.bays/q.length
        rails.push(segment(q,j,refuge-half),segment(q,refuge+half,j+1))
        gates.push(pin(b.x,b.y,b.z,q.yaw))
        let slots=sizes.get(count)
        if(!slots)sizes.set(count,slots=[])
        slots.push(pin(b.x,bottom,b.z,q.yaw,[1,spacing/pitch,1]))
      }else rails.push(segment(q,j,j+1))
    }
    if(i%37===0)yield
  }

  const post=new Builder('indexed')
  post.box(.195,1.32,.196,slate,[0,.66,0])
  post.box(.278,.17,.266,zinc,[0,.091,0])
  post.box(.237,.115,.24,copper,[0,.863,0])
  post.box(.216,.15,.211,cream,[0,1.23,0])
  const cable=new Builder('indexed')
  cable.box(.091,.094,1.01,zinc,[0,1.08,.5])
  cable.box(.082,.129,1.01,slate,[0,.17,.5])
  cable.box(.027,.029,1.01,copper,[0,.79,.5])
  cable.box(.023,.025,1.01,cream,[0,.54,.5])
  const cap=new Builder('indexed')
  cap.box(.281,.367,1,slate,[-.33,-.237,.5])
  cap.box(.332,.071,1,zinc,[-.339,-.083,.5])
  cap.box(.067,.061,1,copper,[-.462,-.313,.5])
  const eye=new Builder('indexed')
  eye.box(.241,.143,.23,0x83e4f0,[0,1.36,0],undefined,1.61)
  scatter(site,'Breakwater posts',post,paint,standards,{far:188})
  scatter(site,'Storm cables',cable,paint,rails,{far:203,cast:true})
  scatter(site,'Dock lights',eye,site.lit,eyes,{far:247,mirror:true})
  scatter(site,'Rim girders',cap,paint,sills,{far:261,mirror:true})
  scatter(site,'Pressure piers',pier(),paint,ribs,{far:197,mirror:true})
  yield
  scatter(site,'Life rings',ring(),paint,rings,{far:91,mirror:true})
  scatter(site,'Rescue gates',gate(),paint,gates,{far:102,mirror:true})
  for(const [count,positions] of sizes){
    scatter(site,'Rescue ladder '+count,steps(count),paint,positions,{far:117,mirror:true})
  }
}
