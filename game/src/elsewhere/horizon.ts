import * as T from 'three'
import {reflect} from './film'
import {orbit} from './orbit'
import {clouds} from './clouds'
import type {Site} from './site'

export const atmosphere=/*glsl*/`
  uniform vec3 highSky,skyline,solar,glowTint,fogTone;
  uniform float dark,storm,seconds,cloud,fogRate;
  uniform sampler2D field;
  uniform vec3 focus;

  vec3 gradient(vec3 d){
    float h=max(0.,d.y);
    float dust=exp(-h*4.8);
    vec3 sky=mix(highSky,skyline,dust);
    float sun=max(.0,dot(solar,d));
    return sky+glowTint*(.17*pow(sun,5.)+.58*pow(sun,31.)+1.63*pow(sun,345.));
  }

  float wind(vec2 p){
    vec4 a=texture2D(field,p);
    vec4 b=texture2D(field,p*2.1+a.r*.15);
    return dot(a,vec4(.31,.19,.06,.02))+dot(b,vec4(.35,.05,.02,.0));
  }
`

const sky=/*glsl*/`
  varying vec3 ray;
  float stars(vec3 d){
    vec3 a=d*169.,cell=floor(a);
    vec3 v=fract(cell*vec3(.1031,.1137,.1131));
    v+=dot(v,v.yzx+19.19);
    float sparkle=fract((v.x+v.y)*v.z);
    return smoothstep(.966,1.,sparkle)*(1.-smoothstep(.02,.23,length(fract(a)-.5)));
  }
  vec3 cirrus(vec3 d,vec3 col){
    float h=max(0.,d.y);
    float sun=max(0.,dot(solar,d));
    vec2 windDir=vec2(seconds*.00061,seconds*.00014);
    vec2 uv=(d.xz/(h+.037)+focus.xz/2300.)*vec2(.03,.06)+windDir;
    float v=wind(uv);
    float n=wind(uv*3.7+windDir*.29);
    float humid=.085*storm;
    float coverage=smoothstep(.39-humid,.72-humid,.86*v+.14*n)*smoothstep(.012,.11,h);
    vec3 under=mix(highSky,fogTone,.43);
    vec3 light=mix(under,skyline,.73)+glowTint*(.17+1.2*pow(sun,8.));
    float crest=wind(uv-.011*solar.xz);
    float lit=smoothstep(-.07,.19,v-crest+.22*(n-.48));
    vec3 tint=mix(under,light,lit)*mix(1.06,.68,storm);
    float gauze=smoothstep(.47,.70,wind(uv*vec2(.45,1.43)-windDir*1.47));
    col=mix(col,skyline,.21*gauze);
    return mix(col,tint,coverage*.81);
  }
  void main(){
    vec3 d=normalize(ray);
    vec3 col=gradient(d);
    #if defined(ORISON) || defined(PELAGOS)
      col=galaxy(col,d);
      col+=vec3(.88,.92,1.)*stars(d)*(.47+.53*dark);
      col=celestial(col,d);
    #else
      col+=vec3(.88,.92,1.)*stars(d)*dark;
    #endif
    float dist=length(d-solar);
    float disc=1.-smoothstep(.014,.016,dist);
    float phase=texture2D(field,d.xy*4.).x;
    col+=glowTint*(disc*(18.-dark*(6.+7.*phase))+.83*exp(-dist*37.));
    #ifdef ORISON
      col=mix(col,cirrus(d,col),.093+.16*storm);
    #elif defined(PELAGOS)
      col=mix(col,cirrus(d,col),.112+.18*storm);
    #else
      vec3 high=cirrus(d,col);
      if(lightBudget>.5)col=cumulus(d,mix(col,high,.186));
      else col=high;
    #endif
    col=mix(fogTone,col,smoothstep(-.017,.063,d.y)*(1.-cloud));
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function horizon(site:Site){
  const world=site.place==='ember'?'#define ORISON\n':site.place==='tide'?'#define PELAGOS\n':''
  const origin=site.place==='past'?[.27,.73]:site.place==='alpine'?[.81,.294]:[.09,.17]
  const mat=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,fog:false,
    uniforms:{...site.u,cloudOrigin:{value:new T.Vector2(...origin)}},
    vertexShader:/*glsl*/`
      varying vec3 ray;
      void main(){
        ray=position;
        vec4 screen=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=screen.xyww;
      }
    `,
    fragmentShader:world+atmosphere+orbit+clouds+sky,
  })
  const dome=new T.Mesh(new T.BoxGeometry(2,2,2),mat)
  dome.name='Sky beyond the avenue'
  dome.frustumCulled=false
  dome.renderOrder=17
  site.root.add(reflect(dome))
}
