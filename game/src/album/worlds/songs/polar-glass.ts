import * as T from 'three'
import {apartments} from '../buildings'
import {flock} from '../flight'
import {banks} from '../flora'
import {hoop,rod} from '../forms'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {envelope,pillarBoxes} from '../post'
import {tau,up,type Pin,type Place,type World} from '../world'

const dark=0x121b31,iron=0x29364c,slate=0x425374,bronze=0xab7549,ice=0x9ac9f3,dawn=0xffad6f
const calls=[128.17,130.93,133.71,136.37,139.19,141.91,144.671]
const day=(w:World)=>w.cue(104.87,124.71)
const morning=(w:World)=>.23+.69*day(w)+.173*w.strength
const posted=(w:World)=>w.cue(110.73,112.77)

/** The glass holds a second, miniature skyline. Project the observer
 * into the coordinate frame of the optical axis, then bend each ray
 * twice to sample near and distant roofs at different depths. */
function optics(w:World,pins:Pin[]){
  const rise={value:0}
  w.play(w=>{rise.value=day(w)})
  const glass=w.site.material(new T.ShaderMaterial({
    uniforms:{...w.brush,rise},
    vertexShader:/*glsl*/`
      varying vec3 p,eye,where;
      void main(){
        where=(instanceMatrix*vec4(position,1.)).xyz;
        eye=transpose(mat3(instanceMatrix))*(cameraPosition-where);
        p=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(where,1.);
      }
    `,
    fragmentShader:/*glsl*/`
      varying vec3 p,eye,where;
      uniform float rise,seconds,fogRate;
      uniform vec3 fogTone;
      uniform sampler2D field;
      float hash(float x){
        x=fract(x*.1173);
        x=x*(x+37.17);
        return fract(x*(x+11.9));
      }
      vec3 roofs(vec2 uv,float scale,vec3 tone,vec3 backdrop){
        vec2 q=uv*scale;
        vec2 strip=vec2(floor(q.x),fract(q.x));
        float h=-1.13+hash(strip.x+scale)*3.317;
        float roof=smoothstep(-.027,.027,h+q.y);
        vec2 grid=q*vec2(5.,8.);
        float light=smoothstep(.61,.71,hash(floor(grid.x)+19.91*floor(grid.y)));
        vec2 room=1.-smoothstep(vec2(.217),vec2(.317),abs(fract(grid)-.5));
        vec3 brick=tone*(.437+.791*hash(strip.x*3.19));
        brick+=vec3(.941,.53,.17)*room.x*room.y*light*(.73-.571*rise);
        brick+=vec3(.121,.093,.081)*smoothstep(.91,.99,strip.y);
        return mix(brick,backdrop,roof);
      }
      void main(){
        vec2 uv=p.xy/6.37;
        float r=length(uv);
        vec3 E=normalize(eye);
        vec3 N=normalize(vec3(uv*.71,sqrt(max(0.,1.-r*r))));
        vec3 inside=refract(-E,N,.643);
        vec3 outRay=refract(inside,vec3(.0,.0,1.),1.37);
        vec2 line=uv*(.93+.617*r*r)+outRay.xy*.417;
        vec2 sun=vec2(.231,.13+.231*rise);
        float disc=length(line-sun);
        vec3 veil=texture2D(field,line*vec2(.39,.717)+seconds*.002).rgb;
        vec3 sky=mix(vec3(.091,.273,.57),vec3(1.21,.473,.15),rise);
        sky=mix(sky,vec3(.031,.071,.21),smoothstep(.17,1.17,line.y));
        sky*=.79+.513*veil.b;
        sky+=vec3(1.39,1.07,.731)*(1.-smoothstep(.163,.179,disc)+.413*exp(-3.73*disc));
        vec3 back=roofs(line+vec2(.0,.071),9.13,vec3(.079,.137,.239),sky);
        vec3 near=roofs(line+vec2(.11,.317)+outRay.xy*.17,5.31,vec3(.013,.031,.071),back);
        float rim=1.-abs(dot(E,N));
        vec3 coat=mix(near,vec3(.093,.127,.237),.53*rim*rim);
        float glint=pow(max(0.,dot(N,normalize(E+vec3(-.71,.471,.87)))),63.);
        float ring=pow(max(0.,dot(N,normalize(E+vec3(.913,.47,.413)))),51.);
        coat+=vec3(.93,.97,1.13)*(glint*.27+ring*.17);
        float mist=fogRate*distance(where,cameraPosition);
        gl_FragColor=vec4(mix(fogTone,coat,exp(-mist*mist)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }))
  w.piece('Convex city glass',pins,b=>b.ball(6.371,ice,[0,0,.173],[1,1,.317],47),{far:211,pigment:glass})
  w.piece('Seven bronze rims',pins,b=>{
    for(let j=0;j<7;j++){
      const r=6.41+j*.447
      hoop(b,j%2?bronze:dark,0,0,.071+j*.173,r,r,.237,0,tau,1,67)
    }
    for(let j=0;j<36;j++){
      const a=tau*j/36
      b.cyl(.139,.139,.39,bronze,[9.11*Math.cos(a),9.11*Math.sin(a),1.39],up,7)
    }
  },{far:211,pigment:pigment(w,'foil')})
  w.piece('Seven wake lights',pins.flatMap(p=>Array(7).fill(p)),(_,l)=>{
    hoop(l,dawn,0,0,0,1,1,.013,0,tau,1.731,77)
  },{far:179,emission:w.lens(morning),motion:(w,o,_f,i)=>{
    const j=i%7
    const k=w.cue(calls[j],calls[j]+1.31)
    if(k<=0){o.scale.setScalar(0);return}
    o.position.z=.19+j*.173+.317*k
    o.scale.setScalar(6.41+j*.447)
  }})
}

function streetDoor(w:World,pins:Pin[]){
  w.piece('Apartment door',pins,(b,l)=>{
    b.box(21.73,29.319,3.173,iron,[0,14.13,-1.831])
    for(let j=0;j<19;j++){
      b.box(1.071,28.319,.271,j%2?slate:iron,[(j-9)*1.119,14.13,-.317])
    }
    for(const s of [-1,1]){
      b.box(1.193,31.73,5.91,dark,[s*11.479,15.17,-.839])
      l.box(.13,30.31,.131,ice,[s*11.479,15.17,2.173])
      b.box(11.73,6.937,.471,bronze,[s*5.871,3.371,-.219])
    }
    b.box(24.31,1.37,6.11,dark,[0,30.13,-.839])
    b.box(9.319,2.517,.21,iron,[0,5.83,.219])
    b.box(8.73,2.237,.217,dark,[0,5.83,.273])
    b.cyl(.973,.973,.717,bronze,[9.391,9.37,.571],up,17)
    rod(b,[9.37,9.37,.891],[6.131,9.37,.891],.391,bronze,9)
    for(let j=0;j<4;j++)b.box(15.13-j*.71,1.173,6.391-j*1.17,slate,[0,.317+j*1.13,1.217-j*.19])
  },{far:237,pigment:pigment(w,'foil'),emission:w.lens(morning)})
  w.piece('The envelope',pins,b=>envelope(b,0xb63143,0xffe1ac),{far:161,motion:(w,o)=>{
    const q=posted(w)
    o.position.set(-.391+q*.391,9.91-4.08*q,8.31-4.13*q-7.79*w.cue(112.77,115.17))
    o.rotation.set(1.571*q,.173*(1-q),-.319*(1-q))
    o.scale.setScalar(6.139*w.cue(105.79,110.83)*(1-w.cue(115.17,116.13)))
  }})
}

export const polarGlass:Place={
  number:89,id:'joker-james-tebe-eto-ne-snitsya',name:'Polar Glass',accent:'#99cbfb',duration:159.102,
  description:'A city bends into the lens of a front door as a letter slips inside and seven brass rims catch the sunrise.',
  setting:{
    light:[[0x0a1031,0x2c416b,0x1b2547,0x617ec7,.991,.121],[0x111835,0x454884,0x2e3559,0x8697e3,.931,.219],
      [0x345679,0xf7a05f,0x925253,0xffbb77,.48,.131]],ground:['ice',0x233350,0x516794],horizon:['city',0x191d39,0x473760],
    sky:'aurora',air:'snow',lamps:'frost',haze:3.731,wet:.77,bearing:1.17,overcast:.373,changes:[.179,.447,.659,.811],
  },
  *build(w){
    const doors=w.row(p=>p.feature()&&p.at(39.31,p.sign*11.317,1,-.31,p.outer?.117:-.117))
    w.assembly(doors,211)
    streetDoor(w,doors)
    optics(w,w.offset(doors,0,18.17,.137))
    yield
    flock(w,w.offset(doors,0,22.71,9.173),{body:dark,wing:dark,tip:iron,count:9,broad:1.37,speed:.319,size:1.691,
      show:w=>w.cue(29.913,31.237)*(1-w.cue(37.39,42.17))})
    apartments(w,w.row((p,r)=>!p.feature()&&p.at(39.71,p.sign*7.73,r.range(.719,1.173),-.73)),
      {wall:slate,band:dark,pane:ice,trim:iron,floors:7,bays:6,bright:.217,power:morning})
    pillarBoxes(w,banks(w,1),iron)
    mist(w,0x768ab9,.39,w=>.71-.31*day(w))
    w.play(w=>{w.brush.sparks.value=.83-.67*day(w)})
  },
}
