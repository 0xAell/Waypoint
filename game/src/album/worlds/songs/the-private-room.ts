import {halos} from '../air'
import {apartments} from '../buildings'
import {orchard} from '../flora'
import {rod,stem,surface,triangle,twig} from '../forms'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,tilt,up,type Pin,type Place,type V,type World} from '../world'

const brass=0xb08a61,iron=0x221d38,stone=0x49344c,wine=0x91294e,white=0xffefcf,red=0xf25264
const intrusion=(w:World)=>w.cue(17.97,28.61)*(1-w.cue(36.13,39.91))+
  w.cue(42.57,46.13)*(1-w.cue(52.97,59.37))+w.cue(68.91,81.17)*(1-w.cue(87.91,91.93))+
  w.cue(94.71,99.31)*(1-w.cue(108.13,112.43))
const bolt=(w:World)=>1-w.cue(7.91,9.131)+w.cue(25.117,25.913)-w.cue(53.11,54.17)+w.cue(77.63,78.539)
const light=(w:World)=>.591+.819*intrusion(w)+.119*w.strength-.537*w.cue(108.13,112.43)
const y=15.817,r=5.791,d=1.917,a=Math.asin(d/r),bottom=y-Math.sqrt(r*r-d*d)

/** Build the keyhole out of a round segment and a taper. The shadows
 * only fall on its ground glass. Their size changes with the distance
 * between the tree, the light behind it and the window. */
function pane(w:World,pins:Pin[]){
  const lamp=w.lens(light),distance={value:0}
  w.play(w=>{distance.value=intrusion(w)})
  lamp.customProgramCacheKey=()=>'album-private-room'
  lamp.onBeforeCompile=s=>{
    Object.assign(s.uniforms,w.brush,{closeness:distance})
    s.vertexShader='varying vec2 pane;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      pane=position.xy;
    `)
    s.fragmentShader=/*glsl*/`
      varying vec2 pane;
      uniform float seconds,closeness;
      uniform sampler2D field;
      float branch(vec2 p,vec2 a,vec2 b,vec2 radius,float blur){
        vec2 span=b-a;
        float q=clamp(dot(p-a,span)/dot(span,span),0.,1.);
        float d=distance(p,mix(a,b,q))-mix(radius.x,radius.y,q);
        return 1.-smoothstep(-blur,blur,d);
      }
    `+s.fragmentShader.replace('#include <opaque_fragment>',/*glsl*/`
      vec2 uv=pane-vec2(.0,14.);
      float haze=.37-.299*closeness;
      vec2 p=(uv-vec2(.19*sin(.871*seconds),.37*cos(.571*seconds)))/(1.+.173*closeness);
      p.x+=2.91-2.47*closeness;
      float root=branch(p,vec2(-3.,-13.),vec2(-1.93,-.71),vec2(1.31,.73),haze);
      root=max(root,branch(p,vec2(-1.93,-.71),vec2(.13,1.17),vec2(.73,.31),haze));
      root=max(root,branch(p,vec2(.13,1.17),vec2(.71,5.93),vec2(.31,.07),haze));
      for(int i=0;i<5;i++){
        float n=float(i);
        float x=mod(n,2.)*2.-1.;
        float h=1.43+.93*n;
        vec2 start=vec2(.17+.111*n,h);
        vec2 end=vec2(.31+x*(2.71-.23*n),h+1.17+.37*sin(n+seconds*.51));
        vec2 tip=end+vec2(x*.63,1.937-.21*n);
        root=max(root,branch(p,start,end,vec2(.237,.139),haze));
        root=max(root,branch(p,end,tip,vec2(.139,.03),haze));
        root=max(root,branch(p,end,end+vec2(x*1.47,-.813),vec2(.139,.037),haze));
      }
      vec2 dots=uv*vec2(3.71,3.19);
      dots.x+=.5*mod(floor(dots.y),2.);
      float print=1.-smoothstep(.139,.337,length(fract(dots)-.5));
      float distanceFade=1.-smoothstep(.41,1.13,length(fwidth(dots)));
      vec3 grain=texture2D(field,pane*.079).rgb;
      vec3 paper=mix(vec3(.417,.057,.11),vec3(1.,.791,.47),smoothstep(.0,1.,.973-.073*length(uv)+.31*grain.r));
      paper=mix(paper,vec3(1.,.23,.137),closeness*.79);
      float fade=clamp(.91*root+.151*print*distanceFade+.137*grain.g,.0,.963);
      outgoingLight*=paper*(1.-fade);
      #include <opaque_fragment>
    `)
  }
  w.piece('A keyhole of light',pins,(b,l)=>{
    const start=a-Math.PI/2,arc=tau-2*a
    const at=(t:number):V=>[r*Math.cos(start+arc*t),y+r*Math.sin(start+arc*t),.391]
    for(let i=0;i<67;i++)triangle(l,0xffffff,[0,bottom,.391],at(i/67),at((i+1)/67))
    surface(l,0xffffff,1,1,(u,t)=>[(2*u-1)*(3.531-(3.531-d)*t),3.171+(bottom-3.171)*t,.391])
    stem(b,brass,at,.237,67,9)
    for(const s of [-1,1]){
      rod(b,[s*3.531,3.171,.39],[s*d,bottom,.39],.237,brass)
      rod(b,[s*3.531,3.171,.39],[0,3.171,.39],.237,brass)
      b.box(.117,8.139,.179,iron,[s*4.317,y,.617])
    }
    b.box(10.217,.173,.23,iron,[0,y+2.713,.673])
    for(let i=0;i<23;i++){
      const q=start+arc*i/22
      b.ball(.171,brass,[(r+.671)*Math.cos(q),y+(r+.671)*Math.sin(q),.153],1,7)
    }
  },{far:191,emission:lamp,pigment:pigment(w,'foil')})
  halos(w,w.offset(pins,0,14.69,1.319),red,27.13,22.93,.39,light)
  w.glow(w.offset(pins,0,13.71,4.91),red,17.31,w=>light(w)*1.371)
}

function locks(w:World,pins:Pin[]){
  for(const s of [-1,1])w.piece('Spring bolt '+s,pins,(b,l)=>{
    b.box(4.719,.91,.891,brass,[2.417*s,0,0])
    b.box(.391,1.713,1.317,iron,[s*4.717,0,0])
    b.cyl(.317,.391,1.137,wine,[s*1.31,0,1.117],up,13)
    l.ball(.179,red,[s*1.31,0,1.71],1,9)
  },{far:177,pigment:pigment(w,'foil'),emission:w.lens(light),motion:(w,o)=>{
    o.position.set(s*3.619*(1-bolt(w)),5.791,1.171)
  }})
  for(const s of [-1,1])w.piece('Return spring '+s,pins,b=>{
    stem(b,brass,t=>[-s*t*3.137,.717*Math.cos(6*tau*t),.717*Math.sin(6*tau*t)],.083,121,6)
  },{far:177,pigment:pigment(w,'foil'),motion:(w,o)=>{
    o.position.set(s*9.917,5.791,1.171)
    o.scale.x=(9.917-4.717-.213-3.619*(1-bolt(w)))/3.137
  }})
  w.piece('The private room',pins,(b,l)=>{
    b.box(22.117,24.917,9.917,stone,[0,11.813,-5.137])
    b.box(14.371,22.317,.31,iron,[0,11.917,-.117])
    for(const s of [-1,1]){
      b.box(.939,25.39,1.31,iron,[s*10.831,11.739,0])
      b.box(.717,25.13,.71,brass,[s*7.791,11.917,-.091])
      for(let j=0;j<17;j++)b.box(1.731,.179,.91,iron,[s*9.191,1.39*j+.73,0])
      const end=s<0?-10:0
      triangle(b,iron,[-11.13,24.1,end],[11.13,24.1,end],[0,29.317,end])
      b.box(13.919,.571,11.531,iron,[s*5.913,26.591,-5.13],tilt(-s*.437))
      twig(b,brass,[s*10.917,22.713,.071],[s*10.917,27.391,.071],.173,.031)
      b.cyl(.791,.791,.813,iron,[s*4.117,5.791,1.171],[0,0,Math.PI*.5],11)
      b.box(.39,1.919,2.319,iron,[s*9.917,5.791,.919])
      b.box(.731,1.719,1.13,iron,[s*4.117,5.791,.419])
      for(const y of [2.117,8.931,22.317]){
        b.cyl(.319,.319,1.171,brass,[s*7.113,y,.117],undefined,13)
        l.ball(.093,white,[s*7.113,y,.473],1,7)
      }
    }
    for(let j=0;j<5;j++)b.box(17.91-j*.39,.37,5.731-j*.917,stone,[0,.137+.37*j,2.731-j*.413])
  },{far:191,pigment:pigment(w,'stone'),emission:w.lens(light)})
}

export const privateRoom:Place={
  number:96,id:'a-girl-like-you',name:'The Private Room',accent:'#f25875',duration:115.663,
  description:'Two bolts slide across a keyhole window as a branching shadow climbs the frosted glass.',
  setting:{
    light:[[0x1d153b,0x735f89,0x48375f,0xd0adfd,.93,.217],[0x1a1231,0x9c3a60,0x52273c,0xff6a7a,.981,.133],
      [0x090e24,0x39315a,0x1d1f37,0x6e7bc1,.993,.097]],ground:['paving',0x141528,0x362239],horizon:['city',0x181429,0x463349],
    sky:'crescent',air:'ash',lamps:'gas',wet:.69,haze:5.317,bearing:1.119,overcast:.419,changes:[.159,.239,.813,.959],
  },
  *build(w){
    const house=w.row(p=>p.feature()&&p.at(32.917,p.sign*11.619,1,-.17,p.outer?.139:-.139))
    pane(w,house)
    locks(w,house)
    yield
    apartments(w,w.row((p,r)=>!p.feature()&&p.at(37.731,p.sign*8.13,r.range(.731,1.171),-.17)),
      {wall:stone,band:iron,trim:brass,pane:red,floors:5,bays:6,bright:.071,power:w=>.171+.17*intrusion(w)})
    orchard(w,w.row((p,r)=>p.at(21.79,-p.sign*14.39,r.range(1.417,2.17),-.13)),iron,[],undefined,true)
    mist(w,0x842d51,.317,w=>.391+.53*intrusion(w))
  },
}
