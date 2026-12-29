import * as T from 'three'
import {Rng} from '../core/math'
import type {Bay} from './airlock'
import {atmosphere} from './horizon'
import {orbit} from './orbit'
import {pin,scatter,type Pin} from './props'
import type {Site} from './site'

const view=/*glsl*/`
  varying vec3 outward,eye;
  varying vec2 pane;
  varying vec3 finish;
`

/** Read the same planet, ring shadows and sun as the sky. The distant
 * horizon is an angular estimate of eroded spires, with a dark forecourt. */
const image=/*glsl*/`
  vec3 reflection(vec3 d){
    vec3 sky=giant(gradient(d),d);
    float sun=1.-smoothstep(.009,.041,length(solar-d));
    sky+=glowTint*sun*13.;
    vec4 rock=texture2D(field,d.xz*.397);
    float top=.04+.126*rock.r+.19*smoothstep(.48,.68,rock.g)+.036*rock.b;
    float horizon=smoothstep(top-.021,top+.014,d.y);
    vec3 ground=fogTone*(.196+.318*rock.b);
    ground=mix(ground,ground*.311,1.-smoothstep(-.16,-.068,d.y));
    return mix(ground,sky,horizon);
  }
`

const rooms=/*glsl*/`
  float worker(vec2 p){
    float body=1.-smoothstep(.16,.212,length(p*vec2(1.,.44)));
    float head=1.-smoothstep(.094,.126,length(p-vec2(-.012,.397)));
    return max(body,head);
  }
  vec3 laboratory(vec3 n,vec3 sight,float ndv){
    vec2 box=vec2(1.053,.519);
    vec2 at=box*(2.*pane-1.);
    vec2 slope=-vec2(dot(vec3(n.z,0.,-n.x),sight),sight.y)/max(.084,ndv);
    vec2 hit=(box-at*sign(slope))/max(vec2(.0001),abs(slope));
    float back=min(.714,min(hit.x,hit.y));
    vec2 p=at+back*slope;
    float lining=1.-smoothstep(.679,.713,back);
    float scale=.273+.681*smoothstep(-.41,.227,p.y);
    scale*=1.-.491*lining;
    float seed=finish.b;
    vec3 lamp=mix(vec3(1.32,.766,.362),vec3(.439,.944,1.36),finish.g);
    vec3 inside=lamp*scale;
    float rack=step(.364,abs(p.x))*step(p.y,.073+.136*step(.66,fract(seed)));
    float uprights=step(.969,fract(p.x*1.694));
    float beam=step(.214,p.y)*smoothstep(.011,.031,abs(p.y-.352));
    inside*=1.-.38*uprights-.219*beam;
    vec2 tubes=vec2(p.x*10.,p.y*6.)+seed;
    float hasTray=step(.837,fract(tubes.y));
    float sampleId=fract(dot(floor(tubes),vec2(.431,.573))+.063*seed);
    vec2 edge=abs(fract(tubes)-.5);
    float bottle=step(edge.x,.236)*step(edge.y,.294)*step(.396,sampleId);
    inside*=1.-.876*rack*(.449+.551*hasTray);
    inside+=rack*bottle*mix(vec3(.103,.299,.326),vec3(.55,.208,.053),sampleId);
    float id=fract(seed*.611);
    float phase=seconds*(.437+.169*id)+seed;
    vec2 q=at+.365*slope;
    float x=.94*sin(phase)+.41*cos(phase*1.414);
    float y=-.279+.036*sin(phase*11.);
    float work=worker(q-vec2(x,y))*step(.246,id)*smoothstep(.329,.366,back);
    inside*=1.-.94*work;
    inside*=.27+.73*smoothstep(-.311,-.29,at.y);
    float blue=1.-smoothstep(.124,.145,max(abs(q.x-.189),abs(q.y+.231)*1.294));
    inside=mix(inside,vec3(.164,.473,.749),blue*.611);
    inside+=vec3(.64,.911,1.)*smoothstep(.342,.387,p.y)*(1.-smoothstep(.411,.44,p.y));
    inside+=lamp*.131*smoothstep(.209,.411,p.y);
    return inside*finish.x*(.421+.606*dark);
  }
`

export function glazing(site:Site,kind:'visor'|'window'|'cells'){
  return new T.ShaderMaterial({
    uniforms:site.u,
    defines:{ORISON:1,[kind.toUpperCase()]:1},
    vertexShader:view+/*glsl*/`
      void main(){
        mat4 unit=modelMatrix*instanceMatrix;
        vec4 world=unit*vec4(position,1.);
        outward=normalize(mat3(unit)*normal);
        eye=cameraPosition-world.xyz;
        pane=uv;
        #ifdef USE_INSTANCING_COLOR
          finish=instanceColor;
        #else
          finish=vec3(1.);
        #endif
        gl_Position=projectionMatrix*viewMatrix*world;
      }
    `,
    fragmentShader:view+atmosphere+orbit+image+rooms+/*glsl*/`
      void main(){
        vec3 sight=normalize(eye);
        vec3 n=normalize(outward);
        float face=max(0.,dot(n,sight));
        vec3 ray=reflect(-sight,n);
        vec3 outside=reflection(ray);
        float f=pow(max(0.,1.-face),4.);
        #ifdef VISOR
          vec3 film=vec3(.217,.496,.719);
          vec3 color=vec3(.011,.026,.039)+outside*mix(film,vec3(.921),f);
          color+=vec3(.093,.311,.357)*f;
        #elif defined(CELLS)
          vec2 p=pane*vec2(12.,5.);
          vec2 edge=abs(fract(p)-.5);
          float pixel=clamp(length(fwidth(p)),.001,.083);
          float rail=smoothstep(.459-pixel,.482+pixel,max(edge.x,edge.y));
          float cut=smoothstep(.833-pixel,.857+pixel,edge.x+edge.y);
          float tab=1.-smoothstep(.009,.014+pixel,abs(edge.x-.219));
          float trace=step(.831,fract(p.y*13.))*(1.-smoothstep(.017,.048,pixel));
          float batch=fract(dot(floor(p),vec2(.714,.413)));
          float shine=pow(max(0.,dot(ray,solar)),42.);
          float light=.12+.88*max(0.,dot(n,solar));
          vec3 cell=mix(vec3(.013,.019,.057),vec3(.033,.069,.164),batch);
          cell*=.74+.43*texture2D(field,p*.023).r;
          cell+=vec3(.089,.137,.182)*(trace*.27+tab*.71);
          cell=mix(cell,vec3(.251,.278,.291),max(rail,cut)*.79);
          vec3 color=cell*(.32+.81*light)*(1.-.89*dark);
          color+=outside*(.076+.617*f)+glowTint*.227*shine;
        #else
          vec3 color=laboratory(n,sight,face);
          color+=outside*(.094+.604*f);
          float gasket=min(min(pane.x,1.-pane.x),min(pane.y,1.-pane.y)*.51);
          color*=.211+.789*smoothstep(.009,.028,gasket);
        #endif
        float fog=length(eye)*fogRate;
        gl_FragColor=vec4(mix(fogTone,color,exp(-fog*fog)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
}

export function portholes(site:Site,bays:Bay[]){
  const items:Pin[]=[],rng=new Rng(731)
  for(const q of bays){
    for(let i=1;i<15;i++){
      const yaw=q.yaw+(i+.5)*Math.PI/8
      const r=6.284*q.size
      const tint=new T.Color().setRGB(rng.chance(.76)?rng.range(.74,1.036):.082,rng.chance(.606)?.061:.932,rng.next()*74)
      items.push(pin(q.x+r*Math.sin(yaw),q.y+2.94*q.size,q.z+r*Math.cos(yaw),yaw,
        [2.106*q.size,1.038*q.size,1],tint))
    }
  }
  scatter(site,'Habitat windows',new T.PlaneGeometry(1,1),glazing(site,'window'),items,{far:276})
}
