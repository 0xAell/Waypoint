import * as T from 'three'
import {latitude} from '../manhattan/line'
import {film,silver} from './film'
import {littoral} from './littoral'
import {impacts,washes} from './wash'
import {lakeWake} from './ferry'
import {launches} from './launch'
import {lakeLevel,skerries} from './skerries'
import {atmosphere} from './horizon'
import type {Site} from './site'
import {blocks,channels,shore,slip} from './surface'

export const seaLevel=13.24
/** Horizontal direction, wave number, angular speed, amplitude in metres. */
export const waveTrains=[
  [.71,.70,.41,1.26,.259],
  [-.56,.83,.81,.89,.151],
  [.92,.32,1.27,2.43,.069],
] as const
/** Surface and derivatives at a fixed point on Pelagos, in world metres.
 * If the point moves at (u,v), its rise is rise + dx*u + dz*v. */
export function seaState(x:number,z:number,time:number){
  let height=seaLevel,dx=0,dz=0,rise=0
  for(const [u,v,k,f,h] of waveTrains){
    const t=k*(u*x+v*z)+f*time
    const a=h*Math.cos(t)
    height+=h*Math.sin(t)
    dx+=k*u*a
    dz+=k*v*a
    rise+=f*a
  }
  return {height,dx,dz,rise}
}

export const waveField=/*glsl*/`
  // Height in x, d/dx and d/dz in yz. The normal field and the actual
  // displacements stay in phase even as the sample grid moves with us.
  vec3 wave(vec2 p,vec2 dir,float k,float f,float h){
    float t=k*dot(p,dir)+seconds*f;
    return vec3(h*sin(t),dir*h*k*cos(t));
  }
  vec3 swell(vec2 p){
    return ${waveTrains.map(([x,z,k,f,h])=>`wave(p,vec2(${x},${z}),${k},${f},${h})`).join('+')};
  }
`

// Tightly spaced inside the harbour, coarsening towards the horizon.
// The geometry follows the driver. All phase and texture coordinates
// stay in fixed geographical space to avoid a travelling wake.
function seaGrid(){
  const n=174
  const g=new T.PlaneGeometry(2,2,n,n).rotateX(-Math.PI*.5)
  const p=g.attributes.position
  const gap=(k:number)=>k*(114+156*k**4+1974*k**16)
  for(let i=0;i<p.count;i++)p.setXYZ(i,gap(p.getX(i)),0,gap(p.getZ(i)))
  return g
}

/** Distance to the nearest end of an inlet. Shore foam can then use the
 * same measured cross streets as the tyre contact without a per-pixel loop. */
function breakers(){
  const n=4096,data=new Uint8Array(n)
  for(const {a,b} of blocks()){
    const lo=a+slip,hi=b-slip
    for(let j=Math.ceil(lo);j<hi;j++)data[j+3584]=Math.max(0,Math.min(255,Math.round(Math.min(j-lo,hi-j)*8)))
  }
  const map=new T.DataTexture(data,n,1,T.RedFormat)
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

/** The glacial lake and the open sea have different wave spectra. The
 * shore stays fixed to the retaining wall at the edge of the causeway. */
export function water(site:Site,shelf?:T.DataTexture,hits?:ReturnType<typeof impacts>){
  const sea=site.place==='tide'
  const level=sea?seaLevel:lakeLevel
  const {left,right}=shore(site.place)
  const glass=film(site,(n,c)=>{
    n.set(0,1,0)
    c.set(0,level,0)
    return true
  })
  const mat=new T.ShaderMaterial({
    defines:sea?{PELAGOS:1}:{VESPER:1},
    uniforms:{
      ...site.u,...glass,...(sea?hits??impacts():{}),
      shore:{value:new T.Vector4(left,right,latitude(57),latitude(97))},
      inlets:{value:new T.Vector4(...channels[0],...channels[1])},
      shelf:{value:shelf?site.texture(shelf):null},
      breaker:{value:sea?site.texture(breakers()):null},
      ocean:{value:sea?1:0},
      launches:{value:sea?null:launches(site,level,waveTrains)},
      islands:{value:sea?null:skerries.map(({x,z,rx,rz})=>new T.Vector4(x,z,rx,rz))},
    },
    vertexShader:/*glsl*/`
      varying vec3 world;
      uniform float seconds;
      uniform vec3 focus;
      ${waveField}
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        #ifdef PELAGOS
          world.xz+=focus.xz;
          float drag=1.-smoothstep(83.,251.,length(position.xz));
          world.y+=swell(world.xz).x*drag;
        #endif
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }
    `,
    fragmentShader:atmosphere+silver+waveField+lakeWake+littoral+washes+/*glsl*/`
      uniform float ocean;
      uniform vec4 shore,inlets;
      #ifdef VESPER
        uniform vec4 islands[3];
      #endif
      uniform sampler2D breaker;
      varying vec3 world;
      void main(){
        vec3 view=world-cameraPosition;
        float d=length(view);
        view/=max(.01,d);
        vec2 p=world.xz;
        vec3 wind=swell(p);
        vec2 a=p*vec2(.019,.031)+vec2(.011,-.007)*seconds;
        vec2 b=p.yx*vec2(.087,.084)+vec2(.013,.017)*seconds;
        vec4 surf=texture2D(field,a+wind.yz*.0085);
        vec4 wavelet=texture2D(field,b+(surf.yx-.5)*.006);
        vec2 ripples=(surf.xy-.5)*1.4+(wavelet.xy-.5)*.65+(wavelet.zw-.5)*.15;
        vec2 slope=-wind.yz*mix(.22,.87,ocean)+ripples*mix(.087,.219,ocean);
        #ifdef VESPER
          float wake=crossing(p,surf,wavelet,slope);
        #else
          float froth=turbulence(p,wavelet,slope);
        #endif
        vec3 n=normalize(vec3(slope.x,1.,slope.y));
        vec3 r=reflect(view,n);
        float sun=max(0.,dot(r,solar));
        vec3 fallback=mix(fogTone,gradient(r),.48);
        vec2 uv=slope*vec2(.177,.29)*(1.-smoothstep(50.,267.,d));
        float fresnel=pow(clamp(1.+view.y,0.,1.),3.);
        float offshore=max(max(shore.x-p.x,p.x-shore.y),max(p.y-shore.z,shore.w-p.y));
        #ifdef PELAGOS
          float channel=max(min(p.x-inlets.x,inlets.y-p.x),min(p.x-inlets.z,inlets.w-p.x));
          float inlet=texture2D(breaker,vec2((p.y+3584.5)/4096.,.5)).r*31.875;
          offshore=max(offshore,min(channel,inlet));
          vec2 chart=chartAt(p);
          offshore=min(offshore,chart.x);
          vec3 mirror=roughMirror(world,.761*uv,fallback);
          vec3 col=strait(p,view,n,mirror,fresnel,offshore,chart.y,wind,surf,wavelet,sun,d);
          vec3 suds=mix(vec3(.817,1.197,1.113),vec3(.081,.969,.901),dark);
          col+=suds*froth*(.617+.383*chart.y);
        #else
          vec3 mirror=reflection(world,uv,fallback);
          float power=1.-dark*.91-storm*.24;
          float bank=11.4+3.*sin(p.y*.0365)+1.14*cos(p.y*.175);
          offshore=max(max(shore.x-p.x-bank*.76,p.x-shore.y),max(p.y-shore.z,shore.w-p.y));
          for(int i=0;i<3;i++){
            vec2 q=(p-islands[i].xy)/islands[i].zw;
            offshore=min(offshore,(length(q)-.83)*islands[i].z);
          }
          float shallows=1.-smoothstep(.0,31.,offshore+6.*(surf.x+wavelet.y-1.));
          vec3 base=mix(vec3(.013,.127,.139),vec3(.064,.286,.268),shallows)*power*(.68+.44*surf.r);
          vec3 col=mix(base,mirror,.19+.62*fresnel);
          float wash=smoothstep(.61,.9,surf.x*.42+wavelet.y*.33+wavelet.x*.25);
          float foam=(1.-smoothstep(.0,8.,offshore))*wash+wake;
          col+=foam*vec3(.52,.68,.75)*power;
          col+=glowTint*(.19*pow(sun,166.)+4.38*pow(sun,2807.));
        #endif
        float mist=1.-exp(-.0000014*d*d);
        col=mix(col,fogTone,max(cloud,mist*.67));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const g=sea?seaGrid():new T.PlaneGeometry(4920,7440).rotateX(-Math.PI*.5)
  const water=new T.Mesh(g,mat)
  water.frustumCulled=false
  water.position.set(sea?0:70,level,sea?0:-1450)
  water.name=sea?'Sea of Pelagos':'Lake Vesper'
  water.renderOrder=4
  site.root.add(water)
}
