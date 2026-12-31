import * as T from 'three'
import {elevation,FIFTH,half,latitude,MADISON,width} from '../manhattan/line'
import {streetLevel} from './streets'
import {roomLayer} from './sight'
import {local,type Entry,type Point} from './addresses'

// Reuse the survey cuts in the paving, including the four cross-park
// approaches. A faded salt line and scattered grit follow the middle of
// the sidewalk. Keep both ends back from the dropped curb.
function paths(){
  const xyz:number[]=[],profile:number[]=[],index:number[]=[]
  const stretch=(x0:number,x1:number,z0:number,z1:number,along:boolean)=>{
    const n=xyz.length/3
    const size=along?z1-z0:x1-x0
    for(const x of [x0,x1])for(const z of [z0,z1]){
      xyz.push(x,elevation(z)+.172,z)
      profile.push(along?x===x0?-1:1:z===z0?-1:1,along?z-z0:x-x0,size)
    }
    index.push(n,n+1,n+2,n+2,n+1,n+3)
  }
  const cut=(i:number)=>i<=59||i===65||i===79||i===86||i===97
  const a=FIFTH-half(FIFTH),b=FIFTH+half(FIFTH),c=MADISON-half(MADISON),d=MADISON+half(MADISON)
  for(let street=57;street<=96;street++){
    const north=latitude(street+1),south=latitude(street)
    const start=north+width(street+1),end=south-width(street)
    const lane=2.116,r=1.284
    const q=a-lane
    stretch(q-r,q+r,cut(street+1)?start+.38:north,cut(street)?end-.38:south,true)
    for(const [west,east] of [[b,c],[d,294],[310,382]]){
      for(const x of east===382?[west+lane]:[west+lane,east-lane]){
        stretch(x-r,x+r,start+.297,end-.297,true)
      }
      for(const z of [start+lane,end-lane])stretch(west+1.784,east-1.784,z-r,z+r,false)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('route',new T.Float32BufferAttribute(profile,3))
  g.setIndex(index)
  return g
}

const paving={
  transparent:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,depthWrite:false,
}
export class Grit {
  private readonly mesh
  constructor(root:T.Object3D){
    const mat=new T.ShaderMaterial({...paving,
      vertexShader:`
        attribute vec3 route;
        varying vec3 lane,spot;
        void main(){
          lane=route;
          spot=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 lane,spot;
        float chip(vec2 p){
          vec3 q=fract(p.yxy*.1273);
          q+=dot(q,q.xzy+38.245);
          return fract((q.x+q.y)*q.z);
        }
        void main(){
          float closeUp=1.-smoothstep(32.,66.,length(cameraPosition-spot));
          float end=smoothstep(.02,1.998,min(lane.y,lane.z-lane.y));
          float x=lane.x+.074*sin(lane.y*1.276)+.042*sin(lane.y*2.576);
          vec2 cell=spot.xz*38.713;
          float coarse=chip(floor(cell));
          float pixel=length(fwidth(cell));
          vec2 shift=fract(vec2(coarse*371.1,coarse*149.37))-.5;
          vec2 grain=fract(cell)-.5-.692*shift;
          float size=.061+.082*fract(coarse*69.27);
          float pin=1.-smoothstep(.3*size,size+min(.131,pixel*.389),length(grain));
          float salt=(1.-smoothstep(.104,.771,pixel))*smoothstep(.448,.841,coarse)*pin;
          float fleck=sin(spot.x*29.353+sin(spot.z*19.39)*.772)*sin(spot.z*17.24);
          x+=fleck*.042*(1.-smoothstep(.122,.643,pixel));
          float track=1.-smoothstep(.1,.734,abs(x));
          float edge=smoothstep(.328,.547,abs(x))*(1.-smoothstep(.557,.884,abs(x)));
          float tread=.881+.119*sin(x*22.+.62*sin(lane.y*.457));
          float residue=.558+.247*sin(lane.y*4.513+x*9.124)+.154*fleck;
          float pale=edge*residue*.089+salt*(.058+.219*edge+.104*track);
          float dark=track*tread*.237;
          float fade=closeUp*end*(1.-smoothstep(.878,1.,abs(lane.x)));
          vec3 color=mix(vec3(.073,.061,.057),vec3(.846,.794,.726),pale/max(.001,pale+dark));
          gl_FragColor=vec4(color,fade*(pale+dark));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`})
    this.mesh=new T.Mesh(paths(),mat)
    this.mesh.name='Winter · salt paths'
    this.mesh.renderOrder=-3
    root.add(this.mesh)
  }
  dispose(){
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}

const tread=`
  varying vec3 stepData;
  varying vec2 foot;
  uniform float time;
  void main(){
    float age=time-stepData.z;
    float wet=1.-step(0.,stepData.y);
    float duration=mix(39.,18.,wet);
    float wear=1.-smoothstep(duration*.45,duration,age);
    vec2 q=vec2(foot.x*stepData.x,foot.y);
    float toe=length(vec2((q.x+.047-.109*q.y)*1.476,(q.y-.349)*1.958));
    vec2 box=abs(q-vec2(.098,-.517))-vec2(.348,.147);
    float heel=(length(max(vec2(0.),box))+min(0.,max(box.x,box.y)))*4.81;
    float edge=min(toe-1.,heel-1.);
    float blur=clamp(.582*fwidth(edge),.031,.281);
    float sole=1.-smoothstep(-blur,blur,edge);
    float grit=sin(51.*q.y+10.*abs(q.x)+stepData.z);
    float tread=1.-.432*smoothstep(.4,.89,grit);
    float ridge=(1.-smoothstep(.004,.318,edge))*(1.-sole)*(1.-wet);
    float opacity=(sole*tread+.38*ridge)*abs(stepData.y)*wear;
    vec3 ink=mix(vec3(.029,.048,.071),vec3(.83,.93,1.),ridge);
    gl_FragColor=vec4(ink,opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

// A fixed ring stores at most 48 impressions. Each stride alternates the
// boot and scuffs the snow. Water carried inside fades with every step.
const count=48
export class Tracks {
  private readonly profile=new T.InstancedBufferAttribute(new Float32Array(3*count),3).setUsage(T.DynamicDrawUsage)
  private readonly mesh
  private readonly m=new T.Matrix4()
  private next=0
  private left=1
  private wet=0
  private last=-Infinity
  constructor(root:T.Group){
    const mat=new T.ShaderMaterial({...paving,
      uniforms:{time:{value:0}},
      vertexShader:`
        attribute vec3 tracks;
        varying vec3 stepData;
        varying vec2 foot;
        void main(){
          stepData=tracks;
          foot=position.xy;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader:tread})
    const shape=new T.PlaneGeometry(2,2)
    shape.setAttribute('tracks',this.profile)
    this.mesh=new T.InstancedMesh(shape,mat,count)
    this.mesh.name='Footprints'
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.mesh.layers.enable(roomLayer)
    this.mesh.renderOrder=-1
    this.mesh.frustumCulled=false
    this.clear()
    root.add(this.mesh)
  }
  place(time:number,eye:Point,yaw:number,snow:boolean,inside?:Entry,platform?:(x:number,z:number)=>number){
    const boot=this.left=-this.left
    const x=eye.x+.093*boot*Math.cos(yaw),z=eye.z-.093*boot*Math.sin(yaw)
    const angle=yaw-boot*.121
    const c=Math.cos(angle),s=Math.sin(angle)
    let y:number,pressure:number,slope=0
    if(inside){
      this.wet*=.668
      if(this.wet<.092)return
      const {u,d}=local(inside,{x,z})
      if(d<.179||d>inside.depth-.179||Math.abs(u)>inside.width*.5-.169)return
      y=inside.y+.004
      pressure=-.427*this.wet
    }else{
      this.wet=1
      if(!snow&&!platform)return
      const offset=platform?platform(x,z)-elevation(z):.17
      y=elevation(z)+offset+.005
      // Never bridge a curb, stair or the raised sill with a flat decal.
      for(const dx of [-.196,.196])for(const dz of [-.196,.196]){
        const h=(platform??streetLevel)(x+dx,z+dz)-elevation(z+dz)
        if(Math.abs(h-offset)>.018)return
      }
      slope=elevation(z+.5)-elevation(z-.5)
      pressure=snow?.426:-.318
    }
    const w=.089,h=.168
    this.m.set(c*w,-s*h,0,x,-s*w*slope,-c*h*slope,1,y,-s*w,-c*h,0,z,0,0,0,1)
    const i=this.next
    this.mesh.setMatrixAt(i,this.m)
    this.profile.setXYZ(i,boot,pressure,time)
    this.mesh.count=Math.min(count,this.mesh.count+1)
    this.next=(i+1)%count
    this.mesh.visible=true
    this.profile.needsUpdate=this.mesh.instanceMatrix.needsUpdate=true
    this.last=time
  }
  update(time:number){
    if(!this.mesh.visible)return
    this.mesh.material.uniforms.time.value=time
    if(time-this.last>39)this.clear()
  }
  clear(){
    this.last=-Infinity
    this.next=this.wet=this.mesh.count=0
    this.mesh.visible=false
  }
  dispose(){
    this.mesh.removeFromParent()
    this.mesh.dispose()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
