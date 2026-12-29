import * as T from 'three'
import {Rng} from '../../core/math'
import {halos} from './air'
import {boulder,loft,ring,rod,stem,wire} from './forms'
import {pigment} from './pigment'
import {tau,type Motion,type Pin,type World} from './world'

const brass=0xd5984c,rust=0xb7472f,plank=0x73533e,tar=0x192d38,chalk=0xeeebd4

/** The cone starts at a lighthouse lens. An opaque wall or a sail
 * interrupts it in depth. Its brightness dies before the open end. */
export function beam(w:World,pins:Pin[],colour:number,reach:number,radius:number,motion:Motion,
  intensity:(w:World)=>number){
  const power={value:.14}
  w.play(w=>{power.value=intensity(w)})
  const fog=w.site.material(new T.ShaderMaterial({
    uniforms:{...w.brush,power,hue:{value:new T.Color(colour)},reach:{value:reach},slope:{value:(radius-.313)/reach}},
    side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:/*glsl*/`
      varying float along;
      varying vec3 world,wall;
      uniform float reach,slope;
      void main(){
        vec4 p=instanceMatrix*vec4(position,1.);
        world=p.xyz;
        wall=mat3(instanceMatrix)*vec3(position.xy,-slope*length(position.xy));
        along=position.z/reach;
        gl_Position=projectionMatrix*viewMatrix*p;
      }
    `,
    fragmentShader:/*glsl*/`
      varying float along;
      varying vec3 world,wall;
      uniform sampler2D field;
      uniform vec3 hue;
      uniform float seconds,power,fogRate;
      void main(){
        float d=length(world-cameraPosition);
        float smoke=texture2D(field,world.xz*.023+seconds*vec2(.003,.001)).x;
        float visibility=exp(-fogRate*fogRate*d*d)*smoothstep(2.,13.,d);
        float ray=(1.-smoothstep(.03,.99,along))*(.57+.66*smoke);
        // The illuminated path shortens toward the silhouette, where
        // a grazing ray through the vapour has nearly zero length.
        float chord=abs(dot(normalize(world-cameraPosition),normalize(wall)));
        ray*=smoothstep(.0,.91,chord);
        gl_FragColor=vec4(hue,power*ray*visibility);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }))
  w.piece('Light in the vapour',pins,b=>{
    b.cyl(.313,radius,reach,colour,[0,0,reach*.5],[-Math.PI/2,0,0],17)
  },{cast:false,receive:false,motion,pigment:fog,far:327,reflect:false})
}

export function keepers(w:World,pins:Pin[],colour=0xffdb85,red=rust,rate=.369){
  const heat=(w:World)=>.61+.53*w.site.light.dark+.18*w.strength
  w.piece('Light keeper’s tower',pins,(b,l)=>{
    boulder(b,0x4a4850,[0,-1.1,0],[9.67,4.08,7.69],1248,11)
    boulder(b,0x344347,[3.67,-.94,.38],[7.49,2.83,6.39],1579)
    boulder(b,0x3a4441,[-6,-1.14,-1.69],[5.93,3.31,6.37],1896)
    b.cyl(2.86,3.37,3.67,0x504947,[0,2.421,0],undefined,15)
    for(let i=0;i<5;i++){
      const top=2.86-(i+1)*.23
      b.cyl(top,top+.23,2.87,i%2?red:chalk,[0,5.64+2.87*i,0],undefined,16)
      const a=i*1.74
      b.box(.44,.83,.193,tar,[(top+.13)*Math.sin(a),5.64+2.87*i,(top+.13)*Math.cos(a)],[0,a,0])
      l.box(.22,.61,.116,colour,[(top+.189)*Math.sin(a),5.64+2.87*i,(top+.189)*Math.cos(a)],[0,a,0])
    }
    b.cyl(2.49,1.71,.72,tar,[0,18.44,0],undefined,16)
    b.cyl(2.67,2.67,.231,brass,[0,18.883,0],undefined,16)
    for(let i=0;i<13;i++){
      const a=tau*i/13
      const x=Math.sin(a),z=Math.cos(a)
      b.cyl(.058,.061,1.12,tar,[2.44*x,19.49,2.44*z],undefined,5)
      b.cyl(.089,.098,2.91,tar,[1.46*x,20.46,1.46*z],undefined,5)
    }
    ring(b,tar,0,20.07,0,2.44,2.44,.061,1,26)
    b.cyl(1.91,1.93,.217,tar,[0,21.94,0],undefined,16)
    b.cone(1.94,1.64,red,[0,22.86,0],undefined,16)
    b.cyl(.064,.103,2.41,brass,[0,23.69,0],undefined,6)
    b.ball(.171,brass,[0,24.82,0],1,7)
    for(let i=0;i<5;i++){
      const r=1.16-.079*Math.abs(i-2)
      l.cyl(r,r,.371,colour,[0,19.69+i*.396,0],undefined,12,1.91)
    }
    b.box(1.41,2.89,.31,red,[0,3.91,3.07])
    for(let i=0;i<7;i++)b.box(2.69,.33,.61,0x646166,[0,2.67-i*.294,3.52+i*.46])
    wire(b,[3.11,3.09,3.13],[6.78,2.19,1.36],.049,tar,.44)
  },{far:457,emission:w.lens(heat),cast:false})
  const lights=w.offset(pins,0,20.47,0)
  halos(w,lights,colour,11,9,.59,heat,481)
  beam(w,lights,colour,157,8.13,(w,o,f)=>{
    o.rotation.set(-.013,w.t*rate+f,0,'YXZ')
  },w=>.139*heat(w))
}

export function buoys(w:World,pins:Pin[],tone=0xff5027,light=0xffd483,roll=.134){
  w.piece('Navigation floats',pins,(b,l)=>{
    loft(b,tar,[[-.729,.326],[-.116,.849],[.13,.881],[.39,.629],[.44,.574]],10)
    b.cyl(.557,.651,.26,tone,[0,.491,0],undefined,10)
    b.cyl(.376,.56,.29,chalk,[0,.762,0],undefined,10)
    b.cyl(.401,.41,.078,tone,[0,.919,0],undefined,10)
    for(let i=0;i<4;i++){
      const a=i*tau/4
      rod(b,[.391*Math.sin(a),.91,.391*Math.cos(a)],[.173*Math.sin(a),2.17,.173*Math.cos(a)],.046,tone,5)
    }
    b.box(.459,.459,.173,brass,[0,1.416,0],[0,0,.7854])
    b.cyl(.257,.31,.138,tar,[0,2.141,0],undefined,8)
    l.cyl(.171,.176,.319,light,[0,2.36,0],undefined,8,2.19)
    b.cone(.219,.136,tar,[0,2.611,0],undefined,8)
  },{motion:(w,o,f)=>{
    o.position.y=.078*Math.sin(w.t*1.17+f)
    o.rotation.z=roll*Math.sin(w.t*.83+f)
    o.rotation.x=.087*Math.cos(w.t*.91+f)
  },cast:false,far:161})
}

export function cleats(w:World,pins:Pin[],tone=rust){
  w.piece('Mooring ropes',pins,(b,l)=>{
    for(let i=0;i<4;i++){
      const x=i*4-6
      b.cyl(.167,.184,1.63,plank,[x,.409,0],undefined,7)
      b.cyl(.181,.179,.13,tar,[x,1.135,0],undefined,8)
      if(i<3){
        wire(b,[x,1.02,0],[x+4,1.02,0],.051,0xad8e61,.481,7)
        wire(b,[x,.637,0],[x+4,.637,0],.036,0xa17c4e,.339,7)
      }
    }
    for(let k=0;k<8;k++){
      const a=k*tau/8
      stem(b,k%2?tone:chalk,t=>[1.93+.443*Math.cos(a+t*tau/8),.873+.443*Math.sin(a+t*tau/8),.269],.117,4,6)
    }
    l.box(.174,.137,.119,0xffd38d,[-6,1.089,.143],undefined,1.49)
  },{far:127,pigment:pigment(w,'wood')})
}

export function skiffs(w:World,pins:Pin[],inside:number,edge:number,sails=false){
  w.piece(sails?'Lateen dinghies':'Rowing skiffs',pins,(b,l)=>{
    loft(b,edge,[[-.41,1.641,.316],[.461,2.471,.898],[.627,2.561,.968],[.623,2.39,.84],[.114,1.95,.537]],13)
    ring(b,inside,0,.616,0,2.56,.96,.061,1,26)
    b.box(3.74,.098,.924,plank,[0,.16,0])
    for(const x of [-.99,0,1.11])b.box(.388,.084,1.39,inside,[x,.491,0])
    if(sails){
      b.cyl(.052,.087,4.51,plank,[0,2.57,0])
      rod(b,[-1.97,.741,0],[.19,4.81,0],.038,plank,5)
      const sail=new T.Shape()
      sail.moveTo(-1.79,.761)
      sail.lineTo(.14,4.66)
      sail.lineTo(1.47,.94)
      sail.closePath()
      b.extrude(sail,.021,inside)
    }else rod(b,[-1.71,.631,-.19],[1.117,.817,.634],.046,plank,6)
    l.ball(.117,0xffb34f,[2.11,.771,0],1,7,1.84)
  },{far:226,cast:false,motion:(w,o,f)=>{
    o.position.y=.079*Math.sin(w.t*1.16+f)
    o.position.x=1.33*Math.sin(w.t*.167+f)
    o.rotation.set(.118*Math.cos(w.t*.933+f),.097*Math.sin(w.t*.391+f),.063*Math.sin(w.t*.87+f))
  }})
}

export function shingle(w:World,pins:Pin[],stones:readonly number[]){
  const r=new Rng(13983)
  w.piece('Shingle',pins,b=>{
    for(let i=0;i<17;i++){
      const x=r.range(-3.81,3.89),z=r.range(-1.71,1.91),wide=r.range(.31,1.36)
      boulder(b,stones[i%stones.length],[x,-.081,z],[wide,wide*.69,wide*.86],r.int(1,4727),6)
    }
  },{far:114,cast:false,pigment:pigment(w,'stone')})
}
