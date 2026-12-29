import * as T from 'three'
import {smooth} from '../core/math'
import {elevation} from '../manhattan/line'
import {at,lots,type Entry,type Point} from './addresses'
import type {Company} from './company'
import {masonry,type Journal} from './journal'
import {sides} from './joinery'
import type {Sidewalk,Stall} from './sidewalk'
import {streetLevel} from './streets'
import {distance} from './trail'

const limit=160

// One premultiplied layer combines contact at the foot of a display with
// light cast by the shop. A dark contact attenuates the light below it.
// No geometry is needed behind a door or below the reflective road.
const vertexShader=`
 attribute vec3 profile;
 varying vec2 offset;
 varying vec3 style;
 void main(){
   style=profile;
   offset=position.xy;
   gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`
const fragmentShader=`
 uniform float dusk;
 varying vec2 offset;
 varying vec3 style;
 void main(){
   vec2 q=abs(offset);
   float shade=0.;
   vec3 light=vec3(0.);
   if(style.x>1.5){
     float travel=.5-.5*offset.y;
     float edge=1.-smoothstep(.721,1.,q.x);
     float door=1.-smoothstep(.012,.056+.12*travel,abs(q.x-style.z));
     float taper=(1.-travel)*(1.-travel);
     float face=smoothstep(0.,.052,travel);
     float beam=1.-smoothstep(.63,.96,q.x+.041*travel);
     float lit=(.51*edge+.49*beam)*(1.-.37*door)*taper*style.y*face;
     vec3 color=style.x<2.5?vec3(1.,.576,.244):vec3(.798,.871,1.);
     light=color*lit*(.008+.174*dusk);
     shade=(1.-smoothstep(.01,.149,travel))*edge*.31*min(1.,style.y*1.16);
   }else{
     float s=mix(length(q),max(q.x,q.y),style.x);
     float fall=1.-smoothstep(style.z,1.,s);
     shade=style.y*fall;
   }
   gl_FragColor=vec4(light,shade);
   #include <colorspace_fragment>
 }`

// Streets are already graded from one cross street to the next. Skip
// apertures at the park and trim the light short of any dropped curb.
const fronts=lots.map(l=>l.entry).filter(e=>e.x>0&&!e.landmark).sort((a,b)=>a.z-b.z)
const spans=new WeakMap<Entry,number>()
function length(e:Entry){
  const prev=spans.get(e)
  if(prev!==undefined)return prev
  const r=e.width*.5+.371
  const onSlab=(x:number,d:number)=>{
    const p=at(e,x,-d)
    return Math.abs(streetLevel(p.x,p.z)-elevation(p.z)-.17)<.004
  }
  let end=2.312
  while(end>.7&&(!onSlab(-r,end)||!onSlab(r,end)||!onSlab(0,end)))end-=.236
  if(end<.7||!onSlab(-r,.067)||!onSlab(r,.067))end=0
  spans.set(e,end)
  return end
}

export class Ground {
  private readonly profile=new T.InstancedBufferAttribute(new Float32Array(limit*3),3).setUsage(T.DynamicDrawUsage)
  private readonly material=new T.ShaderMaterial({
    uniforms:{dusk:{value:0}},vertexShader,fragmentShader,transparent:true,premultipliedAlpha:true,
    depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2
  })
  private readonly shape=new T.PlaneGeometry(2,2)
  private readonly mesh=new T.InstancedMesh(this.shape,this.material,limit)
  private readonly pose=new T.Matrix4()
  private scenery=0
  constructor(root:T.Group,private pavement:Sidewalk){
    const mesh=this.mesh
    mesh.name='Pavement · shop light and contact'
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.shape.setAttribute('profile',this.profile)
    mesh.renderOrder=-2
    mesh.frustumCulled=false
    this.clear()
    root.add(mesh)
  }
  private stamp(x:number,z:number,yaw:number,w:number,d:number,style:number,weight:number,depth:number){
    const mesh=this.mesh
    if(mesh.count>=limit)return
    const c=Math.cos(yaw),s=Math.sin(yaw),slope=elevation(z+.5)-elevation(z-.5)
    this.pose.set(
      c*w,-s*d,0,x,
      -s*w*slope,-c*d*slope,1,elevation(z)+.174,
      -s*w,-c*d,0,z,
      0,0,0,1
    )
    mesh.setMatrixAt(mesh.count,this.pose)
    this.profile.setXYZ(mesh.count++,style,weight,depth)
  }
  private contact(p:Stall,weight:number,near:boolean){
    const {x,z,hx:w,hz:d,yaw,model}=p
    const round=model==='coffee'||model==='planter'
    this.stamp(x,z,yaw,w+.314,d+.245,round?0:.66,weight*.322,.047)
    if(!near)return
    if(model==='flowers'||model==='coats'||round){
      this.stamp(x,z,yaw,w+.107,d+.091,round?0:.937,weight*.564,round?.276:.671)
      return
    }
    const c=Math.cos(yaw),s=Math.sin(yaw)
    const pad=(u:number,t:number,r:number,l=r)=>
      this.stamp(x+c*u+s*t,z-s*u+c*t,yaw,r,l,.161,weight*.616,.137)
    if(model==='cycle'){
      for(const i of sides)pad(i*.526,0,.19,.083)
      pad(-.226,.211,.1)
      return
    }
    let u=w-.086,v=d-.078
    if(model==='menu'){u=.284;v=.22}
    if(model==='press'||model==='post'){u=.21;v=.173}
    if(model==='books'||model==='vinyl'){u=w-.046;v=.177}
    if(model==='bags'){u=w-.087;v=.19}
    for(const i of sides)for(const j of sides)pad(i*u,j*v,.133)
  }
  sync(eye:Point,log:Journal,small:boolean,company:Company,night:number){
    this.mesh.count=0
    this.evening(night)
    const range=small?29:44
    let first=0,last=fronts.length
    while(first<last){
      const mid=(first+last)>>>1
      if(fronts[mid].z<eye.z-range-7)first=mid+1
      else last=mid
    }
    for(let i=first;i<fronts.length;i++){
      const e=fronts[i]
      if(e.z>eye.z+range+7)break
      if(Math.abs(e.x-eye.x)>range+7)continue
      const d=distance(e,eye),bits=log.damage(e.id)
      if(d<range){
        const span=length(e),r=e.width*.5+.371
        if(span){
          const p=at(e,0,-(span+.067)*.5)
          const cool=e.kind==='workshop'||e.kind==='gallery'||e.kind==='market'
          const intensity=smooth(range,range*.681,d)*(bits&masonry?.381:1)
          this.stamp(p.x,p.z,e.yaw,r,(span-.067)*.5,cool?3:2,intensity,Math.min(.79,e.width*.5-.295)/r)
        }
      }
      for(const p of this.pavement.at(e)){
        if(bits&p.bit)continue
        const d=distance(p,eye)
        if(d<range)this.contact(p,smooth(range,range*.73,d),d<(small?9:15))
      }
    }
    this.scenery=this.mesh.count
    this.people(company)
  }
  people(company:Company){
    const mesh=this.mesh
    mesh.count=this.scenery
    company.each((p,actor)=>{
      const {x,z,facing}=p
      const c=Math.cos(facing),s=Math.sin(facing),k=actor.look.scale
      this.stamp(x,z,facing,.493,.419,0,.284,0)
      for(const {boot} of actor.legs){
        const a=boot.rotation.y
        const u=(boot.position.x-.045*Math.sin(a))*k,v=(boot.position.z-.045*Math.cos(a))*k
        this.stamp(x+c*u+s*v,z-s*u+c*v,facing+a,.143*k,.209*k,0,.749,.238)
      }
    })
    mesh.visible=mesh.count>0
    if(mesh.visible)for(const attribute of [mesh.instanceMatrix,this.profile]){
      attribute.clearUpdateRanges()
      attribute.addUpdateRange(0,mesh.count*attribute.itemSize)
      attribute.needsUpdate=true
    }
  }
  evening(t:number){this.material.uniforms.dusk.value=t}
  clear(){
    this.mesh.visible=false
    this.scenery=this.mesh.count=0
  }
  dispose(){
    this.mesh.removeFromParent()
    this.mesh.dispose()
    this.material.dispose()
    this.shape.dispose()
  }
}
