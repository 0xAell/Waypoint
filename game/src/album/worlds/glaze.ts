import * as T from 'three'
import type {World} from './world'

/** Light on blown glass, hot metal and incandescent seeds. Scale the
 * radiance before the renderer's tonemapping, keeping a coloured edge. */
export function fireGlass(w:World,edge:number,core:number,brightness:(w:World)=>number){
  const m=w.lens(brightness)
  m.customProgramCacheKey=()=>'night-album-fire-glass-1'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,w.brush,{cool:{value:new T.Color(edge)},incandescent:{value:new T.Color(core)}})
    const vary='varying vec3 swatch,eyeN,vector;\n'
    s.vertexShader=vary+s.vertexShader.replace('#include <project_vertex>',/*glsl*/`
      #include <project_vertex>
      swatch=position;
      eyeN=normalize(normalMatrix*mat3(instanceMatrix)*normal);
      vector=mvPosition.xyz;
    `)
    s.fragmentShader=vary+/*glsl*/`
      uniform sampler2D field;
      uniform vec3 cool,incandescent;
      uniform float seconds;
    `+s.fragmentShader.replace('#include <opaque_fragment>',/*glsl*/`
      vec2 coord=swatch.xy+.47*swatch.z;
      vec4 flow=texture2D(field,coord*.119+vec2(.017,-.013)*seconds);
      vec4 sparks=texture2D(field,coord*vec2(.103,.319)+flow.rg*.27-vec2(.019,.037)*seconds);
      float ripples=(.6*flow.g+.4*sparks.r-.5);
      float fresnel=clamp(dot(normalize(-vector),normalize(eyeN)),.0,1.);
      vec3 pool=mix(cool,incandescent,smoothstep(.083,.971,fresnel+ripples*.83));
      outgoingLight*=pool*(.92+ripples*.73);
      #include <opaque_fragment>
    `)
  }
  return m
}
