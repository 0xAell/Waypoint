import {halos} from '../air'
import {banks,belt,reeds} from '../flora'
import {hoop,ring,rod,stem,surface,twig,wire} from '../forms'
import {brilliant} from '../jewels'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {cleats,skiffs} from '../shore'
import {tau,turn,type Pin,type Place,type V,type World} from '../world'

const brass=0xc5874c,saffron=0xffb130,sand=0xffde9c,indigo=0x273773,raspberry=0x912362,wood=0x603741
const dusk=(w:World)=>w.cue(43.69,60.27)*(1-w.cue(68.17,83.73))
const dawn=(w:World)=>w.cue(101.71,119.31)*(1-w.cue(127.71,142.19))
const night=(w:World)=>w.cue(160.93,180.17)*(1-w.cue(195.73,217.71))
const climb=(w:World)=>dusk(w)+dawn(w)+night(w)
const light=(w:World)=>.47+1.071*climb(w)+.291*w.strength
const high=(w:World)=>1.33+6.391*climb(w)
const panels=16
// A continuous round top, a lobed expanse at the seam and a short
// narrow foot. Rigging terminates at the same seams as the silk.
function point(u:number,v:number):V{
  const a=u*tau
  const r=1.047*(1-v)+5.539*Math.sin(Math.PI*v**1.23)**.651*(.97-.059*Math.cos(a*panels))
  return [r*Math.cos(a),7.137+11.971*v,r*Math.sin(a)]
}
function aerostat(w:World,sites:Pin[]){
  const cloth=pigment(w,'cloth')
  const heat={value:0}
  w.play(w=>{heat.value=.379+.179*light(w)})
  const base=cloth.onBeforeCompile
  cloth.customProgramCacheKey=()=>'album-balloon-1'
  cloth.onBeforeCompile=(shader,renderer)=>{
    base.call(cloth,shader,renderer)
    shader.uniforms.heated=heat
    shader.fragmentShader='uniform float heated;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', /*glsl*/`
      float lantern=smoothstep(6.61,8.3,swatch.y)*(1.-smoothstep(9.3,18.7,swatch.y));
      outgoingLight+=heated*lantern*(.067+diffuseColor.rgb)*vec3(1.,.53,.31);
      #include <opaque_fragment>
    `)
  }
  w.piece('Sixteen silk gores',sites,(b,l)=>{
    for(let j=0;j<panels;j++){
      const a=j*tau/panels,x=Math.cos(a),z=Math.sin(a)
      surface(b,j%2?indigo:(j%4?raspberry:saffron),7,23,(u,v)=>point((j+u)/panels,v),1.373)
      stem(b,brass,t=>point(j/panels,t),.043,19,5)
      stem(l,sand,t=>point(j/panels,t*.28),.047,11,5,.917)
      const root:V=[2.61*x,2.331,1.091*z]
      rod(b,root,point(j/panels,.231),.043,wood,6)
      const low=point((j+.5)/panels,.543)
      brilliant(l,j%2?sand:saffron,low,[.297,.649,.299],5)
      b.ball(.201,brass,root,1,7)
    }
    for(const v of [.383,.713])stem(l,sand,t=>point(t,v+.023*Math.cos(t*tau*panels)),.059,131,6,.931)
    ring(b,brass,0,7.19,0,1.169,1.169,.113)
    ring(b,brass,0,18.871,0,.89,.89,.079)
    // Curved keel and the raised, gold tips of a waxing crescent.
    const keel=(u:number,v:number,s:number):V=>{
      const a=(u-.5)*Math.PI*1.071
      const r=5.061-1.573*v*Math.cos(a)
      return [r*Math.sin(a),4.931-r*Math.cos(a),s*(1.071-.779*Math.abs(2*u-1)**2)]
    }
    for(const s of [-1,1]){
      surface(b,saffron,51,7,(u,v)=>keel(u,v,s))
      for(const v of [.09,.843])stem(l,sand,t=>keel(t,v,s),.091,49,6)
      for(let j=4;j<23;j+=2)b.ball(.113,wood,keel(j/26,.47,s),1,7)
    }
    for(const v of [0,1])surface(b,brass,51,4,(u,k)=>keel(u,v,2*k-1))
    for(let i=0;i<5;i++){
      b.box(4.91,.17,1.94,i%2?wood:brass,[0,1.371+.193*i,0])
    }
    for(const s of [-1,1]){
      rod(b,[s*.91,1.67,0],[s*.91,4.391,0],.083,brass)
      wire(b,[s*3.61,2.771,0],[s*.91,4.391,0],.057,brass,.39,11)
    }
    b.cyl(.691,.639,.47,wood,[0,4.39,0],undefined,12)
    l.cyl(.31,.571,1.91,saffron,[0,5.537,0],undefined,11,2.17)
    hoop(l,sand,0,2.131,1.191,.39,.39,.071)
  },{far:207,margin:19,pigment:cloth,emission:w.lens(light),motion:(w,o,f)=>{
    const drift=climb(w)
    o.position.set((2*dawn(w)-drift)*4.73+.83*Math.sin(w.t*.27+f),high(w)+.21*Math.sin(w.t*.73+f),
      -.43+1.719*Math.sin(w.t*.137+f))
    o.rotation.y=.317*Math.cos(w.t*.217+f)
    o.rotation.z=.051*Math.sin(w.t*.67+f)
  }})
}
function launch(w:World,sites:Pin[]){
  w.piece('Island jetty',sites,(b,l)=>{
    for(let i=0;i<24;i++)b.box(.619,.417,6.73,i%2?wood:0x895040,[(i-11.5)*.67,.49,0])
    for(const z of [-2.87,2.87]){
      b.box(16.131,.57,.431,wood,[0,.19,z])
      for(const x of [-7.71,-4,4,7.71]){
        b.cyl(.19,.31,2.83,wood,[x,.17,z],undefined,7)
        l.cyl(.167,.181,.353,sand,[x,1.777,z],undefined,8)
        ring(b,brass,x,1.29,z,.271,.271,.073,1,11)
      }
    }
    for(const s of [-1,1])for(let i=0;i<3;i++){
      const x=s*6.51,z=-1.39*i
      b.cyl(.51,.51,1.093,brass,[x,1.09,z],undefined,11)
      b.box(.171,.091,1.139,wood,[x,1.69,z],turn(s*.79))
      twig(b,sand,[x,1.63,z],[x,2.27,z],.17,.079,8)
    }
  },{far:151,pigment:pigment(w,'wood')})
  const base=w.offset(sites,0,4.711,0)
  halos(w,base,saffron,17.41,17.41,.21,light)
  w.glow(base,saffron,11.713,w=>2.831*light(w))
}

export const returnFlight:Place={
  number:42,id:'do-luny-i-obratno',name:'The Crescent Gondola',accent:'#ffcc79',duration:234.923,
  description:'A crescent gondola makes three balloon flights from an island jetty, at sunset, dawn and night.',
  setting:{
    light:[[0x3f1f49,0xf45b44,0x884449,0xff9e41,.83,.119],[0x554372,0xffb75f,0xa27649,0xffdb84,.33,.231],
      [0x131633,0x563a78,0x474378,0xffd371,.977,.31]],ground:['river',0x152340,0xb0545a],horizon:['islands',0x242041,0x553458],
    sky:'crescent',air:'stars',lamps:'dock',bearing:1.231,wet:.847,haze:2.971,changes:[.301,.469,.539,.731],
  },
  *build(w){
    const sites=w.row(p=>p.feature()&&p.at(34.73,p.sign*12.831,1,-.139,p.outer?.137:-.137))
    launch(w,sites)
    const high=w.row((p,r)=>!p.feature()&&p.at(p.outer?63:49,r.range(-17,13),r.range(.413,.71),r.range(13.41,31.31)))
    aerostat(w,sites.concat(high))
    yield
    cleats(w,banks(w,1,1.57,-1.971),brass)
    reeds(w,banks(w,3),[0x2c504e,0x92714a,0xb78d4f],0xffae71)
    skiffs(w,belt(w,1,21.419,6.191),raspberry,brass)
    mist(w,0x9979aa,.231,w=>1-.61*climb(w))
  },
}
