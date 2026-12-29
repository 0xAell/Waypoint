import * as T from 'three'
import type {Site} from './site'

// Wet-applied enamel has bleached on the exposed faces. The seams are
// scored through to a dark primer while grit lodges behind each fastener.
// Use the part's own frame so the marks turn with its wheel or dish.
const patina=/*glsl*/`
  #include <color_fragment>
  vec3 p=pressPosition/sheetWidth;
  vec3 up=normalize(pressNormal);
  vec3 n=abs(up);
  vec3 w=n*n*n*n;
  w/=dot(w,vec3(1.));
  vec4 grain=w.x*texture2D(field,p.zy*.393)+w.y*texture2D(field,p.xz*.393)+w.z*texture2D(field,p.xy*.393);
  vec2 wall=vec2(p.x-.86*p.z,p.y+.07*p.x);
  vec4 run=texture2D(field,wall*vec2(.938,.187));
  float rust=grain.g*.44+grain.b*.27+grain.a*.29;
  float streak=smoothstep(.593,.836,run.r*.227+run.g*.528+run.a*.245);
  float chips=smoothstep(.688,.841,rust+.063*streak);
  float ash=clamp(.113+.133*up.y+.167*(1.-smoothstep(.04,.61,p.y))+.753*(grain.r-.5),0.,.741);
  diffuseColor.rgb*=.634+.14*grain.r+.268*rust+.227*grain.a;
  vec3 steel=vec3(.102,.104,.124)*(.71+.63*run.b);
  diffuseColor.rgb=mix(diffuseColor.rgb,steel,chips*.82);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.092,.027),.273*streak);
  vec2 grid=n.y>max(n.x,n.z)?p.xz:(n.x>n.z?p.zy:p.xy);
  grid+=vec2(.51,.164);
  vec2 track=abs(fract(grid+.5)-.5);
  float pitch=max(fwidth(grid.x),fwidth(grid.y));
  float mark=seams*smoothstep(.942,.999,max(n.y,max(n.x,n.z)))*(1.-smoothstep(.021,.083,pitch));
  float edge=min(track.x,track.y);
  float gap=1.-smoothstep(.003,.009+.43*pitch,edge);
  float bevel=1.-smoothstep(.009,.018+.57*pitch,edge);
  vec2 stud=vec2(abs(track.x-.041),abs(fract(grid.y*4.+.31)-.5)*.25);
  float outer=1.-smoothstep(.014,.019+.43*pitch,length(stud));
  float head=1.-smoothstep(.007,.011+.3*pitch,length(stud+.004));
  diffuseColor.rgb*=1.+mark*(.18*bevel-.841*gap-.383*outer);
  diffuseColor.rgb+=mark*vec3(.39,.311,.173)*head;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.547,.189,.068),ash*.291);
`

export function enamel(site:Site,width:number,seams=true,twoSided=false){
  const mat=site.material(new T.MeshStandardMaterial({
    vertexColors:true,roughness:.437,metalness:.146,side:twoSided?T.DoubleSide:T.FrontSide,
  }))
  mat.customProgramCacheKey=()=>'orison-enamel'
  mat.onBeforeCompile=s=>{
    s.uniforms.field=site.u.field
    s.uniforms.sheetWidth={value:width}
    s.uniforms.seams={value:Number(seams)}
    const vary='varying vec3 pressPosition,pressNormal;\n'
    s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>',/*glsl*/`
      #include <begin_vertex>
      pressPosition=position;
      pressNormal=normal;
    `)
    s.fragmentShader=vary+'uniform float sheetWidth,seams;uniform sampler2D field;\n'+s.fragmentShader
      .replace('#include <color_fragment>',patina)
      .replace('#include <roughnessmap_fragment>',/*glsl*/`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+.18*grain.a+.253*ash-.29*chips,.19,.94);
      `)
  }
  return mat
}
