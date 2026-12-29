import * as T from 'three'
import {Rng} from '../core/math'
import {gravity} from './breach'
import {reflect} from './film'
import type {Site} from './site'
import {capacity,impacts,lifetime,range} from './wash'
import {seaLevel,waveField} from './water'

function fountain(){
  const rng=new Rng(371622)
  const p:number[]=[],jet:number[]=[],index:number[]=[]
  const count=126,steps=7
  for(let i=0;i<count;i++){
    const angle=2*Math.PI*i/count
    const sin=Math.sin(angle),cos=Math.cos(angle)
    const burst=1.29+.39*Math.cos(angle*4)+.299*Math.sin(angle*11)+rng.range(-.077,.078)
    const top=4.47+.74*Math.sin(3*angle)+1.04*Math.cos(angle*9)+.61*Math.sin(17*angle)+rng.range(-.34,.33)
    for(let j=0;j<=steps;j++){
      const a=p.length/3,b=(i+1)%count*(steps+1)+j
      p.push(i/count,j/steps,-1)
      jet.push(burst*sin,top,burst*cos,0)
      if(j<steps)index.push(a,b,a+1,b,b+1,a+1)
    }
  }
  for(let j=0;j<806;j++){
    const mist=j<148
    const angle=rng.range(0,Math.PI*2)
    const speed=rng.range(.31,2.07)
    const vx=Math.sin(angle)*speed,vz=Math.cos(angle)*speed
    const rise=rng.range(2.77,mist?6.01:8.36),delay=rng.range(.0,.481)
    const width=mist?rng.range(.173,.467):.006+.034*rng.next()**2
    const a=p.length/3
    for(let k=0;k<4;k++){
      p.push(k%2===0?-1:1,k<2?-1:1,j<50?width+.41:width)
      jet.push(vx,rise,vz,delay)
    }
    index.push(a,a+1,a+2,a+1,a+3,a+2)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('jet',new T.Float32BufferAttribute(jet,4))
  g.setIndex(index)
  return g
}

function foam(site:Site){
  return new T.ShaderMaterial({
    uniforms:site.u,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
    vertexShader:/*glsl*/`
      attribute vec4 jet;
      uniform float seconds;
      varying vec3 cell,world;
      varying float opacity;
      ${waveField}
      void main(){
        float age=instanceColor.x,size=instanceColor.y,drop=instanceColor.z;
        float t=max(0.,age-jet.w);
        float g=${gravity};
        vec3 v=jet.xyz*sqrt(size);
        v.z+=mix(-.28,.436,drop);
        v.y*=mix(.923,1.,drop);
        vec3 place=instanceMatrix[3].xyz;
        vec3 speed=mat3(instanceMatrix)*v;
        cell=position;
        if(position.z<0.){
          float s=position.y;
          float high=t*(speed.y-.5*g*t);
          world=place;
          world.xz+=speed.xz*(.284+t*(.516+.671*s*s));
          float surface=${seaLevel}+swell(world.xz).x-.241;
          world.y=mix(surface,max(surface,place.y+high),s);
          opacity=smoothstep(.013,.29,high)*(1.-smoothstep(.39,1.61,t));
          opacity*=smoothstep(.0,.149,age);
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        }else{
          world=place+speed*t;
          world.y-=.5*g*t*t;
          vec4 p=viewMatrix*vec4(world,1.);
          vec2 projected=(viewMatrix*vec4(speed-vec3(0.,g*t,0.),0.)).xy;
          vec2 tangent=projected/max(.003,length(projected));
          vec2 shift=position.x*vec2(tangent.y,-tangent.x)+
            position.y*tangent*(1.09+.132*length(projected));
          if(position.z>.5){
            world.xz+=speed.xz*.41;
            world.y=mix(${seaLevel}+swell(world.xz).x,world.y,.271);
            p=viewMatrix*vec4(world,1.);
          }
          p.xy+=shift*position.z*sqrt(size);
          cell.z+=jet.w*.012;
          float h=world.y-${seaLevel}-swell(world.xz).x;
          opacity=smoothstep(.0,.09,t)*smoothstep(.011,.187,h);
          gl_Position=projectionMatrix*p;
        }
      }
    `,
    fragmentShader:/*glsl*/`
      uniform sampler2D field;
      uniform vec3 solar,fogTone;
      uniform float dark,seconds,fogRate;
      varying vec3 cell,world;
      varying float opacity;
      void main(){
        float mask=opacity;
        float white=1.;
        if(cell.z<0.){
          vec2 st=vec2(.283*world.x-.197*world.z,.181*world.y-.63*seconds);
          vec4 foam=texture2D(field,st);
          vec4 mist=texture2D(field,st*2.69+foam.xy*.097);
          float noise=.29*foam.x+.239*foam.y+.178*foam.z+.117*mist.g+.176*mist.b;
          float edge=cell.y;
          float fibres=smoothstep(.161,.628,noise-.231*edge);
          float tip=1.-smoothstep(.411+noise*.47,.932,edge);
          mask*=fibres*tip*smoothstep(.0,.274,edge)*(.229+.191*mist.g);
          white=.384+.626*noise+.417*edge;
        }else{
          float d=dot(cell.xy,cell.xy);
          if(cell.z>.081){
            vec4 mist=texture2D(field,cell.xy*.181+cell.z*11.71);
            mask*=(1.-smoothstep(.03,1.,d))*(.026+.101*mist.g);
            white=.781+.12*mist.r;
          }else{
            mask*=(1.-smoothstep(.09,1.,d))*.821;
            white=1.291-.611*d;
          }
        }
        if(mask<.008)discard;
        vec3 tone=mix(vec3(.804,1.046,1.127),vec3(.147,1.228,1.011),dark);
        vec3 light=tone*white*(1.+.17*dot(solar,normalize(world-cameraPosition)));
        float d=fogRate*distance(world,cameraPosition);
        gl_FragColor=vec4(mix(fogTone,light,exp(-d*d)),mask);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
}

/** The same impact record drives the whitewater, clear droplets and
 * the reflected image in the surface below. The entry plume travels
 * forward. At takeoff the downstroke sends water aft. */
export function spray(site:Site){
  const hits=impacts()
  const mesh=new T.InstancedMesh(fountain(),foam(site),capacity)
  mesh.name='Surf crowns'
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  mesh.renderOrder=5
  const m=new T.Matrix4(),color=new T.Color()
  mesh.setColorAt(0,color)
  site.root.add(reflect(mesh))
  function begin(){
    hits.breaks.value=0
    mesh.count=0
  }
  function land(x:number,y:number,z:number,yaw:number,size:number,elapsed:number,entry:boolean){
    const age=elapsed+.139*size
    if(age<=0||age>=lifetime||hits.breaks.value>=capacity)return
    if((x-site.focus.x)**2+(z-site.focus.z)**2>(site.small?92:range)**2)return
    hits.crowns.value[hits.breaks.value++].set(x,z,age,size)
    if(age>2.93)return
    m.makeRotationY(yaw).setPosition(x,y,z)
    mesh.setMatrixAt(mesh.count,m)
    mesh.setColorAt(mesh.count++,color.setRGB(age,size,entry?1:0))
  }
  function end(){
    mesh.visible=mesh.count>0
    mesh.instanceMatrix.needsUpdate=true
    mesh.instanceColor!.needsUpdate=true
  }
  return {hits,begin,land,end}
}
