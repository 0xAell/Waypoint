import * as T from 'three'
import {Rng} from '../core/math'
import {elevation} from '../manhattan/line'
import type {Site} from './site'
import {pin,scatter,type Pin} from './props'
import {blocks} from './surface'

/** A strip bends with the wind, always presenting its cross-section
 * to the viewer. Three advected octaves vary opacity within the plume. */
function plume(site:Site,kind:'steam'|'dust'|'gust'|'funnel'){
  const mat=new T.ShaderMaterial({
    uniforms:site.u,
    transparent:true,depthWrite:false,side:T.DoubleSide,
    defines:{[kind.toUpperCase()]:1},
    vertexShader:/*glsl*/`
      uniform float seconds,dark,storm,fogRate;
      uniform vec3 solar,skyline,fogTone;
      varying vec2 path;
      varying vec3 scattering;
      varying float intensity;
      varying float seed;
      void main(){
        vec3 p=instanceMatrix[3].xyz;
        float w=instanceMatrix[0].x;
        float h=instanceMatrix[1].y;
        #ifdef FUNNEL
          vec3 heading=instanceMatrix[2].xyz;
          p=(instanceMatrix*vec4(0.,7.01,-1.575,1.)).xyz;
          w=4.27;
          h=9.04;
        #endif
        vec3 look=p-cameraPosition;
        vec3 axis=normalize(vec3(look.z,.001,-look.x));
        seed=fract(.0573*p.z-.018*p.x);
        #ifdef FUNNEL
          seed=.836;
          axis=normalize(cross(look,vec3(4.,h,.87)-25.*heading)+.0001);
        #endif
        float t=seed*47.+seconds*.51;
        float y=uv.y;
        float x=uv.x*2.-1.;
        float phase=t-4.77*y;
        float amount=.39;
        vec3 tint=vec3(.84,.81,.76);
        #if defined(STEAM) || defined(FUNNEL)
          #ifdef FUNNEL
            p-=25.*y*heading;
            p.y+=y*w*.31*cos(1.7*phase);
          #endif
          p.x+=y*y*h*.46+y*w*.33*sin(phase);
          p.z+=y*y*h*.21;
          w*=.12+y*1.2;
          amount=.56;
          tint=mix(vec3(.91,.88,.81),skyline,.27);
        #elif defined(DUST)
          p.x+=sin(.39*t)*9.7+y*y*h*.24+w*(.21*sin(phase)+.069*cos(phase*2.62));
          p.z+=4.1*cos(.15*t)+1.09*y*sin(phase);
          w*=.19+1.13*pow(y,1.8)+.39*exp(-20.*y);
          amount=(.73+storm*.2)*(.73+.27*sin(.68*t));
          tint=vec3(.69,.243,.092)*(.76+.24*x);
        #else
          p.x+=sin(.24*t)*18.9;
          p.z+=cos(.19*t)*9.6;
          w*=1.-.37*y;
          amount=(.24+storm*.27)*(.69+.31*sin(.78*t));
          tint=vec3(.86,.42,.21);
        #endif
        p+=axis*x*w;
        p.y+=y*h;
        float distanceToCamera=length(look);
        float optical=fogRate*distanceToCamera;
        float clear=exp(-optical*optical);
        path=vec2(x,y);
        float fade=smoothstep(4.,18.,distanceToCamera);
        #ifdef STEAM
          // Small vents above a street cart are only metres from the cab.
          if(h<2.55)fade=smoothstep(.82,3.84,distanceToCamera);
        #endif
        intensity=amount*clear*fade;
        float cosA=max(0.,dot(normalize(look),solar));
        scattering=mix(fogTone,tint*(.84+.91*pow(cosA,6.))*(1.-.88*dark),clear);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:/*glsl*/`
      uniform sampler2D field;
      uniform float seconds;
      varying vec2 path;
      varying vec3 scattering;
      varying float intensity;
      varying float seed;
      void main(){
        float x=path.x;
        float y=path.y;
        float t=seconds*.076+seed;
        vec2 wind=vec2(t*.13,-t);
        vec2 p=path*vec2(.127,.71);
        float turn=0.;
        #if defined(DUST)
          turn=y*17.-t*8.;
          p.x+=.064*sin(turn);
        #elif defined(GUST)
          wind=vec2(-t*.71,-t*.052);
          p=path*vec2(.64,.16);
        #endif
        vec4 coarse=texture2D(field,p+wind);
        vec4 f=texture2D(field,p*.37-wind*.21+coarse.rg*.14);
        float cover=dot(f,vec4(.37,.22,.17,.04))+dot(coarse.xy,vec2(.12,.08));
        float rim=clamp(1.-abs(x)+.28*(coarse.g-.5),0.,1.);
        float wisps=smoothstep(.24,.69,cover)*smoothstep(.0,.93,rim);
        float soft=(1.-smoothstep(.37,1.,y));
        #ifdef FUNNEL
          soft*=smoothstep(.0,.032,y);
        #elif defined(STEAM)
          soft*=smoothstep(.0,.14,y);
        #endif
        gl_FragColor=vec4(scattering*(.83+.33*coarse.r),wisps*soft*intensity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  mat.forceSinglePass=true
  return mat
}

export function funnel(site:Site,boats:T.InstancedMesh){
  const air=new T.InstancedMesh(new T.PlaneGeometry(1,1,1,22),plume(site,'funnel'),boats.instanceMatrix.count)
  air.instanceMatrix=boats.instanceMatrix
  air.name='Funnel steam'
  air.frustumCulled=false
  site.root.add(air)
  site.move.push(()=>{
    air.count=boats.count
    air.visible=!site.small&&boats.visible
  })
}

export function vapour(site:Site,name:string,pins:Pin[],kind:'steam'|'dust'|'gust'){
  const dust=kind==='dust',drift=kind==='gust'
  const mat=plume(site,kind)
  const g=new T.PlaneGeometry(1,1,1,dust?34:drift?5:11)
  const air=scatter(site,name,g,mat,pins,{far:dust?576:drift?244:171,receive:false})
  site.move.push(()=>{air.visible=(!site.small||dust)&&air.count>0})
}

export function sirocco(site:Site){
  const rng=new Rng(246813)
  const spouts:Pin[]=[],wind:Pin[]=[]
  for(const {z,i} of blocks()){
    if(i%3===2){
      const x=i%2?-84:233
      spouts.push(pin(x,elevation(z)-2,z,0,[rng.range(5.6,13.7),rng.range(22,58),1]))
    }
    for(const x of [-34,31,123,197]){
      if(rng.chance(.38))continue
      const at=z+rng.range(-27,27)
      wind.push(pin(x,elevation(at)-.8,at,0,[rng.range(20,42),rng.range(3.5,9),1]))
    }
  }
  vapour(site,'Dust columns',spouts,'dust')
  vapour(site,'Windblown grit',wind,'gust')
}
