import type {Builder} from '../../core/builder'
import {Strokes,surface,twig} from './forms'

const ink=0x272939,copper=0xaa643b,bronze=0xe3af64,cloth=0xefe1c1,snow=0xe3f7ff

/** Keep the same setbacks on every street. The first floor and the
 * carriage of its weight down to the pavement change with the trade. */
export function neighbourhood(number:number){
  if([11,64,80,91,117].includes(number))return 'court'
  if([10,68,109].includes(number))return 'station'
  if([1,3,31,63,89,98,118].includes(number))return 'quay'
  if([25,34,40,79,106,115].includes(number))return 'workroom'
  return 'cafe'
}

interface Street {
  band:number
  wall:number
  trim:number
  source:number
  bays:number
  snow?:boolean
}

function stoop(b:Builder,x:number,band:number,trim:number,frost:boolean){
  // Stone treads, the lower lip of each one left clear of snow by shoes.
  for(let j=0;j<3;j++){
    const d=1.54-.397*j
    b.box(2.74,.19,d,j===2?trim:band,[x,.097+.181*j,5.477+.5*d])
  }
  const rail=new Strokes()
  for(const s of [-1,1]){
    const end=x+1.181*s
    for(const [z,y] of [[6.011,1.427],[6.857,1.017]])rail.line([end,y-.913,z],[end,y,z],.047)
    rail.line([end,1.572,5.717],[end,.974,6.96],.058)
  }
  rail.merge(b,ink)
  // The fanlight over the landing follows the projecting half-round hood.
  surface(b,frost?snow:trim,10,1,(u,v)=>[x-1.437*Math.cos(Math.PI*u),
    2.993+.549*Math.sin(Math.PI*u)-v*.103,5.51+1.319*v],frost?2.71:1)
  surface(b,frost?trim:band,10,1,(u,v)=>[x-(1.43-.15*v)*Math.cos(Math.PI*u),
    2.871+(.519-.157*v)*Math.sin(Math.PI*u),6.823],frost?2.41:1)
}

function awning(b:Builder,x:number,paint:number){
  // Sewn canvas pulled taut over the ribs with a scallop per stripe.
  for(let i=0;i<7;i++){
    const left=x-1.431+i*.409
    const dye=i%2?cloth:paint
    surface(b,dye,1,3,(u,v)=>[left+.409*u,3.472-.583*v-.111*Math.sin(Math.PI*v),5.717+1.281*v])
    surface(b,dye,3,1,(u,v)=>[left+.409*u,2.89-v*(.161+.133*Math.sin(Math.PI*u)),6.998],1.87)
  }
}

function displayShelf(b:Builder,x:number,y:number){
  b.box(2.731,.137,.533,ink,[x,y,5.827])
  const stays=new Strokes()
  for(const s of [-1,1])stays.line([x+s*.913,.683,5.644],[x+s*.913,y-.023,5.977],.047)
  stays.merge(b,ink)
}

function windowSeat(b:Builder,x:number,colour:number){
  // A row of china cups under a hanging, pleated lampshade.
  displayShelf(b,x,.951)
  for(const i of [-1,0,1]){
    const k=x+i*.679
    twig(b,i===0?colour:cloth,[k,1.013,5.81],[k,1.276,5.81],.139,.201,6)
    b.box(.117,.156,.067,copper,[k+.196,1.157,5.803])
  }
  twig(b,ink,[x,2.492,5.778],[x,3.42,5.778],.027,.027,4)
  twig(b,colour,[x,2.14,5.778],[x,2.491,5.778],.403,.189,8)
}

function garden(b:Builder,x:number,trim:number,frost:boolean){
  // Young evergreens trimmed by hand, one holding more snow than the other.
  for(const s of [-1,1]){
    const k=x+.657*s,h=s===1?.837:1.191,z=6.619
    twig(b,copper,[k,-.039,z],[k,.617,z],.223,.337,7)
    twig(b,frost?snow:trim,[k,.563,z],[k,.637,z],.373,.38,7,1.43)
    const leaves=(u:number,v:number)=>{
      const a=2*Math.PI*u
      const r=.081+.263*(1-v*v)+.057*Math.sin(a*3+s)*v
      const y=.601+h*v-.073*Math.sin(a*2-s)*v*(1-v)
      return [k+.119*v*s+r*Math.cos(a),y,z+r*Math.sin(a)] as [number,number,number]
    }
    surface(b,0x426c55,7,2,leaves)
    if(frost)surface(b,snow,7,2,(u,v)=>{
      const a=2*Math.PI*u
      const from=.55+.151*Math.sin(3*a+s)+.093*s
      const [px,py,pz]=leaves(u,from+(1-from)*v)
      const m=1.117-v*v
      return [k+.119*s*v+(px-k-.119*s*v)*m,py+.039+.07*v,z+(pz-z)*m]
    },1.43)
  }
}

function freight(b:Builder,x:number,dye:number,letters:boolean){
  // At the ferry landing some of the parcels have a paper label.
  const twine=new Strokes()
  for(let i=0;i<3;i++){
    const k=x+[-.51,.471,-.617][i],z=6.591+.017*Math.sin(i*3.17)
    const d=i===1?.851:.437,w=i===2?.687:.943
    const base=i===2?.556:.119
    b.box(w,d,.679,i===2?dye:0xb98254,[k,base+.5*d,z])
    twine.band([k-.12,base,z+.351],[k-.12,base+d,z+.351],[.043,0,0])
    twine.band([k-.12,base+d+.011,z-.34],[k-.12,base+d+.011,z+.351],[.043,0,0])
    if(letters)b.box(.259,.141,.031,cloth,[k+.107,base+.49*d,z+.346],[0,0,.137])
  }
  twine.merge(b,ink)
  b.box(2.131,.331,.816,dye,[x,-.039,6.59])
}

function crafts(b:Builder,x:number,paint:number,spools:boolean){
  const tones=[paint,copper,cloth,ink,bronze]
  displayShelf(b,x,1.353)
  for(let i=0;i<5;i++){
    const k=x+(i-2)*.401,h=.347+.137*Math.cos(5.731*i)
    if(spools){
      twig(b,tones[i],[k,1.421,5.837],[k,1.431+h,5.837],.169,.169,6)
      b.box(.391,.063,.369,cloth,[k,1.429+h,5.837])
    }else{
      b.box(.317,.39+h,.369,tones[i],[k,1.61+h*.5,5.847])
      b.box(.233,.047,.026,bronze,[k,1.717+h,6.034])
    }
  }
}

function waiting(b:Builder,x:number,paint:number){
  const frame=new Strokes()
  for(const side of [-1,1]){
    const k=x+.817*side
    frame.line([k,-.091,6.677],[k,.523,6.677],.057)
    frame.line([k,-.091,6.397],[k,1.24,6.243],.057)
  }
  frame.merge(b,ink)
  b.box(2.33,.141,.469,paint,[x,.546,6.507])
  b.box(2.33,.317,.091,paint,[x,1.031,6.273],[-.163,0,0])
  b.box(.731,.491,.379,copper,[x+.593,.862,6.507])
  b.box(.214,.117,.116,ink,[x+.593,1.157,6.507])
}

export const landing=(bays:number,number:number)=>Math.floor(bays*.5)+(number%3-1)

export function shops(b:Builder,l:Builder,number:number,o:Street){
  const {band,wall,trim,bays,source}=o
  const slab=bays*3.04+1.21
  const kind=neighbourhood(number),frost=!!o.snow
  const door=landing(bays,number)
  const frame=new Strokes(),joints=new Strokes()
  // Recessed half a metre behind the upper floors, with a deep soffit
  // and load-bearing piers. Preserve the plinth on steep roads.
  b.box(slab+.26,4.67,11.27,band,[0,1.125,-.47])
  b.box(slab+.31,.313,12.31,band,[0,3.564,0])
  b.box(slab+.389,.131,.651,frost?snow:trim,[0,3.751,6.041])
  for(let i=0;i<=bays;i++){
    const x=(i-bays*.5)*3.04
    const end=i===0||i===bays
    const centre=x+(i===0?-.27:i===bays?.27:0)
    const width=end?.927:.351
    b.box(width,4.341,1.143,end?wall:band,[centre,1.267,5.691])
    b.box(width+.136,.334,1.247,trim,[centre,3.24,5.723])
    b.box(width+.121,.739,1.213,band,[centre,.196,5.699])
    joints.band([centre,.517,6.272],[centre,3.087,6.272],[.041,0,0])
  }
  for(let i=0;i<bays;i++){
    const x=(i-.5*(bays-1))*3.04
    const shopTone=i===door&&number===91?0xffb578:(i+number)%4===2?0xafcfe1:source
    b.box(2.81,2.931,.231,ink,[x,1.761,5.239])
    surface(l,shopTone,1,1,(u,v)=>[x+2.54*(u-.5),1.876+2.36*(v-.5),5.47],i===door?.793:.631)
    frame.band([x-1.33,2.647,5.631],[x+1.33,2.647,5.631],[0,.054,0])
    if(i===door){
      for(const s of [-1,1]){
        b.box(.167,2.33,.341,trim,[x+s*.84,1.514,5.604])
        b.box(.733,.319,.391,wall,[x+s*.379,.533,5.586])
        b.box(.068,.473,.131,bronze,[x+s*.143,1.357,5.728])
      }
      b.box(.096,2.289,.341,trim,[x,1.514,5.61])
      if(kind==='court')stoop(b,x,band,trim,frost)
      else b.box(2.681,.377,1.109,trim,[x,.179,5.969])
      continue
    }
    b.box(2.781,1.391,1.011,band,[x,-.061,5.639])
    b.box(2.781,.139,.846,trim,[x,.638,5.819])
    const index=(i+number)%3
    for(const s of [-1,1])frame.band([x+s*.67,.667,5.526],[x+s*.67,3.114,5.526],[.031,0,0])
    if(kind==='cafe'){
      if(index!==2)awning(b,x,number===110?band:wall)
      if(index===1)windowSeat(b,x,band)
    }else if(kind==='court'){
      if(i===door-1)garden(b,x,trim,frost)
      for(const s of [-1,1])b.box(.367,2.293,.377,wall,[x+s*1.073,1.843,5.761])
    }else if(kind==='station'){
      if(index===0)waiting(b,x,band)
      if(index===1)for(let j=0;j<4;j++)
        joints.band([x-1.241,.917+.41*j,5.677],[x+1.241,.917+.41*j,5.677],[0,.063,0])
    }else if(kind==='quay'){
      if(index===0)freight(b,x,trim,number===98)
      if(index===2)for(const s of [-1,1])frame.line([x+s*1.217,.681,5.779],[x-s*1.217,2.617,5.779],.063)
    }else{
      if(index===1)crafts(b,x,band,number===106)
      if(index===0)for(let j=0;j<3;j++)
        frame.band([x-1.31,1.23+.503*j,5.679],[x+1.31,1.23+.503*j,5.679],[0,.043,0])
    }
  }
  if(kind==='station'||kind==='quay'){
    b.box(slab,.177,1.317,frost?snow:trim,[0,3.287,6.357],[.121,0,0])
    for(let i=0;i<=bays;i+=2){
      const x=(i-bays*.5)*3.04
      frame.line([x,2.617,6.161],[x,3.19,6.979],.061)
    }
  }
  frame.merge(b,ink)
  joints.merge(b,trim)
}
