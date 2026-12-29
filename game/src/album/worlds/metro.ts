import * as T from 'three'
import {halos} from './air'
import {rod} from './forms'
import {foyer,foyerLights,landing,speed,travel} from './foyer'
import {pigment} from './pigment'
import {type Pin,type World} from './world'

export interface Metro {
  shell:number
  line:number
  edge:number
  light:number
  sky:number
  power?:(w:World)=>number
}

/** A continuous glass wall with a service balcony every fifth floor.
 * Its window spacing is in metres in the object, keeping real parallax
 * between window lights, parapets and exterior lifts. */
export function towers(w:World,pins:Pin[],o:Metro){
  const wall=pigment(w,'foil')
  const day={value:1}
  w.play(w=>{day.value=o.power?o.power(w):.893})
  const previous=wall.onBeforeCompile
  wall.customProgramCacheKey=()=>'night-album-metro-1'
  wall.onBeforeCompile=(shader,r)=>{
    previous.call(wall,shader,r)
    Object.assign(shader.uniforms,{office:{value:new T.Color(o.light)},penthouse:{value:new T.Color(o.sky)},awake:day})
    shader.fragmentShader=/*glsl*/`
      uniform vec3 office,penthouse;
      uniform float awake;
    `+shader.fragmentShader.replace('#include <opaque_fragment>',/*glsl*/`
      vec2 masonry=vec2(dot(swatch.xz,smoothstep(vec2(.0),vec2(.7),abs(rawN.zx))),swatch.y);
      vec2 cells=masonry*vec2(.53,.329);
      vec2 place0=floor(cells);
      vec2 id0=fract((place0+lot*81.3)*vec2(.1031,.1377));
      float seed0=fract(77.4*id0.x*id0.y+73.41*id0.y);
      vec2 aa=min(fwidth(cells)*.53,vec2(.29));
      vec2 cover=smoothstep(vec2(.121,.17)-aa,vec2(.171,.21)+aa,.5-abs(fract(cells)-.5));
      float warm=step(.56,seed0)*step(.21,fract(sin(dot(place0+lot,vec2(.11,3.41)))*17.31));
      vec3 colour=mix(penthouse,office,smoothstep(.73,.97,seed0));
      float glazing=smoothstep(4.93,6.27,swatch.y)*(1.-abs(rawN.y));
      float softness=1.-smoothstep(.27,.91,fwidth(cells.x));
      outgoingLight+=colour*glazing*cover.x*cover.y*(.053+warm*.747)*awake*softness;
      #include <opaque_fragment>
    `)
  }
  w.piece('Glass towers • stepped parapets',pins,b=>{
    b.box(28.31,9.61,17.37,o.shell,[0,4.13,-1])
    b.box(22.91,43.34,16.93,o.shell,[-2.13,27.17,-1.07])
    b.box(13.31,21.91,10.39,o.shell,[-5.41,58.71,-3.71])
    b.box(8.61,4.31,6.31,o.shell,[-6.73,71.47,-4.33])
  },{far:373,pigment:wall})
  w.piece('Observation decks and trim',pins,(b,l)=>{
    b.box(29.17,.683,20.19,o.edge,[0,8.71,0])
    l.box(29.21,.129,20.27,o.line,[0,8.661,0],undefined,1.39)
    for(let i=0;i<4;i++){
      b.box(23.81,.53,17.39,o.edge,[-2.13,16.53+i*10.71,-1.07])
      l.box(23.91,.147,17.51,o.line,[-2.13,16.391+i*10.71,-1.07],undefined,1.691)
    }
    for(const x of [-12.93,8.41]){
      b.box(.73,41.37,.771,o.edge,[x,28.731,7.39])
      l.box(.187,33.97,.783,o.line,[x,31.471,7.491],undefined,.961)
    }
    l.box(13.731,.491,10.91,o.line,[-5.41,69.371,-3.71],undefined,1.419)
    rod(b,[-7.39,72.819,-4],[-7.39,82.47,-4],.139,o.edge)
    l.ball(.317,0xff3547,[-7.39,82.46,-4],1,7,2.113)
    foyer(b,l,w.place.number,o)
  },{far:331,cast:false,emission:foyerLights(w,o)})
  w.piece('Lift behind the glass',w.offset(pins,...landing),(b,l)=>{
    b.box(2.19,2.71,.93,o.edge)
    l.box(1.83,1.91,.931,o.sky,[0,0,.091],undefined,1.83)
    b.box(.081,1.91,1.141,o.edge)
  },{far:188,cast:false,motion:(w,o,f)=>{
    o.position.y=travel*.5+travel*.5*Math.sin(f+w.t*speed)
  }})
  halos(w,w.offset(pins,7.71,16.46,8.141),o.line,17,7,.301,o.power)
}
