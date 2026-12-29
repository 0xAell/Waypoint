import {halos} from '../air'
import {pane} from '../buildings'
import {banks,orchard} from '../flora'
import {hoop,rod,stem,triangle,twig,wire} from '../forms'
import {mist} from '../mist'
import {pigment} from '../pigment'
import {beam} from '../shore'
import {wheel} from '../wheels'
import type {Pin,Place,World} from '../world'

const iron=0x242b40,steel=0x738696,white=0xcfdce7,teal=0x317b82,vermillion=0xbf4f38,dim=0x384760
const bronze=0xa47647,cream=0xffedbe,honey=0xffbd5b
const stop=(w:World)=>w.cue(62.91,64.73)*(1-w.cue(79.17,82.31))
const glow=(w:World)=>.231+.391*w.cue(43.91,50.47)*(1-w.cue(51.31,54.17))+.939*w.cue(64.71,68.17)
const drift=(w:World)=>.117+.891*w.cue(68.13,71.31)
const lamp=(w:World)=>glow(w)+.139*w.strength

function trolley(w:World,pins:Pin[]){
  w.assembly(pins,147)
  w.piece('The last trolleybus',pins,(b,l)=>{
    b.box(13.739,1.871,2.939,teal,[0,1.43,0])
    b.box(13.817,.371,2.977,cream,[0,1.939,0])
    b.box(13.417,1.431,2.613,iron,[0,2.811,0])
    b.box(13.913,.279,2.973,teal,[0,3.539,0])
    b.box(13.817,.127,2.937,white,[0,3.729,0])
    b.box(5.391,.41,2.19,iron,[-.79,3.807,0])
    for(const s of [-1,1]){
      const z=s*1.423
      for(const x of [-4.371,4.171])wheel(b,x,.621,z,.617,s)
      b.box(13.91,.219,.137,vermillion,[0,1.63,z])
      for(let j=0;j<8;j++){
        const x=-5.813+j*1.651
        b.box(.153,1.519,.179,iron,[x-.799,2.731,z])
        l.box(1.511,1.219,.081,honey,[x,2.717,z],undefined,1.71)
        for(let k=0;k<3;k++){
          const xx=x+(k-1)*.477,y=2.413+.131*Math.sin(2*j+4.71*k)
          b.ball(.193,iron,[xx,y+.261,z+s*.061],[.839,1.139,.339],7)
          b.ball(.31,iron,[xx,y-.163,z+s*.061],[.813,1.093,.317],7)
        }
      }
      const x=6.79*s
      b.box(.17,1.237,2.671,dim,[x,2.763,0])
      b.box(.291,.219,2.917,iron,[x,.713,0])
      b.box(.193,.073,2.71,white,[x,1.619,0])
      for(const u of [-1,1])l.ball(.237,s>0?cream:vermillion,[x+s*.117,1.21,u*.931],[.61,1,1],9,2.517)
      b.box(.17,1.331,.103,iron,[x+s*.113,2.731,0])
      rod(b,[2.319,3.931,.49*s],[-5.71,6.917,.49*s],.091,steel,7)
      b.cyl(.091,.091,.391,bronze,[-5.71,6.917,.49*s],undefined,7)
    }
    b.box(1.839,2.881,.173,iron,[-.03,2.011,1.671])
    l.box(1.671,2.713,.139,honey,[-.03,2.011,1.773])
    for(const s of [-1,1]){
      b.box(.117,2.571,.117,bronze,[.547*s,2.019,1.853])
      b.box(.371,1.051,.053,iron,[.683*s,1.419,1.863])
    }
    b.box(1.647,.137,.073,teal,[0,2.961,1.863])
    b.box(.319,1.271,.073,dim,[-.211,1.531,1.863])
    b.ball(.231,iron,[-.211,2.251,1.863],[.831,1,.093],7)
    b.box(.611,.597,.079,iron,[-.211,1.817,1.863])
    for(let j=0;j<3;j++)b.box(1.77,.197,.719,dim,[0,.191+j*.221,2.13-j*.137])
  },{far:143,pigment:pigment(w,'foil'),emission:w.lens(w=>.491+.391*stop(w))})
  for(const s of [-1,1])w.piece('Sliding entrance '+s,pins,(b,l)=>{
    b.box(.89,2.837,.139,teal,[.449*s,0,0])
    b.box(.731,1.417,.191,dim,[.451*s,.473,0])
    l.box(.593,1.29,.217,honey,[.451*s,.473,0])
    b.box(.917,.137,.191,cream,[.449*s,-.53,0])
  },{far:123,emission:w.lens(w=>.53+.417*stop(w)),motion:(w,o)=>{
    o.position.set(s*.911*stop(w),1.997,1.937)
  }})
  w.piece('Contact wires',pins,b=>{
    for(const s of [-1,1]){
      twig(b,iron,[s*11.71,-.391,-2.73],[s*11.71,7.73,-2.73],.153,.117,7)
      rod(b,[s*11.71,7.439,-2.73],[s*11.71,7.439,.91],.071,iron)
      wire(b,[-11.71,7.439,.49*s],[11.71,7.439,.49*s],.039,iron,.677,21)
    }
  },{far:153})
}

function corner(w:World,base:Pin[]){
  w.piece('A lamp on the corner',base,(b,l)=>{
    b.cyl(.671,1.031,4.391,iron,[6.37,1.79,0],undefined,9)
    twig(b,iron,[6.37,3.31,0],[6.37,18.71,0],.531,.219,11)
    for(const y of [3.91,4.37,12.73,17.39])b.cyl(.571,.617,.191,bronze,[6.37,y,0],undefined,9)
    stem(b,iron,t=>[6.37*(1-t),16.717+2.571*Math.sin(Math.PI*t),0],.157,23)
    stem(b,iron,t=>[6.37*(1-t),12.71+3.919*t+.913*Math.sin(Math.PI*t),0],.117,17)
    hoop(b,bronze,3.171,17.319,0,.973,.973,.119)
    b.box(2.71,.371,2.71,iron,[0,16.319,0])
    b.box(2.71,.317,2.71,iron,[0,13.671,0])
    l.box(2.117,2.391,2.117,honey,[0,14.971,0],undefined,1.93)
    l.box(1.739,.237,1.739,cream,[0,13.471,0],undefined,1.93)
    for(const x of [-1.13,1.13])for(const z of [-1.13,1.13])rod(b,[x,13.57,z],[x,16.29,z],.101,iron)
  },{far:193,emission:w.lens(lamp),pigment:pigment(w,'foil')})
  const lamp0=w.offset(base,0,13.319,0)
  beam(w,lamp0,honey,13.371,6.919,(_w,o)=>{o.rotation.x=Math.PI/2},w=>.237*glow(w))
  w.glow(w.offset(base,0,9.173,1.73),honey,18.937,w=>4.137*lamp(w))
  halos(w,w.offset(base,0,14.973,1.17),honey,13.71,13.71,.57,lamp)
  const n=173
  w.piece('Snow in the lamplight',base.flatMap(p=>Array(n).fill(p)),(_,l)=>{
    l.ball(.071,cream,[0,0,0],[1.19,1,.839],4,1.93)
  },{far:113,cast:false,reflect:false,emission:w.lens(lamp),motion:(w,o,f,i)=>{
    const j=i%n,a=2.39996*j+f+.391*w.t
    const h=(.719*j+w.t*(.079+.033*Math.cos(37.11*j)))%1
    const r=Math.sqrt(.547+.44*Math.sin(7.171*j))*(.13+h*6.319)
    o.position.set(r*Math.cos(a),13.31*(1-h),r*Math.sin(a))
    o.scale.setScalar(drift(w)*Math.min(1,h*7,(1-h)*9)*(.71+.29*Math.sin(21.31*j)))
  }})
}

function colonnade(w:World,pins:Pin[]){
  w.piece('Winter colonnade',pins,(b,l)=>{
    b.box(29.71,15.71,12.37,dim,[0,7.21,-.617])
    b.box(30.83,.619,15.31,white,[0,15.13,.591])
    triangle(b,teal,[-15.39,15.317,8.231],[15.39,15.317,8.231],[0,19.931,8.231])
    for(const s of [-1,1])rod(b,[15.39*s,15.317,8.231],[0,19.931,8.231],.231,white)
    for(let j=0;j<9;j++){
      const x=(j-4)*3.391
      b.cyl(.417,.571,15.13,0x80869b,[x,7.31,7.711],undefined,9)
      for(const y of [2.73,7.139,11.11])pane(b,l,x+1.071,y,5.619,1.67,2.231,iron,j%3?cream:teal,j%5>1)
      b.cyl(.731,.719,.631,white,[x,14.37,7.711],undefined,9)
    }
  },{far:219,pigment:pigment(w,'stone'),emission:w.lens(w=>.31+.391*glow(w))})
}

export const cornerLamp:Place={
  number:86,id:'joker-james-opyat-i-opyat',name:'The Corner Lamp',accent:'#ffd184',duration:141.975,
  description:'Snow spirals into the pool of light where a crowded trolleybus opens its doors by a colonnade.',
  setting:{
    light:[[0x15162d,0x3d435b,0x242c41,0x9f95a3,.931,.117],[0x231a30,0x74494d,0x563849,0xf7a769,.921,.139],
      [0x112039,0x576071,0x343c58,0x8a9dc7,.943,.159]],ground:['snow',0x4b5b76,0x9ba8ba],horizon:['city',0x23324b,0x52546a],
    sky:'moon',air:'snow',lamps:'gas',wet:.631,haze:5.31,bearing:1.217,overcast:.617,changes:[.237,.391,.443,.571],
  },
  *build(w){
    const base=w.row(p=>p.feature()&&p.at(27.173,p.sign*12.13,1,-.217,p.outer?.071:-.071))
    corner(w,base)
    trolley(w,w.offset(base,-4.713,0,-5.719,1.31,.173))
    yield
    colonnade(w,w.row((p,r)=>p.at(p.feature()?53.71:32.37,p.sign*6.417,r.range(.861,1.13),-.691)))
    orchard(w,w.row((p,r)=>p.at(25.39,-p.sign*18.173,r.range(1.13,1.513),-.319)),iron,[],undefined,true)
    w.piece('Snow-covered kerbs',banks(w,3),b=>b.ball(.49,white,[0,-.239,0],[3.37,1,1.71],7),{far:109})
    mist(w,0xa498a9,.311,w=>.491+.61*(1-stop(w)))
    w.play(w=>{w.brush.sparks.value=.391+.519*drift(w)})
  },
}
