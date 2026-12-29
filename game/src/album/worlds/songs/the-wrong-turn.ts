import {banks,belt,conifers,forestEdge} from '../flora'
import {boulder,hoop,leaf,ring,stem,surface,twig} from '../forms'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {tau,up,type Pin,type Place,type V,type World} from '../world'

const brown=0x602722,black=0x212132,pine=0xc77132,resin=0xff7c2e,gold=0xffbc54,steel=0x558386
const times=[59.61,63.63,67.71,71.61,75.71,79.61,91.61,95.81,99.71,103.51,107.61,112.01,115.81,119.61,124.01,127.91,132.01,136.01]
const pulse=(w:World)=>w.cue(35.61,43.69)*(1-w.cue(78.71,89.13))+w.cue(91.19,99.73)*(1-w.cue(139.13,154.71))
const light=(w:World)=>.31+.731*pulse(w)+.273*w.strength
const wrong=(w:World)=>w.cue(49.31,53.11)
const radius=8.973

/** A knot displaces its neighbours as it cuts across the annual bands.
 * Fade unresolvable lines instead of letting them crawl on distant cuts. */
function cutPine(w:World){
  const wood=pigment(w,'wood')
  const compile=wood.onBeforeCompile
  wood.customProgramCacheKey=()=>'album-end-grain'
  wood.onBeforeCompile=(s,r)=>{
    compile.call(wood,s,r)
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',/*glsl*/`
      vec2 p=swatch.xy+vec2(.73,.49);
      float d=length(p);
      float a=atan(p.y,p.x);
      vec2 knotA=(p-vec2(-3.191,3.471))*vec2(1.,.73);
      vec2 knotB=(p-vec2(5.33,-1.719))*vec2(.71,1.);
      float q=min(dot(knotA,knotA),dot(knotB,knotB));
      float bend=.173*sin(3.*a-.147*d)+.071*sin(7.*a+.41*d)+.031*sin(13.*a+.77*d);
      float year=(d+bend+.091*rock.b+.177*tide.r)*4.39+.97*exp(-q*.59);
      year=mix(year,sqrt(q)*4.47+17.,1.-smoothstep(.41,1.13,q));
      float band=abs(fract(year)-.5);
      float filterWidth=fwidth(year);
      float fine=1.-smoothstep(.17,1.19,filterWidth);
      float line=1.-smoothstep(.027,.117+.29*filterWidth,band);
      float grain0=mix(.81,1.09-.73*line,fine);
      float stain=.53+.49*smoothstep(.03,1.37,q);
      vec3 patina=mix(vec3(.79,.593,.49),vec3(1.19,.89,.51),smoothstep(3.,9.,d));
      outgoingLight=outgoingLight*patina*(grain0*stain)+vec3(.123,.037,.01)*grain0;
      #include <opaque_fragment>
    `)
  }
  return wood
}
function survey(w:World,pins:Pin[]){
  const face=w.offset(pins,0,10.91,1.37)
  w.piece('A felled pine',face,(b,l)=>{
    b.cyl(9.39,9.79,11.31,brown,[0,0,-5.861],up,31)
    for(let j=0;j<57;j++){
      const a=j*tau/57,r=9.331+.137*Math.sin(10.31*j)
      const x=r*Math.sin(a),y=r*Math.cos(a)
      twig(b,j%3?brown:0x462927,[x,y,-11.39],[x*.97,y*.97,-.113],.837,.491,7)
      if(j%3===0)l.ball(.131,resin,[x*.977,y*.977,.271],1,6)
    }
    b.box(23.17,1.739,13.39,black,[0,-10.131,-4.173])
    for(const s of [-1,1]){
      b.box(1.479,6.79,12.173,brown,[s*9.61,-8.93,-4.731],[0,0,-s*.317])
      b.box(2.371,.491,13.11,steel,[s*9.713,-7.731,-4.73])
    }
    hoop(b,steel,0,0,.29,8.813,8.813,.131,0,tau,1,71)
    for(let j=0;j<40;j++){
      const a=tau*j/40,d=j%5?.531:1.011
      b.box(j%5?.091:.157,d,.119,steel,[8.29*Math.sin(a),8.29*Math.cos(a),.33],[0,0,-a])
      l.ball(j%5?.079:.131,gold,[7.719*Math.sin(a),7.719*Math.cos(a),.331],1,6)
    }
  },{far:183,pigment:pigment(w,'wood'),emission:w.lens(light)})
  w.piece('Annual rings',face,b=>{
    surface(b,pine,91,3,(u,v)=>[radius*v*Math.cos(tau*u),radius*v*Math.sin(tau*u),.119])
  },{far:183,pigment:cutPine(w)})
  const cracks=face.flatMap(p=>times.map(()=>p))
  w.piece('Eighteen resin seams',cracks,(_,l)=>{
    const split=(t:number):V=>[.091*Math.sin(17.37*t)+.241*Math.cos(9.37*t)+.031*Math.sin(51*t),.41+7.39*t,.219]
    stem(l,resin,split,t=>.039+.071*t,29,5,1.417)
    for(let j=0;j<5;j++){
      const [x,y,z]=split(.23+j*.131)
      const s=j%2?1:-1
      stem(l,gold,t=>[x+s*t*(.41+.171*j),y+t*(1.39+.171*j)+.083*Math.sin(t*11.79),z],
        t=>.057*(1-.73*t),13,4)
    }
  },{far:147,cast:false,emission:w.lens(light),motion:(w,o,_f,i)=>{
    const k=i%times.length,t=times[k]
    o.rotation.z=k*2.39996
    o.scale.set(1,w.cue(t-.13,t+1.919)*(.79+.179*Math.cos(k*3.17)),1)
  }})
  w.piece('Errant pointer',face,(b,l)=>{
    for(const s of [-1,1]){
      twig(b,s<0?steel:gold,[0,0,.713],[0,s*7.139,.713],.691,.041,6)
      l.box(.119,6.131,.531,s<0?steel:gold,[0,s*3.319,.817])
    }
    b.cyl(1.11,1.11,.917,black,[0,0,.863],up,17)
    l.cyl(.531,.531,.969,resin,[0,0,.931],up,17)
  },{far:171,pigment:pigment(w,'foil'),emission:w.lens(light),motion:(w,o)=>{
    o.rotation.z=.917-3.14159*wrong(w)+.13*Math.sin(.517*w.t)+.231*pulse(w)
  }})
  w.glow(w.offset(face,0,0,6.193),gold,19.71,w=>2.13*light(w))
}

function fruit(w:World,plots:Pin[]){
  const origin=w.offset(plots,13.319,0,-3.171)
  w.piece('The last green twig',origin,b=>{
    twig(b,brown,[0,-1.37,0],[0,18.71,0],1.13,.317,9)
    twig(b,brown,[0,14.39,0],[2.671,16.731,1.731],.391,.11,9)
    for(let j=0;j<27;j++){
      const a=tau*j/27
      leaf(b,j%2?0x324c39:0x628557,[1.19,16.13,.73],
        [1.19+4.71*Math.cos(a),17.171+2.17*Math.sin(a*7),1.17+2.19*Math.sin(a)],.139,.171)
    }
  },{far:171})
  w.piece('The last cone',origin,(b,l)=>{
    b.ball(1.47,black,[0,0,0],[.813,1.171,.913],11)
    for(let j=0;j<51;j++){
      const a=2.39996*j,h=(j-25)*.067,r=.19+Math.sqrt(Math.max(0,1-(h/1.89)**2))
      leaf(b,j%2?brown:pine,[.31*Math.cos(a),h,.31*Math.sin(a)],
        [1.711*r*Math.cos(a),h+.731,1.711*r*Math.sin(a)],.41,.197,.171,5)
      if(j%3===0)l.ball(.089,gold,[1.711*r*Math.cos(a),h+.731,1.711*r*Math.sin(a)],1,6)
    }
  },{far:171,margin:19,emission:w.lens(light),motion:(w,o)=>{
    const t=Math.max(0,w.seconds-119.617)
    const hit=Math.sqrt(2*(14.37-1.93)/9.81),u=Math.min(.613,Math.max(0,t-hit))
    const bounce=.5*9.81*u*(.613-u)
    o.position.set(2.67+.391*Math.min(t,hit+.613),14.37-4.905*Math.min(t,hit)**2+bounce,1.731)
    o.rotation.z=.671*Math.min(t,hit+.613)
  }})
}

export const wrongTurn:Place={
  number:76,id:'oshibka',name:'The Wrong Turn',accent:'#fe954d',duration:155.805,
  description:'An errant pointer turns across a fallen pine as eighteen fissures fill with amber resin.',
  setting:{
    light:[[0x1a2039,0xd97547,0x6b5051,0xffb361,.739,.139],[0x241534,0x9e3b33,0x55303a,0xff7939,.873,.197],
      [0x1b223b,0x996858,0x5b4459,0xffb56f,.779,.137]],ground:['moor',0x3e2927,0x7f4b32],horizon:['forest',0x172237,0x582e2d],
    sky:'eclipse',air:'embers',lamps:'copper',haze:3.791,wet:.319,bearing:1.317,changes:[.269,.487,.817,.919],
  },
  *build(w){
    const plots=w.row(p=>p.feature()&&p.at(26.91,p.sign*11.71,1,-.191,p.outer?.079:-.079))
    w.assembly(plots,179)
    survey(w,plots)
    fruit(w,plots)
    yield
    const trees=[0x192732,0x23332e,0x324637]
    conifers(w,belt(w,3,49.79,6.73),trees,undefined,23.19)
    forestEdge(w,trees,33.97)
    w.piece('Trees once marked for felling',w.row((p,r)=>!p.feature()&&p.at(23.31,p.sign*9.731,r.range(.83,1.43),-.39)),(b,l)=>{
      for(let j=0;j<5;j++){
        const x=(j-2)*4.13,h=4.73+2.31*Math.cos(3.71*j)
        b.cyl(1.79,2.37,h+.79,brown,[x,h*.5-.39,0],undefined,13)
        b.cyl(1.69,1.69,.137,pine,[x,h,0],undefined,11)
        ring(l,gold,x,h*.79,0,2.013,2.013,.061)
      }
    },{far:163,pigment:pigment(w,'wood')})
    w.piece('Fractured pine bark',banks(w,2),b=>{
      for(let j=0;j<5;j++)boulder(b,j%2?brown:pine,[j-2,.11,.371*Math.cos(j)],[.731,.719,.827],763+j,7)
    },{far:87})
    mist(w,0xaa6241,.19)
    w.play(w=>{w.brush.sparks.value=.17+.81*pulse(w)})
  },
}
