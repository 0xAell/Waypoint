import * as T from 'three'
import {scatter,type Pin} from '../../elsewhere/props'
import type {World} from './world'

/** Fog banks are addressed by real plots. The central road stays clear.
 * A plume can be attached to a chimney, a kettle or a volcanic vent. */
export function vapour(w:World,name:string,pins:Pin[],colour:T.ColorRepresentation,width:number,
  height:number,opacity:number,level?:(w:World)=>number,layer=false,far=224){
  const power={value:opacity}
  if(level)w.play(w=>{power.value=opacity*level(w)})
  const g=new T.PlaneGeometry(1,1,layer?9:3,layer?3:13)
  const m=new T.ShaderMaterial({
    uniforms:{...w.brush,power,hue:{value:new T.Color(colour)},size:{value:new T.Vector2(width,height)},layer:{value:layer?1:0}},
    side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:/*glsl*/`
      varying vec2 plane;
      varying vec2 source;
      varying vec3 vPlace;
      varying float strength;
      uniform vec2 size;
      uniform float seconds,breeze,layer,fogRate,power;
      void main(){
        float scale=length(instanceMatrix[0].xyz);
        vec3 base=instanceMatrix[3].xyz;
        vec3 toEye=cameraPosition-base;
        vec3 across=normalize(vec3(toEye.z,0.,-toEye.x)+vec3(.0001));
        vec2 uv=position.xy+vec2(.0,.5);
        float height=uv.y;
        float f=seconds*.47+.67*(breeze-1.)+base.x*.11+base.z*.141;
        float drift=sin(f-3.7*height)*.21+.17*sin(f*.71-7.9*height);
        float width=mix(.33+.87*height,1.,layer);
        float spread=size.x*uv.x*width;
        float wind=height*(drift*size.x+.159*height*size.y)*breeze;
        vec3 pos=base+scale*(across*spread+vec3(wind,height*size.y,wind*.29));
        if(layer>.5)pos.y+=size.y*.09*sin(position.x*7.1+f*.24);
        float dist=length(pos-cameraPosition);
        float gap=exp(-fogRate*fogRate*dist*dist);
        strength=gap*power*smoothstep(.03*size.x,.41*size.x,dist);
        vPlace=pos;
        source=base.xz*.037;
        plane=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }
    `,
    fragmentShader:/*glsl*/`
      varying vec2 plane,source;
      varying vec3 vPlace;
      varying float strength;
      uniform sampler2D field;
      uniform vec3 hue,solar,glowTint;
      uniform float seconds,breeze,layer,dark;
      void main(){
        vec2 span=mix(vec2(.217,.343),vec2(.533,.113),layer);
        vec2 wind=mix(vec2(.004,-.079),vec2(.0041,.0011),layer)*(seconds+.57*(breeze-1.));
        vec2 uv=plane*span+source+wind;
        vec4 billow=texture2D(field,uv);
        vec4 curl=texture2D(field,uv*2.1+billow.xy*.117);
        float n=.31*billow.r+.17*billow.g+.33*curl.r+.19*curl.g;
        float profile=1.-smoothstep(.08,.49,abs(plane.x+.18*(billow.g-.5)));
        float fade=smoothstep(.0,.16,plane.y)*(1.-smoothstep(.42,1.,plane.y));
        float bank=profile*fade*(.36+.77*smoothstep(.14,.76,n));
        float flare=pow(max(0.,dot(normalize(vPlace-cameraPosition),solar)),7.);
        vec3 tone=hue*(.61+.63*n)*(1.-.47*dark)+.36*glowTint*flare;
        gl_FragColor=vec4(tone,bank*strength);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  m.forceSinglePass=true
  scatter(w.site,name,g,m,pins,{far,cast:false,receive:false})
}

export function mist(w:World,colour:T.ColorRepresentation,opacity=.23,level?:(w:World)=>number,h=5.6){
  const banks=w.row((p,r)=>p.at(p.outer?r.range(36,109):r.range(35,51),r.range(-14,13),r.range(.72,1.37),-.81))
  vapour(w,'Mist in the hollow',banks,colour,73,h,opacity,level,true,353)
}
