import {apartments,pane} from '../buildings'
import {flock} from '../flight'
import {banks,leaves,orchard} from '../flora'
import {hoop,ring,stem,twig,wire} from '../forms'
import {pigment} from '../pigment'
import {saloon} from '../wheels'
import {type Motion,type Pin,type Place,type V,type World} from '../world'

const brick=0x9c554e,plum=0x4f3754,navy=0x242440,sun=0xffb634,honey=0xf48537,leaf=0xf3bc36
const mint=0x9df4db,wood=0x622f31,cream=0xffdf9d
const chorus=(w:World)=>w.cue(51.71,92.91)*(1-w.cue(131.19,135.61))+w.cue(143.09,177.13)
const power=(w:World)=>.71+.517*chorus(w)+.261*w.strength
const tints=[sun,mint,0xff7361]

function court(w:World,base:Pin[]){
  const blocks=[-1,1].flatMap(s=>w.offset(base,s*10.93,0,-5.73,1,-s*.271))
  const panes:Pin[][]=[[],[],[]]
  const order:{k:number,x:number,y:number,z:number,yaw:number}[][]=[[],[],[]]
  for(const i of blocks.keys())for(let floor=0;floor<6;floor++)for(let col=0;col<3;col++){
    const n=floor*6+(i<base.length?col:3+col)
    const channel=+(i<base.length
      ?['012','120','200','102','021','210']
      :['102','210','012','020','201','102'])[floor][col]
    const s=i<base.length?-1:1,yaw=-s*.271,dx=(col-1)*3.391
    panes[channel].push(base[i%base.length])
    order[channel].push({k:n*17%36,y:5.49+3.219*floor,yaw,
      x:s*10.93+dx*Math.cos(yaw)+.092*Math.sin(yaw),
      z:-5.73-dx*Math.sin(yaw)+.092*Math.cos(yaw)})
  }
  w.piece('Two apartment blocks',blocks,(b,l)=>{
    b.box(11.371,23.391,11.19,brick,[0,10.919,-5.641])
    b.box(11.939,.531,11.817,navy,[0,22.417,-5.571])
    b.box(11.117,3.79,1.417,plum,[0,1.617,-.371])
    for(const s of [-1,1]){
      twig(b,plum,[s*5.297,0,.173],[s*5.297,22.617,.173],.119,.137,6)
      b.box(.193,3.17,.519,wood,[s*1.217,23.131,-.37])
    }
    for(let j=0;j<6;j++){
      const y=5.49+3.219*j
      b.box(11.671,.191,.709,plum,[0,y-1.617,.091])
      for(let i=-1;i<=1;i++)pane(b,l,i*3.391,y,0,2.13,1.979,plum,navy,false)
      for(const s of [-1,1]){
        for(let i=0;i<3;i++){
          const x=s*5.713,z=-1.917-i*3.619
          b.box(.19,1.83,1.931,navy,[x,y,z])
          b.box(.239,1.93,.131,plum,[x,y,z])
        }
      }
    }
    b.box(2.131,3.173,.237,navy,[0,1.391,.473])
    b.box(3.517,.237,1.67,wood,[0,3.137,1.119])
    for(const s of [-1,1])l.box(.179,2.391,.191,cream,[s*.731,1.51,.591])
    for(let j=0;j<7;j++)b.box(2.137,.091,.117,plum,[-1.217,23.31+j*.219,-.37])
  },{far:224,pigment:pigment(w,'stone')})
  w.piece('Telephone wires',base,b=>{
    for(let j=0;j<3;j++){
      const h=24.517-j*.491
      wire(b,[-9.857,h,-6.411],[9.857,h,-6.411],.047,navy,2.319+j*.137)
    }
  },{far:193})
  for(let j=0;j<3;j++){
    w.piece('Courtyard responses '+j,panes[j],(_,l)=>{
      l.box(2.077,1.937,.047,tints[j],[0,0,.017])
    },{far:174,emission:w.lens(power),motion:(w,o,_f,i)=>{
      const {k,x,y,z,yaw}=order[j][i],t=51.91+k*1.079,u=143.17+k*1.017
      const q=w.cue(t,t+.79)*(1-w.cue(131.71,135.57))+w.cue(u,u+.71)
      o.position.set(x,y,z)
      o.rotation.y=yaw
      o.scale.set(1,q,1)
    }})
  }
  w.glow(w.offset(blocks,0,9.73,5.137),sun,17.91,w=>.393+2.71*chorus(w))
}

const travel=(w:World)=>-5.371+6.173*w.cue(37.39,68.17)+4.991*w.cue(102.73,139.71)
function snail(w:World,plots:Pin[]){
  const base=w.offset(plots,0,1.419,4.93)
  const move=(side:number):Motion=>(w,o)=>{
    o.position.x=travel(w)
    if(side){
      o.position.set(o.position.x+3.07,1.79,.41*side)
      o.rotation.set(side*.319,.117*side,-.291-.179*side+.17*Math.sin(w.t*1.73+side))
    }
  }
  w.piece('The rescued snail',base,(b,l)=>{
    b.ball(1,0x7bb78d,[0,.517,0],[3.79,.571,1.121],17)
    b.ball(1,0xb5ce7f,[2.817,1.31,0],[.93,1.113,.911],15)
    for(const s of [-1,1]){
      const tip:V=[4.31,1.479,.93*s]
      twig(b,0x7bb78d,[3.131,1.13,s*.517],tip,.137,.079,7)
      b.ball(.119,0x7bb78d,tip,1,7)
    }
    b.ball(2.311,wood,[-.671,2.739,0],[1,1,.731],21)
    for(const s of [-1,1]){
      const curl=(t:number):V=>{
        const r=.127+t*2.13,a=13.717*t
        return [-.671+r*Math.cos(a),2.739+r*Math.sin(a),s*1.71*Math.sqrt(1-(r/2.371)**2)]
      }
      stem(b,honey,curl,t=>.113+.57*t,77,9,1.37)
      stem(l,sun,t=>{const [x,y,z]=curl(t);return [x,y,z+s*(.107+.57*t)]},.061,77,5)
    }
    hoop(b,cream,-.671,2.739,0,2.339,2.339,.131)
  },{far:149,pigment:pigment(w,'foil'),emission:w.lens(power),motion:move(0)})
  for(const s of [-1,1])w.piece('Feeler '+s,base,(b,l)=>{
    twig(b,0x87bd89,[0,0,0],[0,1.971,0],.157,.093,7)
    b.ball(.29,navy,[0,1.971,0],1,11)
    l.ball(.087,cream,[.131,2.09,.211],1,7)
  },{far:149,motion:move(s)})
  w.piece('Silver trail',base,(_,l)=>{
    l.box(1,.091,1.273,mint,[.5,0,0])
  },{far:149,emission:w.lens(w=>.31+.19*chorus(w)),motion:(w,o)=>{
    o.position.x=-7.739
    o.scale.x=travel(w)-o.position.x
  }})
  w.piece('Rain on the terrace',plots,(b,l)=>{
    b.box(25.39,1.73,6.71,plum,[0,.39,4.93])
    for(let j=0;j<19;j++)for(let i=0;i<5;i++){
      b.box(1.29,.173,1.289,(j+i)%2?0x5e4b5d:0x845966,[(j-9)*1.331,1.331,4.93+(i-2)*1.331])
    }
    l.box(24.937,.093,.113,honey,[0,1.117,8.271])
  },{far:161,pigment:pigment(w,'foil')})
  w.piece('Paper cup and bent straw',w.offset(base,-9.371,0,.17),(b,l)=>{
    b.cyl(1.317,1.019,3.13,0xcf3736,[0,1.557,0],undefined,17)
    b.cyl(1.413,1.417,.173,cream,[0,3.11,0],undefined,17)
    ring(l,cream,0,1.871,0,1.219,1.219,.079)
    twig(b,cream,[0,3.1,0],[.173,4.131,0],.137,.137)
    twig(b,cream,[.173,4.131,0],[1.091,4.739,0],.137,.137)
  },{far:149,motion:(w,o)=>{o.scale.setScalar(w.cue(29.13,31.917))}})
  w.glow(w.offset(base,0,6.13,6.19),cream,17.3,w=>2.31*power(w))
}

export const neighbours:Place={
  number:80,id:'kogda-ya-kriknula',name:'Thirty-Six Neighbours',accent:'#ffc95b',duration:186,
  description:'Thirty-six dark windows answer one another above a snail making its way across the wet tiles.',
  setting:{
    light:[[0x51324b,0xe38a4d,0x92575c,0xffaf51,.58,.127],[0x131637,0x774050,0x3c3550,0xff9a48,.931,.117],
      [0x23254f,0xb6615f,0x8f5762,0xffb453,.783,.161]],ground:['paving',0x342940,0x83444e],horizon:['city',0x222344,0x985853],
    sky:'sun',air:'rain',lamps:'boulevard',haze:3.717,wet:.951,bearing:1.017,overcast:.319,changes:[.19,.341,.731,.923],
  },
  *build(w){
    const plots=w.grade(w.row(p=>p.feature()&&p.at(31.17,p.sign*10.971,1,-.17,p.outer?.071:-.071)))
    w.assembly(plots,163)
    court(w,plots)
    snail(w,plots)
    yield
    const other=w.row((p,r)=>!p.feature()&&p.at(37.91,p.sign*9.73,r.range(.81,1.17),-.71))
    apartments(w,other,{wall:brick,band:plum,pane:cream,bays:5,floors:6,bright:.43,balconies:true,power:chorus})
    w.piece('Old saloons',w.offset(other,0,0,18.13,1.37,.39),(b,l)=>saloon(b,l,0x339697),
      {far:127,emission:w.lens(w=>.13+.937*w.arc(.551,.571,.69,.729))})
    orchard(w,w.row((p,r)=>p.at(19.73,-p.sign*17.93,r.range(1.239,2.17),-.47)),wood,[sun,leaf,honey])
    leaves(w,banks(w,3),[sun,honey,leaf])
    flock(w,w.offset(plots,0,14.73,5.17),{body:navy,wing:navy,tip:plum,size:1.27,count:7,speed:.31,forked:true,
      show:w=>w.cue(103.671,107.63)*(1-w.cue(131.67,135.53))})
    w.play(w=>{w.brush.sparks.value=.21+.71*chorus(w)})
  },
}
