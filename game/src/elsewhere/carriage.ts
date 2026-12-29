import * as T from 'three'
import {Builder} from '../core/builder'
import {carriageTrack,routesThroughPark} from './bridle'
import {reflect} from './film'
import {landau,wheel} from './landau'
import {limbs,mare,muzzle} from './mare'
import type {Lawn} from './meadow'
import type {V} from './props'
import type {Site} from './site'
import {spring,stride,trot} from './trot'

type Course=ReturnType<typeof carriageTrack>

/** Use the ground on both sides of the track and both ends of each
 * axle or body. A bend turns the forecarriage independently. */
function frame(lawn:Lawn,course:Course,at:number,reach:number){
  const a=course.at(at-reach),b=course.at(at+reach)
  const ay=lawn.at(a.x,a.z),by=lawn.at(b.x,b.z)
  const x=(a.x+b.x)*.5,y=(ay+by)*.5,z=(a.z+b.z)*.5
  const front=new T.Vector3(b.x-a.x,by-ay,b.z-a.z).normalize()
  const right=new T.Vector3(front.z,0,-front.x).normalize()
  right.y=.5*(lawn.at(x+right.x,z+right.z)-lawn.at(x-right.x,z-right.z))
  const up=new T.Vector3().crossVectors(front,right).normalize()
  right.crossVectors(up,front)
  return new T.Matrix4().makeBasis(right,up,front).setPosition(x,y,z)
}

function footfall(){
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
    vertexShader:/*glsl*/`
      varying vec2 offset;
      void main(){
        offset=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:/*glsl*/`
      varying vec2 offset;
      void main(){
        float k=1.-smoothstep(.08,1.,dot(offset,offset));
        gl_FragColor=vec4(.029,.014,.006,k*.703);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
}

const vertical=new T.Vector3(0,1,0)
function between(start:T.Vector3,end:T.Vector3,radius:number){
  const vector=end.clone().sub(start),length=vector.length()
  const axis=new T.Quaternion().setFromUnitVectors(vertical,vector.normalize())
  return new T.Matrix4().compose(start,axis,new T.Vector3(radius,length,radius))
}
const offset=(basis:T.Matrix4,p:V)=>new T.Vector3(...p).applyMatrix4(basis)
const pose=(basis:T.Matrix4,p:V)=>basis.clone().multiply(new T.Matrix4().makeTranslation(...p))

const coats=[
  new T.Color(1.22,1.76,2.09),new T.Color(.269,.418,.58),
  new T.Color(1.219,1.37,1.204),new T.Color(.697,1.19,1.67),
]

function varnish(site:Site){
  const mat=site.material(new T.MeshPhongMaterial({vertexColors:true,shininess:26,specular:0x746454}))
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,site.u)
    s.fragmentShader='uniform float dark,storm; uniform vec3 skyline;\n'+s.fragmentShader
      .replace('#include <opaque_fragment>',/*glsl*/`
        float edge=1.-max(0.,dot(normal,normalize(vViewPosition)));
        vec3 day=mix(skyline,vec3(.36,.4,.61),.381);
        outgoingLight+=day*(.014+.116*edge*edge)*(.79+.57*storm-.61*dark);
        #include <opaque_fragment>
      `)
  }
  return mat
}

export function* coaches(site:Site,lawn:Lawn){
  const roster:{course:Course;origin:number;pace:number;tint:T.Color}[]=[]
  for(const [i,road] of routesThroughPark.entries()){
    const course=carriageTrack(road)
    const pairs=Math.ceil(course.length/192)
    for(let j=0;j<pairs;j++){
      const origin=course.length/pairs*(j+.036+.183*i)
      roster.push({course,origin,pace:2.593+.09*i,tint:coats[(i+j)%coats.length]})
    }
    if(i%2===1)yield
  }
  const finish=varnish(site)
  const groups:T.InstancedMesh[]=[]
  const batch=(name:string,shape:Builder|T.BufferGeometry,units=1,color=false,material:T.Material=finish)=>{
    const g=shape instanceof Builder?shape.geometry():shape
    const mesh=new T.InstancedMesh(g,material,units*roster.length)
    mesh.name=name
    mesh.castShadow=mesh.receiveShadow=material===finish
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    if(color){
      mesh.setColorAt(0,coats[0])
      mesh.instanceColor!.setUsage(T.DynamicDrawUsage)
    }
    groups.push(mesh)
    site.root.add(material.transparent?mesh:reflect(mesh))
    return (m:T.Matrix4,tint?:T.Color)=>{
      if(tint)mesh.setColorAt(mesh.count,tint)
      mesh.setMatrixAt(mesh.count++,m)
    }
  }
  const {b,lit}=landau()
  const car=batch('Park carriages',b),lantern=batch('Coach lights',lit,1,false,site.lit)
  const oak=batch('Oak carriage wheels',wheel(),4)
  yield
  const horse=batch('Harness horses',mare(),1,true)
  const head=batch('Bridles',muzzle(),1,true)
  const {thigh,shin,ankle,shoe,tail}=limbs()
  const muscle=batch('Shoulders and quarters',thigh,4,true)
  const lower=batch('Forearms and gaskins',shin,4,true)
  const cannon=batch('Cannon bones',ankle,4)
  const iron=batch('Horse shoes',shoe,4)
  const tuft=batch('Switching tails',tail)
  const trace=batch('Shafts and reins',new Builder('indexed').cyl(1,1,1,0x37201a,[0,.5,0],undefined,6),10)
  const shadow=batch('Carriage shade',new T.PlaneGeometry(1,1).rotateX(-Math.PI*.5),10,false,footfall())
  const vector=new T.Vector3()
  yield
  site.move.push(()=>{
    for(const g of groups)g.count=0
    const radius=site.small?94:149
    for(const {course,origin,pace,tint} of roster){
      const d=origin+pace*site.time
      const focus=course.at(d)
      if((focus.x-site.focus.x)**2+(focus.z-site.focus.z)**2>radius*radius)continue
      const phase=d/stride*Math.PI*2
      const coach=frame(lawn,course,d,.914)
      const body=pose(coach,[0,.013*Math.sin(phase*2-.36),0])
      car(body)
      lantern(body)
      shadow(pose(coach,[0,.037,0]).scale(vector.set(2.64,1,4.47)))
      for(const axle of [-1,1]){
        const r=axle>0?.487:.621
        const pivot=frame(lawn,course,d+axle*.914,.31)
        for(const side of [-1,1]){
          shadow(pose(pivot,[side*.774,.022,0]).scale(vector.set(.563,1,.933)))
          const m=pose(pivot,[side*.774,r,0])
          m.multiply(new T.Matrix4().makeRotationX(d/r))
          if(side<0)m.multiply(new T.Matrix4().makeRotationY(Math.PI))
          oak(m.scale(vector.setScalar(r)))
        }
      }
      const along=d+3.264
      const base=frame(lawn,course,along,.64)
      shadow(pose(base,[0,.029,.03]).scale(vector.set(1.57,1,3.39)))
      const chest=pose(base,[0,spring(along),0])
      horse(chest,tint)
      const poll=pose(chest,[0,1.974,1.026])
        .multiply(new T.Matrix4().makeRotationX(.054*Math.sin(2*phase-.87)))
        .multiply(new T.Matrix4().makeRotationY(.061*Math.cos(phase*.32)))
        .multiply(new T.Matrix4().makeTranslation(0,-1.974,-1.026))
      head(poll,tint)
      tuft(pose(chest,[0,1.546,-.941])
        .multiply(new T.Matrix4().makeRotationZ(.17*Math.sin(phase*.72)+.074*Math.cos(phase*1.3))))
      for(const side of [-1,1]){
        for(const fore of [true,false]){
          const leg=trot(along,fore,side)
          const x=side*(fore?.171:.183)
          const joint=({y,z}:{y:number;z:number})=>offset(base,[x,y,z])
          const elbow=joint(leg.elbow),knee=joint(leg.knee)
          muscle(between(elbow,joint(leg.hip),fore?.87:1.11),tint)
          lower(between(knee,elbow,fore?.89:1.13),tint)
          cannon(between(joint(leg.ankle),knee,1))
          const radius=.448-.877*leg.shoe.y
          shadow(pose(base,[x,.021,leg.shoe.z]).scale(vector.set(.74*radius,1,radius)))
          iron(pose(base,[x,leg.shoe.y,leg.shoe.z]).multiply(new T.Matrix4().makeRotationX(leg.pitch)))
        }
        const shaft=offset(body,[side*.477,1.043,.981])
        trace(between(shaft,offset(chest,[side*.399,1.207,.39]),.038))
        const hand=offset(body,[side*.157,1.827,.914])
        const ring=offset(chest,[side*.217,1.706,.096])
        const sag=hand.clone().lerp(ring,.5)
        sag.y-=.07
        trace(between(hand,sag,.014))
        trace(between(sag,ring,.014))
        const guide=offset(chest,[side*.292,1.691,.764])
        trace(between(ring,guide,.013))
        trace(between(guide,offset(poll,[side*.12,1.71,1.466]),.013))
      }
    }
    for(const g of groups){
      g.visible=g.count>0
      if(!g.visible)continue
      g.instanceMatrix.needsUpdate=true
      if(g.instanceColor)g.instanceColor.needsUpdate=true
    }
  })
}
