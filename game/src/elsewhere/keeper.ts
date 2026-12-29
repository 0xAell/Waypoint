import * as T from 'three'
import {Builder} from '../core/builder'
import type {Site} from './site'
import {rod} from './props'

const shell=0xe4eddb,coral=0xeb5821,marine=0x206875,seal=0x1a2e3e,
  nickel=0x839c9b,gold=0xea972a,rubber=0x161f25

/** Fit-out only within sight of the deck. Axes below are radial.
 * Every other sector has seawater pipes or weather-tight doors. */
export function intakes(){
  const b=new Builder('indexed')
  const door=new Builder('indexed')
  door.box(1.13,1.971,.23,seal,[0,3.615,4.467])
  door.box(.964,1.776,.257,shell,[0,3.571,4.492])
  door.box(.847,1.642,.127,coral,[0,3.571,4.594])
  door.cyl(.229,.228,.112,seal,[0,3.997,4.622],[Math.PI*.5,0,0],10)
  door.cyl(.179,.17,.116,marine,[0,3.997,4.643],[Math.PI*.5,0,0],10)
  door.torus(.151,.023,seal,[0,3.48,4.761])
  for(let k=0;k<3;k++){
    const a=k*Math.PI/3
    door.box(.317,.031,.033,seal,[0,3.481,4.769],[0,0,a])
    door.box(.151,.083,.116,nickel,[-.414,2.987+.49*k,4.658])
  }
  door.box(.074,.081,.123,nickel,[0,3.48,4.703])

  const pipes=new Builder('indexed')
  for(const s of [-1,1]){
    const x=s*.201
    pipes.cyl(.119,.118,1.963,s>0?gold:coral,[x,3.609,4.713],undefined,8)
    for(const y of [2.672,3.02,4.112,4.518])pipes.cyl(.163,.163,.11,seal,[x,y,4.713],undefined,8)
    rod(pipes,[x,4.529,4.682],[x,4.66,4.392],.137,nickel,7)
    pipes.cyl(.063,.073,.237,seal,[x,3.711,4.877],[Math.PI*.5,0,0],7)
    pipes.torus(.17,.03,shell,[x,3.71,5.013])
    for(const d of [-1,1])pipes.box(.368,.023,.027,seal,[x,3.701,5.006],[0,0,.46*d])
  }
  const duct=new Builder('indexed')
  duct.box(1.23,1.192,.193,nickel,[0,3.492,4.56])
  for(let j=0;j<9;j++)duct.box(1.09,.081,.112,seal,[0,2.991+.123*j,4.702],[-.29,0,0])
  duct.box(1.17,.082,.216,shell,[0,4.153,4.633])
  const buoy=new Builder('indexed')
  buoy.torus(.317,.082,coral,[0,3.277,6.288])
  for(let j=0;j<4;j++){
    const t=j*Math.PI*.5
    buoy.box(.131,.171,.168,shell,[.317*Math.sin(t),3.277+.317*Math.cos(t),6.288],[0,0,-t])
  }
  const fender=new Builder('indexed')
  fender.torus(.459,.157,rubber,[0,1.403,6.513])
  for(const s of [-1,1])rod(fender,[s*.291,1.689,6.489],[s*.573,2.311,6.434],.041,nickel,5)
  for(let k=0;k<16;k++){
    const a=(k+.5)*Math.PI/8
    b.merge(k%4===1?door:k%4===3?pipes:duct,[0,0,0],a)
    if(k%4===1)b.merge(buoy,[0,0,0],a)
    if(k%2)continue
    b.merge(fender,[0,0,0],a)
  }
  return b
}

/** The keepers and the instrument trace lie behind the glass. Each
 * observation gallery has its own phase on the shared duty clock. */
export function gallery(site:Site){
  const lights=site.material(new T.MeshBasicMaterial({vertexColors:true}))
  lights.onBeforeCompile=s=>{
    Object.assign(s.uniforms,site.u)
    const vary='varying vec3 onDeck,worldDeck; varying float station;\n'
    s.vertexShader=vary+s.vertexShader.replace('#include <project_vertex>',/*glsl*/`
      #include <project_vertex>
      onDeck=position;
      worldDeck=(instanceMatrix*vec4(position,1.)).xyz;
      station=.239*instanceMatrix[3].z;
    `)
    s.fragmentShader=vary+'uniform float seconds,dark;\n'+s.fragmentShader
      .replace('#include <color_fragment>',/*glsl*/`
        #include <color_fragment>
        float angle=atan(onDeck.x,onDeck.z);
        float beam=cos(2.*angle+seconds*1.037+station);
        if(onDeck.y>46.){
          diffuseColor.rgb*=.57+.91*pow(.5+.5*sin(2.1*seconds+station),4.);
        }else if(onDeck.y>11.){
          diffuseColor.rgb*=.091+2.19*pow(.5+.5*beam,14.);
        }else if(length(onDeck.xz)<5.){
          vec3 eye=normalize(cameraPosition-worldDeck);
          vec2 face=normalize(onDeck.xz);
          float direct=clamp(dot(eye.xz,face),.1,1.);
          vec2 ray=vec2(dot(eye.xz,vec2(face.y,-face.x)),eye.y)/direct;
          vec2 p=vec2(angle*2.546479,onDeck.y-5.44);
          vec2 q=p-ray*vec2(.167,.267);
          float x=(fract(q.x)-.5)*1.7;
          float y=q.y;
          float ceiling=1.-smoothstep(.031,.068,abs(y-.271));
          float louvre=.61+.39*smoothstep(.025,.079,abs(x));
          float light=step(.37,fract((station+floor(p.x))*.738));
          vec3 room=diffuseColor.rgb*(.237+.951*ceiling+.283*dark);
          room*=louvre*(.36+.64*light);
          float watch=station+seconds*.391;
          vec2 crew=vec2(2.2*sin((q.x-watch)*.785398),y-.166);
          float head=length(crew*vec2(1.1,.863));
          float body=length(vec2(crew.x,max(0.,crew.y+.274)));
          float staff=1.-smoothstep(.0,.032,min(head-.113,body-.217));
          room=mix(room,vec3(.009,.029,.063),staff);
          float panel=(1.-smoothstep(-.217,-.186,y))*(1.-smoothstep(.363,.571,abs(x)));
          float graph=sin(16.*q.x+3.29*seconds+station)*.036;
          float trace=1.-smoothstep(.007,.029,abs(y+.32-graph));
          float lamps=(1.-smoothstep(.1,.24,abs(fract(6.*x)-.5)))*(1.-smoothstep(.017,.039,abs(y+.316)));
          vec3 display=mix(lamps*vec3(1.19,.314,.117),trace*vec3(.113,.79,.418),light);
          room=mix(room,vec3(.017,.037,.059)+display,panel);
          float edge=1.-smoothstep(.428,.493,abs(y));
          diffuseColor.rgb=room*edge+vec3(.069,.159,.19)*(.39+.61*pow(1.-direct,2.));
        }
      `)
  }
  return lights
}
