import * as T from 'three'
import type {Builder} from '../core/builder'
import {Rng} from '../core/math'
import {curve} from '../inside/art'
import {tailor} from '../inside/tailoring'
import {PI,brass,cream,gold,ink,linen,paper,rod,sides,walnut,wood} from './joinery'
import type {Article} from './objects'

const sienna='#b07142',ochre='#b09559'

function leaf(b:Builder,x:number,y:number,z:number,a:number,size:number,ink:string){
  const p=new T.Shape()
  p.moveTo(0,0)
  p.quadraticCurveTo(-.033*size,.027*size,0,.069*size)
  p.quadraticCurveTo(.033*size,.021*size,0,0)
  b.extrude(p,.001,ink,[x,y,z],[.206,0,a],.0003,6)
  const h=.058*size
  rod(b,[x,y,z+.001],[x-Math.sin(a)*h,y+.978*Math.cos(a)*h,z+.205*Math.cos(a)*h+.001],.0007,'#9cad62')
}

export function apple(b:Builder):Article{
  const red='#ae3528'
  tailor(b,[[0,.024,.024],[.004,.028,.028],[.017,.035,.035],[.049,.042,.042],
    [.062,.041,.041],[.074,.033,.033],[.079,.022,.022],[.075,.009,.009],[.069,.001,.001]],red)
  curve(b,[[0,.07,0],[.003,.081,.001],[-.002,.093,.001]],.002,walnut)
  leaf(b,.001,.085,.001,-1.143,.66,'#55744a')
  const r=new Rng(19)
  for(let i=0;i<37;i++){
    const t=r.range(-.956,.863),y=r.range(.036,.067)
    b.ball(r.range(.00041,.00093),'#e6a45c',[.041*Math.sin(t),y,.041*Math.cos(t)],1,5)
  }
  return {grip:'cup',focus:[0,.05,0]}
}

export function bloom(b:Builder,rose:boolean):Article{
  const stem='#3f6143',r=new Rng(113)
  curve(b,[[.011,-.081,.007],[.004,.014,.009],[.018,.112,.009],[.012,.156,.006]],.004,stem,14)
  for(const s of sides)leaf(b,.014,.078+.026*s,.01,s*.904,rose?.918:1.159,stem)
  for(const s of sides)leaf(b,.013,.129,.004,s*1.227,.651,'#627a41')
  b.cyl(.019,.007,.023,stem,[.012,.147,.007],undefined,9)
  const palette=rose?['#f1d2a8','#efd7c3','#fff3dd','#dbb790']:['#de482f','#d23e33','#f36a44','#f18752']
  const n=rose?25:10
  for(let i=0;i<n;i++){
    const t=i/n,a=2.39996*i,radius=.005+t*.024
    const x=.012+Math.sin(a)*radius,z=.005+Math.cos(a)*radius
    const y=.173+(.5-t)*(rose?.031:.009)
    const open=rose?.39+t*.902:.211+t*.184
    b.add(new T.SphereGeometry(1,9,6),r.pick(palette),[x,y,z],[.114+Math.cos(a)*open,a,-Math.sin(a)*open],
      [rose?.009+t*.013:.014,.021+(rose?0:.013),.0049+t*.002])
  }
  return {grip:'loop',focus:[.013,.118,.006]}
}

export function bobbin(b:Builder,copper:boolean):Article{
  const h=copper?.069:.059,c=copper?'#b86c39':'#d6b683'
  b.cyl(.023,.023,.149,wood,[.004,.017,.009],undefined,22)
  b.cyl(.03,.03,h,c,[.004,.072,.009],undefined,22)
  for(const s of sides){
    b.cyl(.033,.033,.007,copper?walnut:ochre,[.004,.072+s*(h*.5+.004),.009],undefined,24)
    b.cyl(.022,.022,.009,wood,[.004,.072+s*(h*.5+.007),.009],undefined,22)
  }
  b.cyl(.009,.009,.009,ink,[.004,.072+h*.5+.0076,.009],undefined,14)
  const n=copper?31:19
  for(let j=0;j<n;j++){
    const y=.072+h*((j+.5)/n-.5)
    b.add(new T.TorusGeometry(.03,copper?.00112:.00171,4,21),j%3===0?c:copper?'#d58755':'#b89e6a',
      [.004,y,.009],[PI*.5+.013*Math.sin(.73*j),0,0])
  }
  curve(b,[[.013,.075,.037],[.048,.084,.015],[.082,.06,.009],[.067,.022,.016],[.105,-.004,.014]],copper?.001:.00179,c)
  return {grip:'loop',focus:[.025,.061,.01]}
}

function wrapper(b:Builder,h:number){
  tailor(b,[[0,.033,.024],[.011,.035,.025],[h-.034,.042,.029],[h,.049,.04]],'#bb884c',undefined,undefined,11)
  for(let j=0;j<11;j++){
    const a=2*PI*j/11
    b.box(.029,.02,.002,j%2?'#d6ad77':'#cc9d6b',[.049*Math.sin(a),h-.004,.04*Math.cos(a)],[0,a,.13*Math.sin(a)])
  }
  b.cyl(.043,.043,.019,paper,[0,.042,0],undefined,14)
  b.cyl(.0434,.0434,.004,brass,[0,.038,0],undefined,14)
}

export function loaf(b:Builder,roll:boolean):Article{
  if(roll){
    tailor(b,[[0,.023,.023],[.004,.034,.034],[.025,.044,.043],[.039,.043,.043],
      [.054,.032,.031],[.062,.018,.016],[.064,.001,.001]],'#cd8a3c')
    const r=new Rng(74)
    for(let i=0;i<81;i++){
      const angle=r.next()*PI*2,radius=.036*Math.sqrt(r.next())
      const y=.066-.017*(radius/.036)**2
      b.ball(.0014,ink,[radius*Math.sin(angle),y,radius*Math.cos(angle)],[.91,1.312,.63],5)
    }
    return {grip:'cup',focus:[0,.034,0]}
  }
  wrapper(b,.112)
  tailor(b,[[.07,.027,.024],[.175,.043,.038],[.196,.038,.034],[.207,.027,.026],[.214,.001,.001]],sienna)
  for(let i=0;i<4;i++){
    const y=.127+.017*i
    curve(b,[[-.029,y,.024],[0,y+.006,.036],[.03,y+.011,.026]],.0043,'#e6be7e',9)
    curve(b,[[-.029,y,.025],[0,y+.006,.039],[.03,y+.011,.026]],.0013,'#8a4521',9)
  }
  return {grip:'cup',focus:[0,.111,0]}
}

export function pastry(b:Builder):Article{
  const shape=new T.Shape()
  shape.moveTo(-.061,0);shape.lineTo(.061,0);shape.lineTo(-.029,.08);shape.closePath()
  b.extrude(shape,.021,'#ca803d',[0,.011,-.011],[0,0,0],.009,5)
  b.extrude(shape,.004,'#e1a455',[0,.011,.016],undefined,.003,5)
  for(let i=0;i<16;i++)b.box(.0018,.009,.002,'#af6531',[(i-7.5)*.0067,.013,.024],[0,0,-.07])
  for(let i=0;i<3;i++){
    const x=-.032+.016*i
    rod(b,[x,.037,.024],[x+.008,.048,.024],.0029,'#a4582a')
  }
  for(let i=0;i<6;i++){
    const x=-.046+i*.013
    curve(b,[[x,.017,.025],[x+.012,.028,.024],[x+.007,.033,.026]],.00141,'#f1ca8e',7)
  }
  b.box(.109,.006,.046,paper,[0,.003,0])
  for(const s of sides)b.box(.12,.017,.003,linen,[0,.009,.023*s],[.171*s,0,0])
  return {grip:'cup',focus:[0,.04,.01]}
}

export function coffee(b:Builder):Article{
  b.box(.097,.171,.057,'#b58a5a',[0,.086,0])
  b.box(.099,.033,.031,'#b18960',[0,.171,0])
  b.box(.101,.017,.038,'#987044',[0,.183,.001])
  b.box(.006,.167,.002,'#28538a',[.038,.087,.029])
  for(let i=0;i<21;i++)b.box(.0035,.0019,.002,'#85a3cd',[.038,.012+i*.007,.03])
  return {grip:'cup',focus:[0,.092,0],print:{x:-.004,y:.094,z:.0294,w:.068,h:.082}}
}

export function porcelain(b:Builder,plate:boolean):Article{
  const r=plate?.071:.036
  if(plate){
    const x=.049,y=.048
    b.lathe([[0,-.001],[.051,-.001],[.066,.002],[r,.006],[r,.008],[.063,.006],[.051,.002],[0,.002]],cream,[x,y,0],[PI*.5,0,0],34)
    for(const u of [.028,.067])b.add(new T.TorusGeometry(u,.001,6,36),gold,[x,y,u>.05?.007:.003])
    return {grip:'pinch',focus:[x,y,0]}
  }
  b.lathe([[0,.001],[.023,.001],[.023,.006],[.026,.011],[r,.053],[.033,.054],[.024,.012],[0,.011]],paper,undefined,undefined,31)
  b.add(new T.TorusGeometry(.035,.0015,6,32),brass,[0,.049,0],[PI*.5,0,0])
  b.add(new T.TorusGeometry(.026,.001,6,32),'#345467',[0,.011,0],[PI*.5,0,0])
  curve(b,[[.031,.043,0],[.054,.046,0],[.049,.021,0],[.027,.013,0]],.0039,cream,18)
  return {grip:'cup',focus:[.007,.029,0]}
}
