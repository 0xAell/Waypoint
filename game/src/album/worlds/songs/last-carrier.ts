import {halos} from '../air'
import {falcon} from '../falcon'
import {hoop,rod,Strokes,twig,wire} from '../forms'
import {towers} from '../metro'
import {beam} from '../shore'
import {tau,turn,type Pin,type Place,type World} from '../world'

const red=0xf92d3f,steel=0x736b72,chalk=0xd0d7dc,ink=0x161729,bronze=0xc57843,night=0x21172a
const power=(w:World)=>.247+1.173*(1-w.cue(108.67,114.11))+.941*w.cue(159.37,167.39)-.741*w.cue(312.711,337.191)
const burn=(w:World)=>w.cue(154.69,164.93)*(1-w.cue(185.17,209.67))
const open=(w:World)=>w.cue(144.61,157.13)*(1-w.cue(277.39,294.21))
const loose=(w:World)=>w.cue(162.37,176.93)*(1-w.cue(261.39,271.37))

function mast(w:World,p:Pin[]){
  w.piece('Transmitter pylons',p,(b,l)=>{
    for(const s of [-1,1]){
      const x=s*11.39
      for(const a of [-1,1])for(const d of [-1,1]){
        const k=x+a*2.97,z=d*3.17
        twig(b,steel,[k,-.37,z],[x+a*.71,28.31,d*.71],.431,.113,6)
      }
      const braces=new Strokes()
      for(let j=0;j<7;j++){
        const y=.17+3.971*j
        const w=3.11-.33*j
        for(const d of [-1,1]){
          braces.line([x+d*w,y,w],[x-d*(w-.33),y+3.97,w-.33],.157)
          braces.line([x+d*w,y,w],[x+d*(w-.33),y+3.97,-w+.33],.157)
        }
        b.box(w*2.16,.497,w*2.16,j%2?red:ink,[x,y,0])
        l.box(w*2.171,.089,w*2.171,red,[x,y-.081,0],undefined,1.171)
      }
      braces.merge(b,steel)
      for(let i=0;i<3;i++)b.box(.19,5.631,.31,chalk,[x+(i-1)*.73,29.371,0])
      l.ball(.31,red,[x,32.17,0],1,9,3.471)
      for(let i=0;i<4;i++)wire(b,[x,27.671-i*2.183,.71],[x*.619,21.671,-2.41+i*1.77],.093,ink,.731)
      b.box(6.97,2.71,5.631,ink,[x*.873,1.13,0])
    }
    b.box(23.39,1.117,5.41,night,[0,21.67,-.079])
    for(let j=0;j<21;j++)l.box(.681,.441,.17,j%4?red:chalk,[j*1.067-10.67,21.737,2.681],undefined,1.319)
    for(let j=0;j<3;j++)wire(b,[-11.29,30.913,j*.391],[11.29,30.913,j*.391],.079,ink,5.61+j*1.113)
  },{far:231,cast:false,emission:w.lens(power)})
}

function cage(w:World,pins:Pin[]){
  w.piece('Openwork carrier cage',pins,(b,l)=>{
    for(const s of [-1,1]){
      const x=6.817*s
      b.box(14.891,.937,8.61,ink,[0,10.49+s*6.141,0])
      l.box(14.951,.183,8.649,red,[0,10.49+s*6.141,0],undefined,2.37)
      for(let i=0;i<5;i++)b.cyl(.137,.137,11.931,steel,[x,10.471,i*1.93-3.87],undefined,7)
      for(let i=0;i<7;i++)hoop(b,bronze,x,17.21+i*.619,0,.341,.531,.101,0,tau,1,11)
      rod(b,[0,6.691,1.43],[s*6.99,6.691,1.43],.179,bronze)
      rod(b,[0,6.691,1.43],[s*4.17,4.69,1.43],.143,steel)
    }
    for(let i=0;i<11;i++)b.cyl(.117,.117,11.73,steel,[(i-5)*1.19,10.39,-3.93],undefined,6)
    hoop(l,red,0,10.739,-4.011,5.17,5.17,.119,0,tau,1.941)
    for(let j=0;j<7;j++)l.box(.141,4.79,.171,red,[j*.539-1.61,10.39,-3.94],undefined,.561)
  },{far:177,emission:w.lens(power)})
  for(const s of [-1,1])w.piece('Carrier doors '+s,w.offset(pins,6.83*s,10.47,4.17),b=>{
    for(const x of [.11,1.31,5.717,6.781])b.box(.231,11.51,.297,steel,[-s*x,0,0])
    for(const y of [4.69,-4.69])b.box(6.71,.231,.23,bronze,[-s*3.391,y,0])
    b.box(.731,1.173,.31,ink,[-6.441*s,-3.831,.13])
    b.ball(.179,bronze,[-6.357*s,-3.846,.291],1,7)
  },{far:167,margin:10,motion:(w,o)=>{o.rotation.y=1.391*s*open(w)}})
  const anchor=w.offset(pins,0,8.521,1.471,1.791)
  falcon(w,anchor,{back:ink,breast:chalk,claw:bronze,eye:red,power,
    travel:(w,o,f)=>{
      const k=loose(w)
      o.position.set(k*4.91*Math.sin(.27*w.t+f),k*(2.71+1.11*Math.sin(.379*w.t+f)),4.91*k)
      o.rotation.set(-.117*k,k*.613*Math.cos(.27*w.t+f),.143*k*Math.sin(.431*w.t),'YXZ')
    },
    wing:(w,f)=>-.679+.37*loose(w)+(.17+.743*loose(w))*Math.sin(2.171*w.t+f),
  })
  halos(w,w.offset(pins,0,10.37,-1.991),red,18.419,16.711,.39,power)
  w.glow(w.offset(pins,0,12.93,-2.41),red,15.71,w=>2.71*power(w))
}

export const lastCarrier:Place={
  number:28,id:'phantom-liberty',name:'Last Carrier',accent:'#ff6071',duration:348.044,
  description:'The radio masts go dark, then a bronze falcon slips its cage until the red searchlights turn it back.',
  setting:{
    light:[[0x150e1d,0xbd2134,0x712b42,0xff6d41,.79,.219],[0x23142f,0xf04d27,0x93262a,0xff9739,.593,.381],
      [0x060d17,0x1a3047,0x273347,0x479abe,.981,.219]],ground:['yard',0x241c2a,0x484251],horizon:['works',0x231b21,0x61263a],
    air:'ash',sky:'eclipse',lamps:'mast',wet:.873,haze:4.373,bearing:1.117,changes:[.376,.479,.539,.83],
  },
  *build(w){
    w.clouds(w=>.31+.61*w.arc(.294,.331,.429,.493))
    w.play(w=>{w.brush.sparks.value=.29+1.71*burn(w);w.site.light.intensity*=.23+.581*power(w)})
    const yard=w.row(p=>p.feature()&&p.at(31.61,p.sign*11.73,1,-.197,p.outer?.131:-.131))
    mast(w,yard)
    cage(w,yard)
    yield
    for(const s of [-1,1])beam(w,w.offset(yard,s*10.391,19.39,2.71),red,29.47,3.97,
      (w,o,f)=>{o.rotation.set(.129+.157*Math.sin(f+.331*w.t),-.671*s+.37*Math.cos(.219*w.t),0,'YXZ')},
      w=>.064*power(w)+.37*w.arc(.691,.746,.809,.891))
    const feed=w.row(p=>p.at(12.391,-p.sign*11.97,1,-.31))
    w.piece('Steel ducts',feed,(b,l)=>{
      for(const x of [-9.71,9.71]){
        b.box(2.371,3.19,3.17,ink,[x,1.33,0],turn(.111))
        for(let j=0;j<5;j++)l.box(1.41,.114,.063,red,[x,1.319+j*.231,1.71])
      }
      for(let i=0;i<3;i++)rod(b,[-9.93,1.239+i*.591,0],[9.93,1.239+i*.591,0],.251,steel)
    },{far:119,emission:w.lens(power)})
    towers(w,w.row((p,r)=>p.at(p.feature()?53:31,0,[1.51,r.range(.27,.79),1],-.817)),
      {shell:ink,line:red,edge:steel,light:chalk,sky:0x6b2837,power})
  }
}
