import * as T from 'three'
import {lerp,noise2,Rng,smooth} from '../core/math'
import {elevation,latitude} from '../manhattan/line'
import {blocks} from './surface'
import type {V} from './props'
import type {Plateau} from './wastes'

/** Each row is a closed contour. Sharing the first column across the seam
 * makes even a backlit sandstone arch read as one continuous outcrop. */
export function layers(rows:number,columns:number,sample:(i:number,j:number)=>V){
  const vertices=new Float32Array((rows+1)*columns*3)
  const index=new Uint32Array(rows*columns*6)
  for(let i=0;i<=rows;i++)for(let j=0;j<columns;j++){
    const a=i*columns+j,b=i*columns+(j+1)%columns
    vertices.set(sample(i,j),a*3)
    if(i<rows)index.set([a,a+columns,b,b,a+columns,b+columns],a*6)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(vertices,3))
  g.setIndex(new T.BufferAttribute(index,1))
  g.computeVertexNormals()
  return g
}


export const profiles=[
  // Angularity, shear across the fault, and the radial section from
  // the talus apron through the softer strata to the final caprock.
  [3.4,.11,[1,.984,.741,.38,.29,.247,.186,.164,.193,.143,.127,.119,.069,.036,0]],
  [4.6,.21,[1,.996,.891,.72,.689,.718,.706,.648,.619,.582,.592,.674,.658,.623,0]],
  [2.1,.145,[1,.929,.831,.663,.594,.541,.527,.421,.374,.369,.312,.264,.252,.214,0]],
  [5.2,.063,[1,.937,.845,.753,.721,.714,.659,.489,.472,.451,.417,.286,.271,.268,0]],
  [3.2,.094,[1,.98,.84,.39,.34,.29,.264,.25,.233,.221,.236,.38,.397,.391,0]],
  [6.3,.079,[1,.921,.84,.789,.77,.755,.767,.812,.806,.799,.802,.764,.749,.738,0]],
  [2.4,.173,[1,.926,.79,.714,.623,.591,.397,.284,.216,.191,.158,.128,.089,.061,0]],
  [4.9,.043,[1,.993,.91,.684,.613,.523,.411,.374,.281,.285,.231,.177,.154,.143,0]],
] as const

// Each coarse ring and meridian also belongs to the detailed surface.
// A hardness change at one stratum can support a broad overhang. Rock
// above the fault follows the same shear, from every viewing direction.
export function tableRock(style:number,fine:boolean){
  const [edge,slip,radii]=profiles[style]
  const heights=[-.61,-.067,.044,.137,.196,.263,.34,.481,.638,.731,.851,.913,.969,.987,1.014]
  const seed=7311+43*style,rng=new Rng(seed)
  const drift=rng.range(-.095,.117),lean=rng.range(-.121,.113)
  const ledges=heights.map(()=>rng.range(-.021,.031))
  const n=fine?2:1,m=24*n
  return layers(14*n,m,(i,j)=>{
    if(i===14*n)return [drift,1.013,lean]
    const level=Math.floor(i/n),weight=i/n-level
    const h=lerp(heights[level],heights[level+1],weight)
    const phi=2*Math.PI*j/m
    const a=Math.cos(phi),b=Math.sin(phi)
    const x=seed+a,z=seed*.71+b
    const azimuth=noise2(x*2.43,z*2.43)
    const joint=noise2(x*5.11,z*5.11)
    const cap=smooth(.009,.613,h)
    const step=lerp(ledges[level],ledges[level+1],weight)
    const side=1/Math.pow(Math.abs(a)**edge+Math.abs(b)**edge,1/edge)
    const cut=.59+.63*joint+.26*azimuth
    const line=1+.36*(azimuth-.5)+.21*(joint-.5)
    const facet=lerp(line,cut,.42*cap)
    const dip=.029*Math.sin(11.6*h+style)
    const radius=lerp(radii[level],radii[level+1],weight)
    const fracture=smooth(.37,.77,noise2(x*.631,z*.631))
    const shift=fracture*slip*smooth(.33,.69,h)
    const tooth=weight*(noise2(x*9.1+i,z*9.3)-.5)*.116
    const form=radius*(facet+step+tooth+dip)*lerp(1,side,cap)
    const r=Math.max(.041,Math.min(1.196,form))
    const crown=(azimuth-.48)*.131+(joint-.51)*.064
    const ripple=.013*Math.sin(3*phi+style)
    const y=h+(ripple+crown)*smooth(-.03,.91,h)
    return [a*r*.89+drift*h+shift,y,b*r+lean*h]
  })
}

interface Stack {
  x:number
  y:number
  z:number
  r:number
  h:number
  depth:number
  yaw:number
  tint:number
  style:number
  far:boolean
}

/** Mark the cliff line, checking even the distant columns against
 * the upper air lanes. Their foot is keyed to the low-relief layer. */
export function escarpments(ground:Plateau){
  const rng=new Rng(784137),stacks:Stack[]=[]
  const hill=(x:number,z:number,r:number,altitude:number,far=false)=>{
    const depth=r*rng.range(.682,1)
    const y=Math.min(elevation(z)-.68,ground.height(x,z))-(far?2.15:.14)
    const restricted=x+1.38*r> -145&&x-1.38*r<301
    const h=restricted?Math.min(altitude,(112-y)/1.141):altitude
    const yaw=rng.range(0,Math.PI*2)
    const tint=rng.range(.681,1.16),style=rng.int(0,profiles.length-1)
    stacks.push({x,y,z,r,h,depth,yaw,tint,style,far})
  }
  for(const {z,i} of blocks()){
    if(i%3!==0){
      const x=rng.range(65,88)
      hill(x,z,19,rng.range(15,44))
      if(i%4===1)hill(x+14,z-7,8,rng.range(31,65))
    }
    if(rng.chance(.48))hill(225,z,17,rng.range(9,56))
    if(rng.chance(.67))hill(-rng.range(87,136),z+rng.range(-8,8),rng.range(11,23),rng.range(7,39))
  }
  for(const sign of [-1,1])for(let i=0;i<98;i++){
    const x=(sign<0?0:158)+sign*rng.range(174,562)
    const z=rng.range(latitude(97)-361,latitude(57)+361)
    const r=rng.range(16,81),h=rng.range(24,97)
    hill(x,z,r,h,true)
    if(rng.chance(.37))hill(x+r*.61,z+r*.85,r*.51,h*rng.range(.8,1.3),true)
  }
  for(const sign of [-1,1])for(let j=0;j<40;j++){
    const x=rng.range(-361,431),z=sign<0?latitude(97):latitude(57)
    hill(x,z+sign*rng.range(89,419),rng.range(11,44),rng.range(21,99),true)
  }
  return stacks
}
