import * as T from 'three'
import {Builder} from '../core/builder'
import {smooth} from '../core/math'
import {FIFTH,MADISON} from '../manhattan/line'
import {reflect} from './film'
import type {Site} from './site'

/** Each pod has a long downwind glide along one of the causeways.
 * The return arc stays high above the offshore rocks. */
export const school=Array.from({length:42},(_,i)=>i)
function position(i:number,t:number){
  const side=i%2===0?-1:1
  const a=t*.0071+Math.PI*2*Math.floor(i*.5)/21+side*.11
  const outer=smooth(.54,-.54,Math.cos(a))
  const x=(side<0?FIFTH:MADISON)+side*outer*442+3.71*Math.cos(.057*t+i)
  const z=-1460+side*2270*Math.sin(a)
  const climb=smooth(1510,1732,Math.abs(z+1460))
  const y=56+outer*183+(1-outer)*145*climb+4.46*Math.sin(.046*t+i)+.62*Math.cos(t*1.43+i)
  return {x,y,z}
}

export function migration(i:number,time:number){
  const pose=position(i,time)
  const {x,y,z}=position(i,time+.21)
  const yaw=Math.atan2(x-pose.x,z-pose.z)
  const pitch=-Math.atan2(y-pose.y,Math.hypot(x-pose.x,z-pose.z))
  const bank=.069*Math.cos(.061*time+i)+.087*Math.sin(.153*time+i*.36)
  return {...pose,yaw,pitch,bank}
}

/** A single closed cross-section from the left wing through the
 * thorax to the opposite tip. Its keel runs into a pair of filaments. */
function glider(){
  const g=new T.BufferGeometry()
  const points:number[]=[],index:number[]=[]
  const width=44,ring=20
  for(let j=0;j<=width;j++){
    const r=2*j/width-1
    const u=Math.abs(r)
    const h=.031+.42*(1-u)+1.18*Math.exp(-31*u*u)
    const chord=.08+Math.pow(1-u,.83)*(4.31+1.8*Math.exp(-21*u*u))
    const z=.34-3.21*Math.pow(u,1.43)+.64*Math.sin(u*4.1)
    for(let k=0;k<ring;k++){
      const p=2*Math.PI*k/ring
      const camber=.1+.27*u*Math.cos(p)
      points.push(14.1*r,h*Math.sin(p)+camber,z+chord*Math.cos(p))
      if(j<width){
        const a=j*ring+k,b=j*ring+(k+1)%ring
        index.push(a,a+ring,b,b,a+ring,b+ring)
      }
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setIndex(index)
  g.computeVertexNormals()
  const b=new Builder('indexed')
  b.add(g,0xffffff)
  for(const sign of [-1,1]){
    const horn=new T.CatmullRomCurve3([
      new T.Vector3(1.29*sign,.31,4.44),
      new T.Vector3(1.9*sign,.27,5.96),
      new T.Vector3(2.24*sign,.11,6.93),
      new T.Vector3(2.17*sign,-.21,7.54),
    ])
    b.add(new T.TubeGeometry(horn,9,.325,6),0x759bb8)
    b.ball(.35,0x2fceab,[2.17*sign,-.21,7.54],[1,1.03,1.15],9)
    b.ball(.329,0x170c23,[1.66*sign,.47,4.97],[.98,.96,1.21],10)
    b.ball(.151,0x67fff9,[1.89*sign,.59,5.09],1,8)
    b.box(.022,.058,.13,0xa7edef,[2*sign,.653,5.16])
    const tail=new T.CatmullRomCurve3([
      new T.Vector3(.31*sign,.31,-4.31),
      new T.Vector3(.29*sign,.03,-6.91),
      new T.Vector3(.62*sign,.14,-10.62),
      new T.Vector3(.46*sign,.69,-14.33),
    ])
    b.add(new T.TubeGeometry(tail,15,.086,5),0x69ffed)
    b.ball(.139,0x1be8d6,[.46*sign,.69,-14.33],[1,.94,2.93],7)
  }
  b.ball(.42,0x777ad2,[0,.16,-5.33],[1,.76,4.67],8)
  return b.geometry()
}

function skin(site:Site){
  return new T.ShaderMaterial({
    uniforms:site.u,vertexColors:true,
    vertexShader:/*glsl*/`
      uniform float seconds;
      varying vec3 world,local,orientation,ink;
      varying float shade;
      void main(){
        local=position;
        ink=color;
        vec3 p=position;
        vec3 n=normal;
        float side=sign(p.x);
        float t=seconds*1.43+instanceColor.b*48.;
        float reach=max(0.,abs(p.x)-1.91);
        // Successive muscle groups flex with a short delay. The trailing
        // edge lags the leading edge. Each ray retains its own length.
        vec2 span=vec2(0.);
        float roll=0.;
        for(int j=0;j<5;j++){
          float k=float(j);
          float arm=clamp(reach-2.5*k,0.,2.5);
          float a=(.17+k*.155)*sin(t-k*.39+.119*p.z)+.018*k;
          roll=mix(roll,a,smoothstep(.0,1.62,arm));
          span+=arm*vec2(cos(a),sin(a));
        }
        p.x+=side*(span.x-reach);
        p.y+=span.y;
        n.xy=mat2(cos(roll),side*sin(roll),-side*sin(roll),cos(roll))*n.xy;
        float tail=max(0.,-p.z-4.59);
        p.x+=.145*tail*cos(t+.35*p.z);
        p.y+=.139*tail*sin(t+.54*p.z);
        world=(instanceMatrix*vec4(p,1.)).xyz;
        orientation=normalize(mat3(instanceMatrix)*n);
        shade=instanceColor.r;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }
    `,
    fragmentShader:/*glsl*/`
      uniform sampler2D field;
      uniform vec3 fogTone,solar;
      uniform float fogRate,seconds,dark;
      varying vec3 world,local,orientation,ink;
      varying float shade;
      void main(){
        vec3 n=normalize(orientation);
        vec3 view=normalize(cameraPosition-world);
        float belly=smoothstep(-.03,.49,-n.y);
        float rim=pow(clamp(1.-abs(dot(n,view)),0.,1.),1.72);
        float light=.47+.63*max(0.,dot(n,solar));
        vec2 p=vec2(abs(local.x),local.z);
        vec4 cells=texture2D(field,p*.044);
        vec3 back=mix(vec3(.017,.026,.124),vec3(.079,.19,.39),cells.r);
        vec3 underside=mix(vec3(.21,.223,.46),vec3(.63,.41,.56),shade);
        float vein=sin(p.x*2.27+p.y*.71+cells.r*1.84);
        vec3 base=mix(back,underside,belly)*(.74+.18*cells.g+.21*cells.z+.081*vein);
        float fan=1.-smoothstep(.07,.22,abs(vein+.58));
        float streak=smoothstep(.37,.78,cells.g*.52+cells.r*.48);
        float pearl=smoothstep(.67,.79,cells.g*.49+cells.z*.29+cells.r*.22);
        float gill=step(.14,p.x)*(1.-smoothstep(1.12,2.59,p.x))*step(.11,p.y)*step(p.y,3.38);
        float bar=smoothstep(.43,.87,cos(10.*p.y-1.14*p.x));
        base*=1.-.74*belly*gill*bar;
        vec3 pigment=mix(vec3(.048,.93,1.),vec3(1.05,.183,.48),shade);
        float pulse=.88+.12*sin(.71*p.x-seconds*1.57);
        float glow=(rim*.67+fan*.51*streak+pearl*.64)*pulse;
        vec3 tone=base*light*(1.-.63*dark)+glow*pigment;
        if(ink.r<.61)tone=ink*(.49+1.29*step(.54,ink.g));
        float optical=fogRate*distance(world,cameraPosition);
        gl_FragColor=vec4(mix(fogTone,tone,exp(-optical*optical)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
}

export function rays(site:Site){
  const mesh=new T.InstancedMesh(glider(),skin(site),school.length*3)
  mesh.name='Sail rays'
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  site.root.add(reflect(mesh))
  const color=new T.Color(),matrix=new T.Matrix4(),rotation=new T.Euler()
  const scale=new T.Vector3()
  site.move.push(()=>{
    mesh.count=0
    const distance=site.small?398:662
    for(const i of school){
      const {x,y,z,yaw,pitch,bank}=migration(i,site.time)
      if(Math.hypot(site.focus.x-x,site.focus.z-z)>distance)continue
      const group=i%4===1||i%5===0
      const k=.74+.29*(.5+.5*Math.cos(i*8.42))
      for(let j=0;j<(group?3:1);j++){
        const young=j>0
        const dim=k*(young?.44+.05*j:1)
        const s=j===1?-1:1
        rotation.set(pitch,yaw,bank+.041*j,'YXZ')
        matrix.makeRotationFromEuler(rotation)
        matrix.scale(scale.setScalar(dim))
        const dz=young?22*j:0
        matrix.setPosition(x+(young?s*5.19:0),y+(young?7.5:0),z-dz*Math.cos(yaw))
        color.setRGB(.5+.5*Math.cos(i),1,((i*11+j*7)%48)/48)
        mesh.setMatrixAt(mesh.count,matrix)
        mesh.setColorAt(mesh.count++,color)
      }
    }
    mesh.visible=mesh.count>0
    mesh.instanceMatrix.needsUpdate=true
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  })
}
