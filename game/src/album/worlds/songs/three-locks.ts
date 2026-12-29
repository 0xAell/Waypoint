import * as T from 'three'
import {smooth} from '../../../core/math'
import {halos} from '../air'
import {apartments} from '../buildings'
import {banks} from '../flora'
import {hoop,leaf,rod,stem,surface,triangle,twig} from '../forms'
import {interludes} from '../interludes'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {cog} from '../works'
import {across,tau,up,type Pin,type Place,type V,type World} from '../world'

const stone=0x373449,black=0x171931,iron=0x4f5a76,rust=0x9f462b,red=0xf53e32,amber=0xffac59
const sight=(w:World)=>w.cue(19.71,24.17)*(1-w.cue(64.19,69.39))+w.cue(82.39,89.17)*(1-w.cue(180.31,190.71))
const change=(w:World)=>w.cue(148.93,155.31)
const listening=(w:World)=>w.arc(.171,.217,.291,.339)+w.arc(.471,.513,.591,.657)+w.arc(.791,.833,.911,.961)
const light=(w:World)=>.417+.571*sight(w)+.419*listening(w)+.193*w.strength

function pupil(w:World,pins:Pin[]){
  const iris={value:new T.Vector3()}
  w.play(w=>iris.value.set(.247+.083*listening(w)+.031*Math.cos(.517*w.t),change(w),light(w)))
  const mat=w.site.material(new T.ShaderMaterial({
    uniforms:{...w.brush,iris},
    vertexShader:/*glsl*/`
      varying vec3 position0,normal0,here;
      void main(){
        position0=position;
        normal0=normalize(mat3(instanceMatrix)*normal);
        vec4 p=instanceMatrix*vec4(position,1.);
        here=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }
    `,
    fragmentShader:/*glsl*/`
      varying vec3 position0,normal0,here;
      uniform vec3 iris,solar,fogTone;
      uniform float fogRate;
      uniform sampler2D field;
      void main(){
        vec3 p=normalize(position0),eye=normalize(cameraPosition-here);
        vec3 n=normalize(normal0);
        float angle=atan(p.y,p.x)/6.283185;
        float r=length(p.xy);
        float pupil=length(p.xy*vec2(mix(1.,3.31,iris.y),mix(1.,.79,iris.y)));
        float edge=smoothstep(iris.x-.017,iris.x+.017,pupil);
        vec2 uv=vec2(angle*3.+.037*sin(r*15.),r*.31);
        vec3 strands=texture2D(field,uv).rgb;
        vec3 fibre=texture2D(field,vec2(4.,1.)*uv+.071*strands.rg).rgb;
        float grain=.73*strands.g+.27*fibre.r;
        vec3 scarlet=mix(vec3(.11,.003,.011),vec3(1.21,.071,.007),smoothstep(.23,.69,grain));
        vec3 gold=mix(vec3(.23,.031,.007),vec3(1.67,.69,.017),smoothstep(.29,.77,grain));
        float rim=1.-smoothstep(.01,.19,pupil-iris.x);
        vec3 ring=mix(scarlet,gold,max(rim,.73*iris.y))*edge*iris.z;
        vec3 sclera=vec3(.13,.037,.049)*(.73+.31*fibre.g);
        vec3 colour=mix(ring,sclera,smoothstep(.59,.71,r));
        colour*=.13+.87*smoothstep(.0,.91,p.z);
        colour+=vec3(.011,.003,.013);
        float spec=pow(max(0.,dot(normalize(solar+eye),n)),93.);
        float glare=pow(max(0.,dot(normalize(vec3(-.71,.23,.91)+eye),n)),137.);
        colour+=vec3(1.31,.83,.57)*spec+vec3(1.07,.831,.719)*glare;
        float mist=fogRate*distance(cameraPosition,here);
        gl_FragColor=vec4(mix(fogTone,colour,exp(-mist*mist)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }))
  w.piece('The eye of the cellar',pins,b=>b.ball(6.671,0xffffff,[0,0,0],1,41),
    {far:179,pigment:mat,motion:(w,o)=>{
      o.rotation.set(.139+.073*Math.sin(.297*w.t),.073+.237*Math.sin(.317*w.t),.077*Math.sin(.419*w.t))
    }})
  halos(w,w.offset(pins,0,0,7.17),red,21.73,21.73,.271,sight)
}
function ironwork(w:World,pins:Pin[]){
  w.piece('Vault housing',pins,(b,l)=>{
    b.box(20.11,21.17,9.73,stone,[0,-.93,-6.11])
    b.box(22.97,1.173,12.17,black,[0,8.731,-6.311])
    for(const r of [7.137,7.93,8.379]){
      hoop(b,r===7.93?rust:black,0,0,2.671,r,r,.391,0,tau,1,51)
      hoop(l,red,0,0,3.071,r,r,.051,0,tau,.691,51)
    }
    for(let j=0;j<27;j++){
      const a=tau*j/27
      b.cyl(.237,.237,.491,iron,[7.913*Math.cos(a),7.913*Math.sin(a),3.113],up,8)
    }
    for(const s of [-1,1]){
      twig(b,iron,[s*8.93,-11.71,1.31],[s*8.93,9.11,1.31],1.131,.773,7)
      for(const v of [-1,1]){
        rod(b,[-17.71,v*6.91,6.69],[17.71,v*6.91,6.69],.231,iron,7)
        rod(b,[s*8.913,v*6.91,1.13],[s*8.91,v*6.91,6.73],.279,rust)
        l.ball(.291,amber,[s*17.71,v*6.91,6.69],1,7,1.917)
      }
      for(let j=0;j<5;j++){
        const vine=(t:number):[number,number,number]=>[s*(9.731+.871*j)+.913*Math.cos(11*t+j),
          -10.73+19.39*t,-3.13+j*.737+1.391*Math.sin(13*t+j)]
        stem(b,black,vine,t=>.239-.157*t,29,7)
        for(let i=0;i<9;i++){
          const root=vine(.097*i+.131)
          leaf(b,j%2?rust:0x4c3947,root,[root[0]+s*1.13,root[1]+1.37,root[2]+.61],.419,.391,.471)
        }
      }
    }
  },{far:183,pigment:pigment(w,'stone'),emission:w.lens(light)})
  for(const s of [-1,1]){
    w.piece('Sliding panel '+s,pins,(b,l)=>{
      b.box(8.31,15.173,.671,stone,[4.17*s,0,7.279])
      for(let j=0;j<8;j++){
        const x=(j+.517)*s*1.017
        b.box(.917,14.571,.53,j%2?iron:black,[x,0,7.571])
        b.cyl(.133,.133,.31,rust,[x,6.19,7.891],up,9)
        b.cyl(.133,.133,.31,rust,[x,-6.19,7.891],up,9)
      }
      for(const v of [-1,1])b.box(8.291,.491,.617,black,[s*4.131,v*6.91,7.71])
      l.box(.093,14.93,.19,red,[s*.131,0,7.951])
      b.box(.619,14.93,.191,rust,[s*7.71,0,7.931])
      for(let j=0;j<3;j++)b.box(2.31,1.693,.271,rust,[s*1.913,(j-1)*3.79,8.071])
    },{far:179,pigment:pigment(w,'foil'),emission:w.lens(light),motion:(w,o)=>{o.position.x=8.239*s*sight(w)}})
    w.piece('Vault drive '+s,pins,b=>cog(b,2.317,17,5,iron,rust),
      {far:179,motion:(w,o)=>{
        o.position.set(s*9.713,9.31,6.69)
        o.rotation.z=-s*sight(w)*3.57
      }})
  }
  for(let j=0;j<3;j++)w.piece('Deadbolt '+j,pins,(b,l)=>{
    b.box(6.171,.973,.773,black,[0,0,0])
    b.cyl(.793,.793,.91,iron,[0,0,.491],up,13)
    hoop(l,amber,0,0,1.017,.531,.531,.113)
    b.box(.719,.213,.131,black,[0,0,1.137])
  },{far:179,emission:w.lens(light),motion:(w,o)=>{
    const release=w.cue(15.91+j,17.41+j)*(1-w.cue(69.63+j,70.93+j))+
      w.cue(78.89+j,80.11+j)*(1-w.cue(191.09+j,192.31+j))
    const s=j%2?1:-1
    o.position.set(s*(4.13*release+8.239*sight(w)),3.79*(j-1),8.731)
  }})
}

/** A fanlight at pavement level. The slats hinge outwards behind the
 * bars, admitting the same warm colour that comes to the great eye. */
function cellar(w:World){
  const pins=interludes(w,p=>[12.739+.717*Math.cos(p.phase),p.sign*(-1.31+1.117*Math.sin(p.phase)),.113*Math.sin(p.phase)])
  const lamp=w.site.material(new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))
  const from=new T.Color(0xf34c32),to=new T.Color(0xffbd5c),bar=1.391
  w.play(w=>lamp.color.copy(from).lerp(to,change(w)).multiplyScalar(.193+.53*sight(w)+.217*listening(w)))
  const metal=pigment(w,'foil')
  metal.emissive.setHex(0x18121e)
  w.piece('Cellar arch',pins,(b,l)=>{
    const y=2.017
    b.box(4.953,.337,1.739,black,[0,.061,.131])
    b.box(4.861,.117,1.757,iron,[0,.193,.13])
    b.box(4.611,1.96,.41,stone,[0,1.059,-.457])
    for(const s of [-1,1]){
      b.box(.577,1.771,1.353,black,[s*2.013,1.137,.03])
      for(let i=0;i<5;i++)b.box(.541,.331,1.491,i%2?stone:iron,[s*2.019,.427+.353*i,.057])
      b.box(.737,.191,1.591,rust,[s*2.017,y,.079])
    }
    const arc=(radius:number,a:number,z:number):V=>[radius*Math.cos(a),y+radius*Math.sin(a),z]
    surface(b,black,32,1,(u,v)=>arc(2.297,Math.PI*u,-.61+1.33*v))
    surface(b,stone,32,1,(u,v)=>arc(1.737,Math.PI*u,-.61+1.39*v))
    for(let j=0;j<17;j++){
      const key=j===8
      surface(b,key?rust:j%2?stone:iron,2,1,(u,v)=>
        arc(1.733+v*(key?.68:.567),Math.PI*(j+.019+.962*u)/17,key?.893:.799))
    }
    hoop(b,black,0,y,.733,1.73,1.73,.097,0,Math.PI,1,23)
    for(let j=0;j<8;j++){
      const a=j*Math.PI/8
      for(let k=0;k<3;k++){
        triangle(l,0xfff7d5,[0,y,-.137],arc(1.743,a+Math.PI*k/24,-.137),
          arc(1.743,a+Math.PI*(k+1)/24,-.137),j%2?.43:.67)
      }
      if(j)rod(b,[0,y,.413],arc(1.743,a,.413),.057,black,5)
    }
    l.box(3.499,1.733,.047,0xffebce,[0,1.129,-.149])
    b.box(3.77,.129,1.257,black,[0,y,.343])
    b.cyl(.281,.281,.469,rust,[0,y,.789],up,11)
    for(const x of [-bar,-bar/3,bar/3,bar]){
      b.cyl(.049,.049,1.82,black,[x,1.113,.853],undefined,7)
      for(const h of [.347,1.917])b.cyl(.103,.103,.127,rust,[x,h,.853],undefined,7)
    }
  },{pigment:metal,emission:lamp,cast:false})
  w.piece('Cellar louvres',pins.flatMap(p=>[p,p,p]),b=>{
    b.box(3.449,.511,.083,stone,[0,-.259,0])
    b.box(3.481,.073,.121,iron,[0,-.483,.013])
    b.cyl(.053,.053,3.537,rust,[0,0,0],across,7)
  },{pigment:metal,cast:false,motion:(w,o,f,i)=>{
    const j=i%3
    o.position.set(0,1.951-.557*j,.107)
    const draft=w.reduced?0:.191*listening(w)+.039*Math.cos(w.t*1.131+f+j)
    o.rotation.x=-smooth(.121*j,.721+.121*j,sight(w))*(1.091+draft)
  }})
  moth(w,pins,bar)
}

/** The moth clings to one outside bar, makes two low crossings and
 * leaves its last perch just as the cellar light changes colour. */
function moth(w:World,pins:Pin[],bar:number){
  const place=(w:World,o:T.Object3D,f:number)=>{
    const lag=.413*(1+Math.cos(f))
    const u=w.reduced?0:w.cue(25.71+lag,35.71+lag)-w.cue(90.37+lag,98.937+lag)+w.cue(148.93+lag,155.31+lag)
    const h=Math.sin(Math.PI*u),wave=f+1.717*w.t
    o.position.set(bar*(2*u-1)+h*.519*Math.cos(wave),1.273+h*(1.54+.419*Math.sin(wave)),
      1.021+h*(.829+.293*Math.cos(.71*wave)))
    o.rotation.z=.27*Math.cos(f)+h*.491*Math.sin(wave)
    return h
  }
  const down=pigment(w,'cloth')
  down.emissive.setHex(0x995431)
  w.piece('Soot moth body',pins,b=>{
    twig(b,black,[0,.153,0],[0,-.311,0],.111,.039,7)
    b.ball(.109,0xeec287,[0,.143,0],1,7)
    for(const s of [-1,1]){
      twig(b,iron,[.073*s,.073,0],[0,0,-.119],.021,.017,4)
      twig(b,amber,[0,.171,0],[s*.207,.431,.073],.023,.013,5)
    }
  },{pigment:down,cast:false,motion:(w,o,f)=>{place(w,o,f)}})
  w.piece('Soot moth',pins.flatMap(p=>[p,p]),(_b,l)=>{
    const fore=(u:number,v:number):V=>{
      const a=Math.sin(Math.PI*u)
      return [.017+.873*u-.159*v*a,.119+.319*u+(.219-.653*v)*a,.097*a*Math.sin(Math.PI*v)]
    }
    for(const [a,b,tone,k] of [[0,.137,black,.61],[.137,.317,0xffae49,.97],[.317,.737,0xffecd2,1],
      [.737,.869,rust,1],[.869,1,0xe7c99b,.71]]){
      surface(l,tone,9,1,(u,v)=>fore(u,a+(b-a)*v),k)
    }
    for(const [a,b,tone] of [[0,.719,0xffbd77],[.719,1,black]]){
      surface(l,tone,8,1,(u,v)=>[.017+.553*u,.043-.461*u+(.291-.483*(a+(b-a)*v))*Math.sin(Math.PI*u),.011])
    }
  },{cast:false,emission:w.lens(w=>.51+.381*change(w)),motion:(w,o,f,i)=>{
    const h=place(w,o,f)
    const fold=.239+.151*Math.cos(.913*w.t+f)+h*(.587+.467*Math.sin(17.717*w.t+f))
    o.rotation.set(0,i%2?-fold:Math.PI+fold,o.rotation.z,'ZXY')
  }})
}

export const threeLocks:Place={
  number:79,id:'metamorfoza-ii',name:'Three Locks',accent:'#ff643b',duration:195.651,
  description:'Three iron bolts slide back in a fogbound town and the eye in the cellar turns from crimson to gold.',
  setting:{
    light:[[0x171531,0x566482,0x374359,0xe39271,.891,.211],[0x111024,0xa0293a,0x64303b,0xef4534,.939,.137],
      [0x291932,0xcb623d,0x703f37,0xff8c29,.861,.149]],ground:['yard',0x282633,0x473b47],horizon:['works',0x27273f,0x62444b],
    sky:'storm',air:'mist',lamps:'relay',haze:4.31,wet:.819,bearing:.619,overcast:.691,changes:[.19,.417,.731,.827],
  },
  *build(w){
    const plots=w.row(p=>p.feature()&&p.at(33.913,p.sign*11.913,1,-.171,p.outer?.11:-.11))
    w.assembly(plots,179)
    const eye=w.offset(plots,0,10.731,0)
    pupil(w,eye)
    ironwork(w,eye)
    w.glow(w.offset(eye,0,0,11.93),red,19.37,w=>2.971*light(w))
    yield
    apartments(w,w.row((p,r)=>!p.feature()&&p.at(24.739,p.sign*6.173,r.range(.719,1.119),-.39)),
      {wall:stone,band:black,pane:red,bays:7,floors:6,fireEscape:true,bright:.31,power:light})
    w.piece('Boarded yards',banks(w,2),b=>{
      for(let j=0;j<7;j++)twig(b,j%2?black:rust,[.53*j,-.137,0],[.53*j+.19,1.031+.27*Math.cos(j),0],.171,.113,7)
    },{far:97})
    cellar(w)
    mist(w,0x745760,.537,w=>.91-.53*sight(w))
    w.play(w=>{w.brush.sparks.value=.73-.317*sight(w)})
  },
}
