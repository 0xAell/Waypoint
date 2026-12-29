import * as T from 'three'
import {roomLayer} from './sight'
import {clamp,Rng,smooth} from '../core/math'
import {lampSpread} from '../core/pigment'

type Substance='brick'|'glass'|'wood'|'pot'|'metal'|'paper'|'fabric'|'fruit'
export interface Spray {
  x:number; y:number; z:number; nx:number; nz:number
  floor:number; spread:number; force:number; substance:Substance; seed:number
  bounds?:{left:number;right:number;low:number;high:number}
}
interface Particle {
  x:number;y:number;z:number;vx:number;vy:number;vz:number
  life:number;t:number;spin:number;floor:number
  w:number;h:number;d:number;tint:T.Color
  glass:boolean;pitch:number;yaw:number;roll:number;angle:number;drag:number
}
const tint:Record<Substance,string[]>={
  brick:['#98614e','#cab798','#988372','#6a4233','#934d33'],
  glass:['#e2fbff','#a2c1c6','#d3dbcf','#789ba4','#e6eade'],
  wood:['#c08c59','#a16b42','#6a4838','#7b5230','#cab088'],
  pot:['#994735','#c5834b','#867249','#395c35','#a35331'],
  metal:['#67513f','#473e37','#a98959','#736856','#b0a995'],
  paper:['#f2e6c4','#dfc892','#eae3d9','#e0d9ce','#9d7253'],
  fabric:['#87694c','#426360','#904e40','#95622c','#b0a995'],
  fruit:['#b93120','#c8452f','#7e9a39','#ca862b','#87933c'],
}
const limit=212,dustLimit=72
const compose=new T.Object3D()

// An irregular sliver with a polished ridge. The broad faces catch a
// weak reflection, while its cut edge is visible even almost edge-on.
function slivers(dusk:{value:number}){
  const chip=new T.Shape()
  chip.moveTo(-.742,-.61)
  chip.lineTo(-.463,.824)
  chip.lineTo(.047,.981)
  chip.lineTo(.917,-.374)
  chip.lineTo(.581,-.846)
  chip.closePath()
  const shape=new T.ExtrudeGeometry(chip,{depth:.422,steps:1,
    bevelEnabled:true,bevelThickness:.191,bevelSize:.046,bevelSegments:1})
  shape.translate(0,0,-.211)
  shape.rotateX(-Math.PI*.5)
  const material=new T.MeshPhongMaterial({
    transparent:true,depthWrite:false,specular:0xb1c8d7,shininess:47,
  })
  material.onBeforeCompile=shader=>{
    shader.uniforms.shardDark=dusk
    shader.vertexShader='varying float ridge;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      ridge=1.-abs(normal.y);`)
    shader.fragmentShader='uniform float shardDark;varying float ridge;\n'+shader.fragmentShader
      .replace('#include <lights_pars_begin>',lampSpread(24))
      .replace('#include <opaque_fragment>',`
        vec3 V=normalize(vViewPosition);
        vec3 R=inverseTransformDirection(reflect(-V,normal),viewMatrix);
        float grazing=pow(1.-clamp(dot(V,normal),0.,1.),3.);
        float bevel=smoothstep(.11,.92,ridge);
        float sky=smoothstep(-.49,.74,R.y);
        float catchLight=pow(max(0.,dot(R,normalize(vec3(-.78,.71,-.42)))),14.);
        float reflection=clamp(.4+grazing*.53+bevel*.57,0.,1.);
        vec3 tint=mix(vec3(.212,.241,.269),vec3(.718,.896,1.146),sky);
        vec3 gleam=tint*reflection*.387+catchLight;
        outgoingLight=min(outgoingLight*(.457+.633*bevel)+gleam*(1.-.65*shardDark),vec3(1.82));
        diffuseColor.a=.193+.174*sky+.156*grazing+.346*bevel;
        #include <opaque_fragment>`)
  }
  const mesh=new T.InstancedMesh(shape,material,limit)
  mesh.name='Fragments'
  mesh.layers.enable(roomLayer)
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return mesh
}

// One bounded pool shared by all moving fragments. Shards bounce off the
// room or street surface and settle into the persistent static wreckage.
export class Fragments {
  private readonly solids=new T.InstancedMesh(
    new T.ConeGeometry(1,1,4),new T.MeshPhongMaterial({specular:0x393632,shininess:22}),limit)
  private readonly glass
  private readonly dust
  private readonly pos=new T.BufferAttribute(new Float32Array(dustLimit*3),3)
  private readonly mist=new T.BufferAttribute(new Float32Array(dustLimit*2),2)
  private chunks:Particle[]=[]
  private cloud:Particle[]=[]
  constructor(root:T.Group,dusk={value:0}){
    this.glass=slivers(dusk)
    const mesh=this.solids
    mesh.name='Broken fittings'
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',this.pos.setUsage(T.DynamicDrawUsage))
    geometry.setAttribute('fuzz',this.mist.setUsage(T.DynamicDrawUsage))
    const shader=new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      uniforms:{scale:{value:480},dark:dusk},
      vertexShader:`
        varying float density;
        attribute vec2 fuzz;
        uniform float scale;
        void main(){
          vec4 v=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*v;
          gl_PointSize=clamp(fuzz.x*scale/max(.08,-v.z),1.,196.);
          density=fuzz.y;
        }`,
      fragmentShader:`
        uniform float dark;
        varying float density;
        void main(){
          float r=length(gl_PointCoord-.5);
          float a=1.-smoothstep(.019,.497,r);
          gl_FragColor=vec4(vec3(.56,.448,.338)*(1.-.615*dark),density*a*a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
    const dust=this.dust=new T.Points(geometry,shader)
    dust.name='Plaster dust'
    dust.frustumCulled=false
    dust.onBeforeRender=(renderer,_scene,camera)=>{
      shader.uniforms.scale.value=.5*renderer.domElement.height*camera.projectionMatrix.elements[5]
    }
    mesh.layers.enable(roomLayer)
    dust.layers.enable(roomLayer)
    root.add(mesh,dust,this.glass)
    this.clear()
  }
  burst(hit:Spray){
    const {x,y,z,nx,nz,spread,force,substance,floor}=hit
    const glass=substance==='glass',brick=substance==='brick'
    const light=substance==='paper'||substance==='fabric'
    const drag=substance==='paper'?5.2:substance==='fabric'?2.9:0
    const rng=new Rng(hit.seed*13201+76123)
    const count=Math.floor((glass?79:light?24:42)*force)
    const edge=hit.bounds
    const left=Math.max(-spread*.5,edge?.left??-Infinity)
    const right=Math.min(spread*.5,edge?.right??Infinity)
    const bottom=Math.max(floor+.026,y-.29,edge?.low??-Infinity)
    const top=Math.min(y+.43,edge?.high??Infinity)
    const facing=Math.atan2(nx,nz)
    for(let k=0;k<count;k++){
      const u=rng.range(left,right)
      const out=rng.range(-1.9,2.64)*force,along=rng.range(-1.42,1.42)*force
      const radius=glass?.009+Math.pow(rng.next(),1.86)*.082:rng.range(.011,light?.088:.064)
      this.chunks.push({
        x:x+u*nz,y:rng.range(bottom,top),z:z-u*nx,
        vx:out*nx+(along+u*.786)*nz,vy:rng.range(-.65,1.95),vz:out*nz-(along+u*.786)*nx,
        spin:rng.range(-15,15),life:rng.range(.76,1.45),t:0,floor,drag,
        w:radius*rng.range(.47,1),h:glass||light?rng.range(.003,.007):radius,d:radius*rng.range(.58,1.64),
        glass,pitch:glass?Math.PI*.5:rng.range(-.61,.74),yaw:facing,roll:rng.range(-Math.PI,Math.PI),
        angle:0,tint:new T.Color(rng.pick(tint[substance]))
      })
    }
    if(this.chunks.length>limit)this.chunks.splice(0,this.chunks.length-limit)
    const haze=Math.floor((brick?28:glass||light?4:11)*force)
    for(let k=0;k<haze;k++){
      const u=rng.range(left,right)
      this.cloud.push({
        x:x+u*nz,y:rng.range(bottom,top),z:z-u*nx,
        vx:rng.range(-.486,.582)+nx*.71,vy:rng.range(-.48,.24),vz:rng.range(-.486,.582)+nz*.71,
        glass:false,pitch:0,yaw:0,roll:0,angle:0,spin:0,drag:0,life:rng.range(.64,1.54),t:0,floor,w:rng.range(.33,.83),h:0,d:brick?.183:.105,tint:new T.Color()
      })
    }
    if(this.cloud.length>dustLimit)this.cloud.splice(0,this.cloud.length-dustLimit)
    this.update(0)
  }
  update(dt:number){
    if(!this.chunks.length&&!this.cloud.length)return
    this.solids.count=this.glass.count=0
    let n=0
    for(const p of this.chunks){
      if((p.t+=dt)>=p.life)continue
      if(p.drag){
        const damping=Math.exp(-p.drag*dt)
        p.vx*=damping;p.vz*=damping;p.vy*=damping
      }
      p.x+=p.vx*dt;p.z+=p.vz*dt
      p.angle+=p.spin*dt
      p.y+=(p.vy-4.905*dt)*dt;p.vy-=9.81*dt
      if(p.y<=p.floor+p.h*.5){
        p.y=p.floor+p.h*.5
        p.vy=-.25*p.vy;p.vx*=.66;p.vz*=.66;p.spin*=.53
      }
      const tilt=1.-smooth(0,.09,p.t)*(1.-smooth(p.floor,p.floor+.116,p.y))
      const turn=p.angle
      const k=smooth(p.life,p.life-.183,p.t)
      compose.position.set(p.x,p.y,p.z)
      compose.rotation.set((p.pitch+turn)*tilt,p.yaw+turn*.792,turn*.53*tilt,'YXZ')
      compose.rotateY(p.roll)
      compose.scale.set(k*p.w,k*p.h,k*p.d)
      compose.updateMatrix()
      const mesh=p.glass?this.glass:this.solids
      mesh.setMatrixAt(mesh.count,compose.matrix)
      mesh.setColorAt(mesh.count++,p.tint)
      this.chunks[n++]=p
    }
    this.chunks.length=n
    for(const mesh of [this.solids,this.glass]){
      mesh.visible=mesh.count>0
      if(mesh.visible)mesh.instanceMatrix.needsUpdate=mesh.instanceColor!.needsUpdate=true
    }
    let j=0
    for(const p of this.cloud){
      if((p.t+=dt)>=p.life)continue
      p.x+=p.vx*dt;p.z+=p.vz*dt;p.y=Math.max(p.floor,p.y+p.vy*dt)
      const phase=clamp(p.t/p.life,0,1)
      this.pos.setXYZ(j,p.x,p.y,p.z)
      this.mist.setXY(j,p.w*(.91+phase*2.61),p.d*(1-phase)**1.22)
      this.cloud[j++]=p
    }
    this.cloud.length=j
    this.dust.visible=j>0
    this.dust.geometry.setDrawRange(0,j)
    this.pos.needsUpdate=this.mist.needsUpdate=true
  }
  clear(){
    this.chunks.length=this.cloud.length=this.solids.count=this.glass.count=0
    this.solids.visible=this.glass.visible=this.dust.visible=false
  }
  dispose(){
    this.solids.dispose()
    this.glass.dispose()
    for(const mesh of [this.solids,this.glass,this.dust]){
      mesh.removeFromParent()
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
}
