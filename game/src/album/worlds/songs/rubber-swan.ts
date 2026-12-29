import {apartments,pane} from '../buildings'
import {belt,conifers} from '../flora'
import {hoop,ring,rod,stem,Strokes,surface,twig,wire} from '../forms'
import {interludes} from '../interludes'
import {pigment} from '../pigment'
import {tau,up,type Pin,type Place,type V,type World} from '../world'

const mint=0x7ff9d3,amber=0xffad47,rust=0xac4e38,ink=0x171a35,rubber=0x373a48,chalk=0xf0eee1,wall=0x5e7e80
const climb=(w:World)=>w.cue(12.13,29.91)*(1-w.cue(35.11,52.39))+w.cue(88.13,106.19)*(1-w.cue(112.31,127.13))+
  w.cue(144.39,166.97)*(1-w.cue(169.11,176.97))+w.cue(177.13,182.41)
const amberTime=(w:World)=>w.cue(32.31,37.13)*(1-w.cue(73.69,79.31))+w.cue(108.31,113.19)*(1-w.cue(127.19,139.79))
const light=(w:World)=>.37+.717*climb(w)+.419*w.strength

function swan(w:World,pins:Pin[]){
  w.piece('Swan planter',pins,(b,l)=>{
    b.torus(2.413,.891,rubber,[0,.73,0],up)
    b.torus(2.611,.679,chalk,[0,1.219,0],up)
    b.cyl(2.131,2.17,.21,0x513524,[0,1.37,0],undefined,29)
    for(let i=0;i<39;i++){
      const a=i*tau/39
      b.box(.247,.519,.139,chalk,[3.281*Math.sin(a),.77,3.281*Math.cos(a)],[0,a,.191])
    }
    for(const s of [-1,1]){
      const wing=(t:number,q:number):V=>[1.973-4.579*t,1.317+q*(.19+2.71*t*t)+.131*Math.sin(t*11),
        s*(1.97+.87*Math.sin(Math.PI*t)+.39*q)]
      surface(b,chalk,23,9,wing)
      for(let j=0;j<12;j++)stem(b,0x939cb3,t=>wing(t,j/11),.037,19,4)
      stem(l,mint,t=>wing(t,1),.051,21,5)
      for(let j=0;j<17;j++){
        const k=j*2.399,r=1.619*Math.sqrt(j/17)
        b.ball(.271,j%3?rust:amber,[s*r*Math.cos(k),1.61,s*r*Math.sin(k)],1,7)
      }
    }
    ring(b,chalk,0,.17,0,3.271,3.271,.147)
    twig(b,chalk,[-2.39,1.19,0],[-4.131,4.13,0],.713,.13,9)
  },{far:151,emission:w.lens(light)})
  w.piece('Carved tyre tread',w.offset(pins,2.611,1.097,0),(b,l)=>{
    const neck=(t:number):V=>[-1.31*Math.sin(5.79*t),5.39*t+.61*Math.sin(2.31*t),.31*Math.sin(4*t)]
    stem(b,chalk,neck,t=>.77-.357*Math.sin(t*Math.PI),31,11)
    for(let j=0;j<3;j++)stem(b,0x939cb3,t=>{
      const [x,y,z]=neck(t)
      return [x+(j-1)*.131,y,z+.757-.337*Math.sin(t*Math.PI)]
    },.041,31,4)
    const [x,y,z]=neck(1)
    b.ball(.89,chalk,[x,y,z],[1.137,.89,.89],11)
    twig(b,rust,[x+.63,y-.171,z],[x+2.31,y-.711,z],.419,.089,9)
    l.ball(.131,amber,[x+2.331,y-.719,z],1,7)
    for(const s of [-1,1]){
      b.ball(.173,ink,[x+.411,y+.071,z+s*.713],1,6)
      l.ball(.067,mint,[x+.49,y+.103,z+s*.821],1,6)
    }
  },{far:149,motion:(w,o)=>{
    const bow=w.cue(51.41,57.91)*(1-w.cue(68.31,77.71))
    o.rotation.set(.041*Math.sin(w.t*.79),-.13+.317*bow,-.117+.197*bow+.079*Math.sin(w.t*.81))
  }})
}

function landing(w:World,pins:Pin[]){
  const lift=3.497,x=4.91
  w.piece('Open stairwell',pins,(b,l)=>{
    b.box(18.319,21.71,3.79,wall,[0,9.939,-3.39])
    const bars=new Strokes()
    for(let j=0;j<6;j++){
      const s=j%2?-1:1,y=j*lift
      const tone=s<0?amber:mint
      b.box(3.971,.277,4.83,rubber,[-s*6.871,y+.071,.89])
      b.box(3.719,.179,4.811,ink,[s*6.871,y+.071,.89])
      b.box(1.971,2.87,.171,rust,[-s*6.91,y+1.49,-1.39])
      b.ball(.119,amber,[-s*7.53,y+1.371,-1.28],1,7)
      l.box(.751,.171,.331,tone,[-s*6.73,y+2.51,-1.29])
      pane(b,l,s*6.73,y+1.731,-1.391,2.471,1.79,rubber,tone,true,.73)
      if(j===5)continue
      for(let k=0;k<17;k++){
        const a=k/17,p=x*s*(2*a-1),h=y+a*lift
        b.box(.631,.263,3.973,rubber,[p,h,1.13])
        l.box(.613,.071,.113,tone,[p,h+.093,3.151],undefined,.71)
        bars.line([p,h,3.117],[p,h+1.261,3.117],.067)
      }
      rod(b,[-s*x,y+1.26,3.117],[s*x,y+lift+1.26,3.117],.089,rust)
    }
    bars.merge(b,ink)
    for(const s of [-1,1])b.box(.331,21.717,5.31,rubber,[s*8.97,9.931,.713])
    b.box(18.93,.531,6.91,rubber,[0,21.131,0])
    for(let j=0;j<5;j++){
      const h=j*lift+.33
      wire(b,[-8.71,h,3.317],[-4.931,h+2.71,3.317],.061,ink,.617)
    }
  },{far:177,pigment:pigment(w,'stone'),emission:w.lens(light)})
  for(const s of [-1,1])w.piece(s<0?'Outbound lamp':'Returning lamp',pins,(b,l)=>{
    l.cyl(.419,.51,1.171,s<0?amber:mint,[0,.591,0],undefined,9,2.193)
    for(const h of [.137,1.131])b.cyl(.59,.59,.169,ink,[0,h,0],undefined,11)
    for(let j=0;j<4;j++){
      const a=tau*j/4
      b.box(.063,1.199,.063,ink,[.473*Math.cos(a),.57,.473*Math.sin(a)])
    }
    b.torus(.393,.061,rust,[0,1.317,0])
  },{far:171,margin:17,motion:(w,o,f)=>{
    const t=5*(s<0?1-climb(w):climb(w)),j=Math.min(4,Math.floor(t))
    o.position.set((j%2?-x:x)*((t-j)*2-1),.39+t*lift+.117*Math.cos(f+w.t*2.17),s<0?.337:1.917)
    o.rotation.z=.131*Math.sin(t*8.13+w.t*1.131)
  }})
}

function courtyard(w:World){
  const pins=interludes(w,p=>[9.949+.137*Math.cos(p.phase),p.sign*(1.121+1.971*Math.sin(p.phase)),.218*Math.cos(p.phase)])
  const axle=3.841,length=2.32,bar=4.071
  const light=w.lens(w=>.41+.173*amberTime(w))
  w.piece('Climbing frame',pins,(b,l)=>{
    const supports=[-2.37,2.21,3.31]
    for(const x of supports){
      const foot=x+Math.sign(x)*.24
      for(const s of [-1,1]){
        twig(b,mint,[foot,-.093,1.181*s],[x,bar,0],.089,.091,8,1.73)
        b.cyl(.137,.18,.29,rust,[foot,.089,1.173*s],undefined,8)
        b.ball(.33,0xc6d7e1,[foot,.057,1.177*s],[1.31,.31,.967],6,1.67)
        // The paint has worn through where feet reach the low rails.
        for(const t of [.15,.29,.321]){
          const leg=(v:number):V=>[foot+(x-foot)*v,-.093+(bar+.093)*v,(1-v)*1.181*s]
          twig(b,t===.29?rust:amber,leg(t),leg(t+.023),.097,.097,7,1.21)
        }
      }
      b.ball(.166,rust,[x,bar,0],1,7)
    }
    for(let i=0;i<7;i++){
      const t=.14+.109*i,y=-.093+(bar+.093)*t,z=(1-t)*1.181
      const bias=.24*(1-t)
      twig(b,i%2?amber:rust,[2.21+bias,y,z],[3.31+bias,y,z],.066,.066,7,2.1)
    }
    twig(b,mint,[-2.57,bar,0],[3.51,bar,0],.119,.119,9,1.67)
    stem(l,chalk,t=>[-2.437+5.82*t,bar+.112+.012*Math.sin(t*27),.014],t=>.021+.047*Math.sin(t*Math.PI),17,6)
    b.cyl(.081,.081,.717,ink,[0,axle,0],up,9)
    for(const s of [-1,1]){
      b.box(.123,.331,.113,rust,[0,axle+.142,s*.151])
      l.cyl(.089,.089,.033,amber,[0,axle,s*.347],up,8)
    }
  },{cast:false,emission:light})

  // A tyre has appreciable mass away from its centre. Include the
  // inertia of the annulus in the pendulum's natural period.
  const radial=.639,section=.212
  const rate=Math.sqrt(9.81*length/(length*length+radial*radial+section*section))
  w.piece('Courtyard tyre',pins,(b,l)=>{
    surface(b,rubber,26,10,(u,v)=>{
      const r=radial+section*Math.cos(tau*v)
      return [r*Math.cos(tau*u),-length+r*Math.sin(tau*u),.237*Math.sin(tau*v)]
    })
    const tread=new Strokes()
    for(let j=0;j<23;j++){
      const a=j*tau/23,c=Math.cos(a),s=Math.sin(a)
      const apex:V=[.862*c,-length+.862*s,0]
      for(const z of [-.137,.137]){
        const edge:V=[.81*Math.cos(a-.071),-length+.81*Math.sin(a-.071),z]
        tread.band(apex,edge,[-.057*s,.057*c,0],.79)
      }
    }
    tread.merge(b,ink)
    for(const s of [-1,1]){
      const z=s*.292
      hoop(b,rust,0,0,z,.089,.089,.033,0,tau,1.97,10)
      twig(l,0xb1c3cd,[0,-.081,z],[0,-length+radial,z],.031,.031,6,.81)
      hoop(b,chalk,0,-length,s*.229,.633,.633,.052,0,tau,1.79,23)
      hoop(l,mint,0,-length,s*.231,.555,.555,.027,1.719,4.317,.81,22)
      for(const y of [-.211,-length+.767])b.cyl(.056,.052,.179,amber,[0,y,z],undefined,7,1.67)
    }
    b.cyl(.089,.089,.657,rust,[0,-length+radial,0],up,7,1.53)
    stem(l,chalk,t=>{
      const a=.701+t*1.709,r=.863+.017*Math.sin(t*27)
      return [r*Math.cos(a),-length+r*Math.sin(a),.041]
    },t=>.023+.057*Math.sin(Math.PI*t),15,6)
  },{cast:false,emission:light,motion:(w,o,f)=>{
    const amplitude=w.reduced?0:.204+.068*climb(w)+.067*Math.sin(.438*w.t+f)
    o.position.y=axle
    o.rotation.z=amplitude*Math.sin(rate*w.t+f)
  }})
}

export const rubberSwan:Place={
  number:64,id:'lestnichnaya',name:'The Rubber Swan',accent:'#82ffd0',duration:187.687,
  description:'Two travelling lamps pass on the stairs above a swan cut from an old tyre.',
  setting:{
    light:[[0x0c2132,0x2d5971,0x355065,0x76f3d7,.93,.123],[0x301b42,0xb25f41,0x754a49,0xffb75b,.79,.211],
      [0x292d62,0xf9a77e,0x806a7e,0xfab391,.573,.163]],ground:['yard',0x3c3b48,0x484953],horizon:['city',0x23324b,0x43596b],
    sky:'crescent',air:'snow',lamps:'mast',haze:3.917,overcast:.451,bearing:.641,wet:.69,changes:[.161,.301,.631,.741],
  },
  *build(w){
    const sites=w.row(p=>p.feature()&&p.at(28.31,p.sign*9.91,1,-.173,p.outer?.239:-.239))
    w.assembly(sites,171)
    landing(w,sites)
    swan(w,w.offset(sites,6.79,0,10.731,1.37,-.371))
    w.glow(w.offset(sites,1.719,9.19,7.31),mint,19.371,w=>1.73-.917*amberTime(w))
    w.glow(w.offset(sites,5.917,6.11,14.71),amber,13.811,w=>1.631*amberTime(w))
    yield
    apartments(w,w.row((p,r)=>!p.feature()&&p.at(21.379,p.sign*7.11,r.range(.831,1.19),-.37)),
      {wall:0x606570,band:ink,pane:amber,bright:.417,bays:6,floors:6,balconies:true,snow:true,power:w=>.49+.93*amberTime(w)})
    courtyard(w)
    conifers(w,belt(w,2,46.97,5.371),[0x133b41,0x205053,0x367161],undefined,21.17)
    w.play(w=>{w.brush.sparks.value=.079+.79*w.cue(117.91,125.49)})
  },
}
