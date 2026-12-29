import type {Builder} from '../../core/builder'
import {ribbon,stem,surface,type Color,type Mapping} from './forms'
import {pigment} from './pigment'
import type {V,World} from './world'

/** Anchor a ribbon at x/y zero. This deforms only the local fabric,
 * leaving mast, clasps and observer untouched when the wind changes. */
export function silk(w:World,length:number,wind:(w:World)=>number,vertical=false){
  const mat=pigment(w,'cloth')
  const level={value:0}
  w.play(w=>{level.value=wind(w)})
  mat.customProgramCacheKey=()=>'night-album-silk-1'
  const base=mat.onBeforeCompile
  mat.onBeforeCompile=(s,r)=>{
    base.call(mat,s,r)
    Object.assign(s.uniforms,{sail:{value:[1/length,vertical?1:0]},flying:level})
    s.vertexShader=/*glsl*/`
      uniform vec2 sail;
      uniform float seconds,flying;
    `+s.vertexShader.replace('#include <project_vertex>',/*glsl*/`
      float along=mix(position.x,-position.y,sail.y);
      float freeEnd=smoothstep(.0,1.,abs(along)*sail.x);
      float crosswise=mix(position.y,position.x,sail.y);
      float phase=seconds*1.893-along*.937+crosswise*.21;
      float bow=freeEnd*flying*(sin(phase)+.37*cos(1.93*phase-.47*crosswise));
      transformed.z+=bow;
      transformed.y+=.371*(1.-sail.y)*bow;
      transformed.x+=.271*sail.y*bow;
      #include <project_vertex>
    `)
  }
  return mat
}

export function scarf(b:Builder,direction:number,length:number,width:number,ground:Color,border:Color){
  const cut:Mapping=(u,v)=>{
    const spread=width*(v-.5)
    const sway=2.37*u+.681*Math.sin(5.11*u)
    return [direction*u*length,spread+sway+.81*u*Math.cos(11.41*u),.51*Math.sin(8.17*u+.661*v)+.21*Math.sin(v*17.31)]
  }
  surface(b,ground,31,11,cut,1.43)
  for(const i of [.03,.13,.891,.97]){
    ribbon(b,border,t=>cut(t,i),t=>{
      const p=cut(t,i+.014)
      p[2]+=.019
      return p
    },31)
  }
  for(let i=0;i<17;i++){
    const a=cut(1,i/16)
    const fringe=(t:number):V=>[a[0]+t*direction*(.571+.117*Math.cos(i)),a[1]+t*.129,a[2]+.151*Math.sin(i+t*4)]
    stem(b,i%4?ground:border,fringe,.037,5,4)
  }
}

/** Each rosette follows the folds because its coordinates come from
 * the cloth before deformation. Thin out the threads beyond the lamp. */
export function lace(w:World,length:number,wind:(w:World)=>number){
  const m=silk(w,length,wind,true)
  const previous=m.onBeforeCompile
  m.transparent=true
  m.depthWrite=false
  m.forceSinglePass=true
  m.customProgramCacheKey=()=>'night-album-lace-1'
  m.onBeforeCompile=(s,r)=>{
    previous.call(m,s,r)
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',/*glsl*/`
      vec2 stitch=swatch.xy*vec2(.731,.491);
      vec2 st=fract(stitch)-.5;
      float angle=atan(st.y,st.x);
      float reach=length(st);
      float rose=abs(reach-(.29+.097*cos(angle*6.)));
      float hole=smoothstep(.191,.277,reach)*(1.-smoothstep(.361,.479,reach));
      float needle=1.-smoothstep(.019,.053,rose);
      float thread=1.-smoothstep(.011,.047,abs(abs(st.x)-abs(st.y)));
      float detail=1.-smoothstep(.069,.287,length(fwidth(stitch)));
      diffuseColor.a=mix(.591,.457-.217*hole+.47*needle+.287*thread,detail);
      outgoingLight+=vec3(.093,.157,.177)*needle*detail;
      #include <opaque_fragment>
    `)
  }
  return m
}
