import {Rng} from '../core/math'
import type {Entry} from './addresses'
import {PI,cream,honey,ink,paper} from './joinery'

import {box,green,indigo,ivory,jade,line,navy,ochre,oval,poly,teal,type,vermillion,wash,type Brush} from './paint'
import {collection,study} from './collection'
export {box,green,line,navy,oval,poly,teal,type,vermillion,type Brush} from './paint'

function towers(g:Brush,r:Rng,night:boolean){
  wash(g,night?'#15253b':'#7faeae',night?'#bf6954':'#e4c897')
  oval(g,r.range(54,197),r.range(54,99),35,35,night?ivory:ochre)
  for(let i=0;i<3;i++){
    let x=-4
    while(x<256){
      const w=r.range(14,47),y=r.range(56,154)+i*29
      const paint=(night?['#794759','#40364a','#1f273b']:['#b79268','#a56048','#3a4a49'])[i]
      const c=night?'#e8b357':'#e6c591'
      box(g,x,y,w,256-y,paint)
      box(g,x+w*.11,y-8,w*.78,9,paint)
      if(r.chance(.38)){
        box(g,x+w*.23,y-16,w*.54,9,paint)
        line(g,paint,1.4,x+w*.5,y-15,x+w*.5,y-41)
      }
      box(g,x+w*.79,y,w*.21,256-y,'#101f2849')
      for(let j=x+3;j<x+w-3;j+=6.3)for(let k=y+6;k<234;k+=8.1)
        if(r.chance(night?.42:.68))box(g,j,k,2.96,4,r.chance(.31)?c:'#18212d7d')
      x+=w+r.range(-3,2)
    }
  }
  box(g,0,223,256,33,indigo)
  for(let j=0;j<65;j++)box(g,r.next()*256,225+r.next()*29,r.range(2,19),1,r.pick([honey,cream,'#567075']))
}

function lake(g:Brush,r:Rng,autumn:boolean){
  wash(g,autumn?'#a7b4b9':'#879cac','#ebd7ac')
  for(let j=0;j<52;j++)oval(g,r.next()*256,r.range(32,106),r.range(11,47),r.range(1,6),'#f5eaca3d',-.068)
  for(let j=0;j<17;j++){
    const x=r.range(0,258),y=r.range(81,153)
    box(g,x,y,r.range(4,22),78,'#81776d')
    box(g,x+3,y-7,5,8,'#756962')
  }
  box(g,0,147,256,109,'#567874')
  const leaves=autumn?['#6f4d32','#af5424','#865528','#b1944f','#98552f']:['#304d37','#3c603d','#8e9c58','#566f44','#324e41']
  for(let i=0;i<43;i++){
    const x=i*6.3,y=r.range(111,164),size=r.range(7,19)
    for(let j=0;j<8;j++)oval(g,x+r.range(-17,17),y+r.range(-18,17),size,size*.66,r.pick(leaves),r.range(-.46,.49))
  }
  for(let j=0;j<320;j++){
    const y=r.range(162,255)
    box(g,r.next()*252,y,r.range(2,23),r.range(.41,1.71),r.pick(['#ddc9979b','#223e3753','#91a9a99e']))
  }
  g.lineWidth=12;g.strokeStyle='#dfc497';g.beginPath()
  g.moveTo(-9,174);g.bezierCurveTo(96,130,174,155,261,162);g.stroke()
  g.lineWidth=3;g.strokeStyle='#514935';g.stroke()
  for(const side of [-1,1]){
    const x=side<0?22:231
    line(g,'#4c3520',11,x+side*12,256,x,122,x-side*6,46)
    for(let j=0;j<114;j++){
      const px=x+r.range(-56,56),py=r.range(3,123)-Math.abs(px-x)*.47
      oval(g,px,py,r.range(3,19),r.range(3,11),r.pick(leaves),r.range(-1,1))
    }
  }
  for(let i=0;i<460;i++)box(g,r.next()*256,r.next()*256,r.range(2,6),r.range(.42,1.51),
    i%2?'#ffcf7c31':'#13142226')
}

function botany(g:Brush,r:Rng,index:number){
  box(g,0,0,256,256,r.pick([paper,ivory,'#dfd6b2']))
  const c=[vermillion,'#b46e30','#92556c','#b34248'][index%4]
  const stems=4+index%4
  for(let i=0;i<stems;i++){
    const x=47+r.next()*163,y=r.range(30,151),size=r.range(14,31)
    line(g,green,1.89,126,239,x+7,y+74,x,y)
    for(const s of [-1,1]){
      oval(g,x+s*11,y+size*1.66,9,21,jade,s*.91)
      line(g,green,.81,x,y+size*1.78,x+s*23,y+size*1.28)
    }
    for(let j=0;j<8;j++){
      const a=j*PI/4
      oval(g,x+size*.44*Math.sin(a),y+size*.44*Math.cos(a),size*.267,size*.564,c,-a)
      line(g,'#ffe1ad77',1,x,y,x+size*.88*Math.sin(a),y+size*.88*Math.cos(a))
    }
    oval(g,x,y,size*.193,size*.193,ochre)
  }
}

function food(g:Brush,e:Entry,r:Rng){
  const coffee=e.kind==='cafe',loaf=e.kind==='bakery'
  const c=coffee?navy:loaf?vermillion:green
  const label=coffee?'FIRST CUP':loaf?'DAILY BREAD':'ORCHARD'
  box(g,0,0,256,256,ivory)
  type(g,label,128,44,'bold 32px Georgia',c,231)
  box(g,26,56,204,1.64,c)
  oval(g,126,158,97,46,'#cfb38a')
  if(coffee){
    oval(g,122,166,86,28,c)
    oval(g,122,162,77,21,ivory)
    oval(g,177,128,29,23,c);oval(g,180,128,17,14,ivory)
    poly(g,c,57,101,76,163,148,163,165,101)
    oval(g,111,101,54,16,c)
    oval(g,111,101,47,12,'#d8a25d')
    oval(g,111,101,25,6,cream)
    for(const i of [-1,0,1])line(g,honey,3,112+i*21,84,106+i*21,74,113+i*21,63)
  }else if(loaf){
    oval(g,125,133,83,49,'#ae5936',-.128)
    for(let i=0;i<4;i++)oval(g,78+32*i,129-i*3,8,32,'#ebc58c',.57)
    for(let i=0;i<66;i++){
      const t=r.next()*2*PI,a=r.next()
      oval(g,125+Math.cos(t)*78*a,133+Math.sin(t)*36*a,1,2,r.pick([honey,paper]),.3)
    }
  }else{
    for(let j=0;j<5;j++){
      const x=57+j*34,y=j%2?143:109
      oval(g,x,y,33,34,r.pick(['#c5512b','#bf3322','#b88937','#839149']))
      oval(g,x+8,y-35,6,17,green,.91)
      line(g,'#553827',3,x,y-23,x-1,y-42)
    }
  }
  type(g,e.name,128,227,'italic 22px Georgia',c,217)
}

function diagram(g:Brush,e:Entry){
  const cycle=e.kind==='workshop'
  const base=cycle?navy:'#703c31'
  box(g,0,0,256,256,base)
  for(let x=0;x<=256;x+=16){
    box(g,x,0,.7,256,'#e1d9c32f')
    box(g,0,x,256,.7,'#e1d9c32f')
  }
  type(g,e.name.toUpperCase(),128,41,'bold 21px Georgia',ivory,218)
  if(cycle){
    for(const x of [62,194]){
      g.strokeStyle=cream
      g.lineWidth=3;g.beginPath();g.arc(x,147,43,0,2*PI);g.stroke()
      for(let k=0;k<20;k++)line(g,cream,.65,x,147,x+42*Math.sin(k*PI/10),147+42*Math.cos(k*PI/10))
    }
    line(g,cream,4,62,147,122,151,174,96,107,96,62,147)
    line(g,cream,4,122,151,98,71,88,71,112,71)
    line(g,cream,4,194,147,166,75,187,75)
  }else{
    for(const s of [-1,1]){
      const x=(n:number)=>128+s*n
      line(g,ivory,2.9,128,117,x(31),62,x(61),76,x(86),155,x(69),164,x(47),112,x(54),185,128,185)
      line(g,ivory,1.4,x(31),62,x(23),88,x(46),96,128,117)
      line(g,ivory,2.4,x(11),154,x(39),154)
    }
    for(let i=0;i<4;i++)oval(g,128,124+i*14,2.66,2.66,ivory)
  }
  for(let n=0;n<3;n++)box(g,32,213+n*6,115+n*27,1.33,ivory)
}

function map(g:Brush,r:Rng,e:Entry){
  box(g,0,0,256,256,ivory)
  g.save();g.translate(14,3);g.rotate(-.243)
  for(let i=-2;i<8;i++)for(let j=0;j<22;j++){
    box(g,41*i,16*j,36,12,i<1&&j>3&&j<15?'#96a16f':r.pick(['#cfb397','#c9ad89','#aeb4ab']))
  }
  for(const x of [38,79]){
    line(g,vermillion,4,x,0,x,292)
    for(let i=0;i<8;i++)oval(g,x,i*32+8,5,5,ivory)
  }
  g.restore()
  box(g,17,174,222,64,indigo)
  type(g,'EAST SIDE',128,201,'bold 23px Georgia',ivory,196)
  type(g,'E '+e.street+' ST',128,225,'16px Georgia',ivory,164)
}

function album(g:Brush,r:Rng,id:number){
  box(g,0,0,256,256,r.pick([vermillion,teal,ochre]))
  for(let j=0;j<4;j++)poly(g,j%2?ivory:indigo,0,130+j*31,256,31*j,256,31*j+17,0,147+j*31)
  oval(g,125,130,89,89,ink)
  for(let i=0;i<12;i++){
    g.lineWidth=1;g.strokeStyle='#92929297'
    g.beginPath();g.arc(125,130,81-i*4,.21,1.693);g.stroke()
  }
  oval(g,125,130,34,34,ivory)
  type(g,id%2?'A':'B',125,142,'bold 32px Georgia',ink,55)
  type(g,'STEREO',56,28,'bold 18px Georgia',ivory,93)
}

function canvas(g:Brush,r:Rng,id:number){
  const colors=[indigo,teal,vermillion,ochre,'#813e32',ivory]
  box(g,0,0,256,256,id%2?cream:navy)
  if(id%3===0){
    for(let i=0;i<8;i++){
      const x=r.range(32,199),y=r.range(48,213)
      box(g,x,y,r.range(17,93),r.range(27,83),r.pick(colors))
      oval(g,x,y,23,23,r.pick(colors))
    }
  }else if(id%3===1){
    for(let i=0;i<7;i++){
      const y=79+i*21
      g.beginPath();g.moveTo(-5,y)
      g.bezierCurveTo(48,y-135,144,y+88,261,y-47)
      g.lineTo(260,261);g.lineTo(-5,261)
      g.closePath();g.fillStyle=r.pick(colors);g.fill()
    }
  }else{
    for(let i=0;i<8;i++)for(let j=0;j<7;j++){
      const x=i*34,y=j*41
      oval(g,x,y,8,19,r.pick(colors),(i+j)%2?.78:-.78)
    }
  }
}

// Small, original printed works generated in the same canvas as the
// sign and order cards. Every picture is framed and mounted in 3D.
export function artwork(g:Brush,e:Entry,index:number){
  const r=new Rng(e.id*731+index*214193+3011)
  const k=e.kind
  if(e.landmark&&(k==='hotel'||e.id===879||e.id===421||e.id===165)){
    const scene=(index+({165:2,421:0,879:6,660:3,1308:4} as Record<number,number>)[e.id])%8
    if(scene===6)lake(g,r,e.id%2===0)
    else collection(g,r,scene,e.id===421)
  }else if(k==='gallery'){
    const scene=(e.id+index)%8
    if(scene<3)canvas(g,r,scene)
    else study(g,r,scene-3)
  }else if(index%3===1)towers(g,r,(index+e.id)%2===0)
  else if(k==='florist')botany(g,r,index)
  else if(k==='workshop'||k==='tailor')diagram(g,e)
  else if(k==='music')album(g,r,index)
  else if(k==='post')map(g,r,e)
  else if(k==='hotel'||k==='apartment'||k==='books')lake(g,r,index%2===0)
  else food(g,e,r)
  for(let j=0;j<152;j++)box(g,r.next()*256,r.next()*256,r.range(.42,2.67),.73,r.chance(.6)?'#12121236':'#fff4bb43')
}
