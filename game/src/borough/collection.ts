import type {Rng} from '../core/math'
import {PI,cream,honey,ink,paper} from './joinery'
import {box,green,indigo,ivory,jade,line,navy,ochre,oval,poly,teal,vermillion,wash,type Brush} from './paint'

type Work=(g:Brush,r:Rng)=>void
const sienna='#995337',wine='#762b24',umber='#402e26',shade='#271e20',leaf='#50603a',copper='#df944d'

function sky(g:Brush,r:Rng,top:string,bottom:string,count:number){
  wash(g,top,bottom)
  for(let i=0;i<count;i++){
    const x=r.range(-6,254),y=r.range(4,134)
    for(let k=0;k<16;k++){
      const u=r.range(-38,38),v=y+r.range(-9,13)+u*.073
      oval(g,x+u,v,r.range(8,32),r.range(1,6),k%3?'#fff3d323':'#9c685013',r.range(-.16,.21))
    }
  }
}

function harbour(g:Brush,r:Rng){
  sky(g,r,'#687e94','#e8c694',37)
  oval(g,159,98,26,26,'#ffdc8b97')
  oval(g,159,98,14,14,'#ffedb9')
  poly(g,'#786551',0,106,43,118,87,124,107,139,168,148,0,156)
  for(let j=0;j<23;j++){
    const x=r.range(-7,121)
    box(g,x,r.range(111,145)+x*.14,r.range(5,15),38,r.pick(['#937b68','#695847','#786b5c']))
    if(j%4===0)line(g,umber,1.5,x,146,x,r.range(83,132))
  }
  box(g,0,147,256,109,'#566b75')
  for(let i=0;i<391;i++){
    const y=r.range(149,256),x=r.range(-3,253)
    const sun=Math.abs(x-148)<5+(y-143)*.27
    box(g,x,y,r.range(2,16),r.range(.6,2.86),r.pick(sun?['#e1ac6d','#ffde9b','#aa835d']:['#494f55','#89928b','#929984','#41494f']))
  }
  for(const [x,y,size] of [[43,186,.74],[216,154,.44],[171,213,1.16]]){
    g.save();g.translate(x,y);g.scale(size,size)
    line(g,umber,3,-1,-4,-9,-111)
    poly(g,'#eed3a2',2,-87,41,-26,6,-21)
    poly(g,'#f0ddbb',-11,-101,-36,-29,-6,-13)
    poly(g,'#b77742',-36,-29,-15,-49,-6,-13)
    line(g,sienna,1.8,-9,-109,-56,-4,53,-7,0,-91)
    poly(g,umber,-49,-12,-16,-9,48,-14,31,2,-33,2)
    line(g,copper,2,-38,-3,31,-5)
    poly(g,wine,-9,-109,8,-105,-9,-103)
    g.restore()
  }
  for(let i=0;i<7;i++){
    const x=r.range(7,246),y=r.range(23,91),w=r.range(2,8)
    line(g,umber,1.24,x-w,y-3,x,y,x+w,y-3)
  }
}

function fruit(g:Brush,r:Rng){
  wash(g,'#211d1c','#695232')
  box(g,0,184,256,72,'#805130')
  poly(g,'#c39a74',0,166,57,185,173,191,242,225,193,256,0,256)
  for(let j=0;j<17;j++){
    const y=r.range(189,254)
    line(g,j%3?'#895c3e79':'#daba986e',r.range(1,6),0,y,56,y+9,83,y+4)
  }
  oval(g,139,195,102,17,'#2218178c')
  oval(g,57,130,32,42,'#8c7850')
  oval(g,56,133,24,31,'#282019')
  oval(g,92,146,46,49,'#243a2d')
  poly(g,'#394739',72,51,83,78,67,119,123,128,105,79,114,51)
  oval(g,94,53,23,7,'#bbaa6e')
  oval(g,94,53,19,5,'#2d3329')
  oval(g,79,144,24,37,'#536043',.376)
  oval(g,69,124,5,19,'#d5cf82',.561)
  box(g,78,67,5,15,'#c1b270')
  for(const [x,y,w,c] of [[162,164,24,wine],[208,182,27,'#b03c22'],[128,201,30,'#c88431'],[177,209,21,wine]] as const){
    oval(g,x+7,y+16,w,w*.369,'#301a16ab')
    oval(g,x,y,w,w*.874,c)
    oval(g,x-4,y-4,w*.767,w*.71,c===wine?'#aa3723':'#d77f31',.46)
    oval(g,x-w*.394,y-w*.411,w*.279,w*.103,cream,-.312)
    line(g,umber,2.5,x,y-w*.727,x+5,y-w*1.131)
    oval(g,x+w*.347,y-w*1.07,w*.368,w*.119,leaf,-.367)
  }
  for(let j=0;j<43;j++){
    const x=r.range(25,96),y=r.range(196,221)+x*.127
    oval(g,x,y,8,7,r.pick(['#2d202c','#5a3444','#2f2737']))
    oval(g,x-2,y-3,3,1.6,'#b68e89')
  }
}

function peaks(g:Brush,r:Rng){
  sky(g,r,'#7396ae','#ffefd0',41)
  poly(g,'#545973',-8,118,64,61,89,84,161,25,275,113,267,176,-4,169)
  poly(g,'#f8dfc2',47,74,64,61,85,82,65,73,56,75)
  poly(g,'#e7dcd3',96,82,161,25,213,61,166,44,141,85,135,59)
  poly(g,'#a8acb9',144,63,161,25,155,71)
  for(let j=0;j<4;j++){
    const c=['#746973','#596965','#514e4d','#3e4a43'][j]
    const x=j%2?-23:263
    poly(g,c,x,75+j*25,117,128+j*17,249-x,154+j*17,x,208+j*15)
  }
  poly(g,'#a9a99c',102,165,154,166,95,208,236,257,57,256,69,209)
  for(let i=0;i<123;i++){
    const x=r.range(-8,284),size=r.range(6,28)+Math.abs(x-117)*.387
    if(Math.abs(x-124)<36)continue
    const y=r.range(147,219)+.26*Math.abs(x-114)
    const c=r.pick(['#333f36','#212d2c','#414636','#555542','#5b4228'])
    line(g,umber,1.33,x,y,x,y-size)
    for(let j=0;j<5;j++){
      const h=y-size+size*.123*j,w=size*(.081+.018*j)
      poly(g,c,x,h,x+w,h+size*.291,x-w,h+size*.289)
    }
  }
  for(let j=0;j<110;j++){
    const y=r.range(214,256)
    box(g,104+r.range(-36,54)+(y-214)*.791,y,r.range(2,19),1.58,r.pick(['#fce0bb','#818886','#d6b491']))
  }
}

function still(g:Brush,r:Rng){
  wash(g,'#23272c','#706047')
  box(g,0,221,256,35,'#674535')
  oval(g,144,228,85,12,'#281e1c')
  oval(g,126,185,39,45,'#b59970')
  box(g,94,154,64,6,'#c6aa79')
  oval(g,138,185,24,41,'#826b51')
  oval(g,105,182,5,15,cream,.243)
  for(let j=0;j<5;j++){
    const a=j*PI*.4
    oval(g,119+12*Math.sin(a),190+12*Math.cos(a),5,11,'#375266',-a)
  }
  for(let i=0;i<21;i++){
    const x=r.range(27,227),y=r.range(16,142)
    line(g,leaf,2,124,154,x,y)
    for(let j=0;j<6;j++){
      const t=r.next()
      oval(g,124+(x-124)*t+r.range(-16,16),154+(y-154)*t,7,19,
        r.pick(['#304430','#696b3a','#576142','#345449']),r.range(-2.97,2.73))
    }
    const colors=i%3===0?['#d7ae89','#a36955','#ebd7b1']:i%3===1?['#7e2928','#ae3027','#c75639']:['#cc7435','#bb5530','#d99851']
    const radius=r.range(7,19)
    for(let j=0;j<23;j++){
      const a=j*2.39996,q=radius*Math.sqrt(1-j/25)
      oval(g,x+q*Math.sin(a),y+q*Math.cos(a),radius*.53,radius*.26,r.pick(colors),-a)
    }
    oval(g,x,y,3,4,umber)
  }
}

function street(g:Brush,r:Rng){
  sky(g,r,'#727c92','#f4d3a6',17)
  box(g,0,145,256,111,'#6c7471')
  for(const side of [-1,1]){
    g.save();g.translate(side===1?0:256,0);g.scale(side,1)
    for(let i=8;i>=0;i--){
      const w=23-i*1.39,x=121-17*(8-i),y=r.range(6,59)+i*9.33
      const q=x-w,base=147+(120-x)*.227
      const c=r.pick(['#72554b','#655952','#483d37','#776e66'])
      poly(g,c,q,y-21,x,y,x,base,q,base+9)
      line(g,'#a88966',2,q,y-19,x,y+1)
      for(let j=y+4;j<base-6;j+=11){
        box(g,q+3,j,w*.297,5.8,r.pick(['#dbad62','#332e2b']))
        box(g,x-w*.391,j+3,w*.307,5.8,shade)
      }
    }
    poly(g,'#394245',0,171,117,151,-4,231)
    for(let i=0;i<90;i++){
      const y=r.range(162,256)
      box(g,r.range(1,116),y,r.range(1,3),r.range(2,26),r.pick(['#e4b4755a','#3432397e','#bf875778']))
    }
    line(g,'#453d34',3,113,153,78,256)
    line(g,'#ba9865',1,115,154,81,253)
    g.restore()
  }
  box(g,108,133,38,39,'#972e21')
  box(g,112,139,29,13,'#ffc579')
  for(const x of [121,132])box(g,x,139,2,15,umber)
  box(g,104,131,46,5,'#3e3127')
  oval(g,127,163,5,4,'#ffda87')
  for(const [x,y,s] of [[47,183,1],[59,192,.96],[197,164,.61],[183,169,.69]]){
    oval(g,x,y-27*s,4*s,6*s,umber)
    poly(g,shade,x,y-23*s,x-7*s,y-4*s,x+7*s,y-6*s)
    line(g,ink,2*s,x-3*s,y-4*s,x-5*s,y+6*s)
    line(g,ink,2*s,x+3*s,y-5*s,x+6*s,y+3*s)
  }
}

function court(g:Brush,r:Rng){
  sky(g,r,'#75919c','#f4c589',23)
  box(g,0,153,256,103,'#be884c')
  for(let j=0;j<38;j++){
    const x=r.range(-7,256),y=r.range(129,173)
    box(g,x,y,r.range(17,39),42,r.pick(['#8c5942','#af805e','#f4c98b']))
    poly(g,'#9f442b',x-3,y,x+4,y-7,x+26,y)
  }
  poly(g,'#654c35',0,143,205,190,256,258,0,258)
  const piers=[[1,56,256,18],[79,89,227,13],[139,115,208,10],[182,134,194,8],[213,147,184,6]]
  for(let j=0;j<4;j++){
    const [x,y,b,w]=piers[j],[u,v,c]=piers[j+1]
    const r=(u-x)*.5
    poly(g,sienna,x-w,y-r-12,u,v-r-18,u,v+5,x,y+7)
    line(g,copper,w*.471,x-w,y-r-10,u,v-r-14)
    g.beginPath()
    g.moveTo(x,y)
    g.bezierCurveTo(x,y-1.43*r,u,v-1.32*r,u,v)
    g.strokeStyle='#523c2d';g.lineWidth=w+.736;g.stroke()
    line(g,'#d8ab71',w*.347,x,y+7,x,b,u,c)
  }
  for(const [x,y,b,w] of piers){
    line(g,'#855730',w,x,y,x,b)
    line(g,'#e7ad66',w*.287,x+w*.266,y+4,x+w*.266,b-.54)
    line(g,'#502a14',w*.26,x-w*.246,y+5,x-w*.246,b)
    box(g,x-w*.66,y-6,w*1.32,9,'#68422a')
    box(g,x-w*.79,y-7,w*1.58,3,'#e8b771')
  }
  for(let j=0;j<84;j++)oval(g,r.range(193,274),r.range(147,235),r.range(4,14),6,r.pick([green,leaf,jade]),r.next())
}

function studyHand(g:Brush,r:Rng){
  wash(g,'#35302d','#826651')
  for(let i=0;i<300;i++)oval(g,r.range(0,256),r.range(0,256),r.range(4,36),r.range(1,6),
    i%2?'#ffe6b411':'#190e1215',r.range(.13,.78))
  oval(g,122,223,87,18,shade)
  poly(g,'#927659',87,213,107,161,114,115,170,132,155,214)
  poly(g,'#cbb095',87,213,104,158,139,172,132,218)
  oval(g,131,121,45,59,'#d5c5ac',.2)
  for(const [x,y,w,h,a] of [[83,124,12,44,-.747],[102,76,12,49,-.162],[127,72,12,57,-.035],[150,76,11,51,.089],[170,85,10,39,.232]]){
    oval(g,x+3,y+1,w+1,h+2,'#9a785e',a)
    oval(g,x,y,w,h,ivory,a)
    oval(g,x-3,y,w*.27,h*.82,'#fff2cb',a)
  }
  oval(g,110,132,14,33,cream,-.471)
  line(g,'#b59579',4,90,109,113,141,126,168)
  line(g,'#b59579',2,112,106,133,115,162,106)
  box(g,74,211,99,22,'#605143')
  box(g,74,211,99,6,'#a89574')
  box(g,101,217,45,10,'#cd9d62')
}

function portrait(g:Brush,r:Rng){
  wash(g,'#292c24','#714f35')
  oval(g,112,74,57,58,'#221f1d')
  oval(g,90,91,39,55,'#271c1a')
  poly(g,'#8d4b2e',108,96,152,106,150,141,175,157,123,185,76,149,106,131)
  oval(g,132,83,37,49,'#b27048',-.16)
  oval(g,139,86,29,43,'#d99664',-.18)
  oval(g,103,91,9,14,'#bd7952')
  oval(g,114,45,37,16,'#2f231b',-.389)
  oval(g,142,39,39,17,'#281d19',.391)
  for(const x of [130,156]){
    line(g,umber,2.62,x-8,72,x,70,x+6,71)
    oval(g,x,78,6.7,2.9,'#efd0ad')
    oval(g,x+1,78,3.4,3.1,shade)
    oval(g,x+2,77,.98,.73,paper)
  }
  line(g,'#82402e',2,144,80,149,97,141,98)
  line(g,wine,3,133,110,142,111,151,109)
  oval(g,102,112,5,7,'#ecc993')
  poly(g,'#152a30',6,256,34,169,77,137,126,163,163,141,217,177,245,256)
  poly(g,'#273944',38,256,74,169,134,177,181,161,216,256)
  for(let j=0;j<17;j++){
    const x=68+j*6.47,y=148+29*Math.sin(j*PI/16)
    oval(g,x,y,6,14,j%2?paper:cream,(j-8)*-.041)
    oval(g,x+2,y+15,3.02,3.16,ochre)
  }
  oval(g,123,196,9,12,ochre)
  oval(g,123,196,6,9,wine)
  for(let j=0;j<49;j++)oval(g,r.range(62,158),r.range(19,44),r.range(3,19),1.3,'#85553049',-.574)
}

// Paint each subject at the size it occupies in the shared print atlas.
const paintings:Record<number,Work>={0:harbour,1:fruit,2:peaks,3:still,4:street,5:court,7:portrait}
export function collection(g:Brush,r:Rng,index:number,met:boolean){
  if(index===7&&met)studyHand(g,r)
  else paintings[index](g,r)
}

export function study(g:Brush,r:Rng,index:number){
  const colors=[sienna,teal,indigo,ochre,vermillion,green,honey,paper]
  box(g,0,0,256,256,index%2?cream:navy)
  if(index===0){
    for(let j=0;j<7;j++){
      g.beginPath()
      g.arc(j%2?71:202,j*39,78+j*2,.4+j*.39,3.67+j*.39)
      g.lineWidth=14;g.strokeStyle=colors[j];g.stroke()
    }
  }else if(index===1){
    for(let i=0;i<6;i++)for(let j=0;j<6;j++){
      const t=(i+j+1)*PI/11,x=(i+.5)*43,y=(j+.5)*43
      line(g,colors[i],4,x-29*Math.cos(t),y-29*Math.sin(t),x+29*Math.cos(t),y+29*Math.sin(t))
    }
  }else if(index===2){
    for(let i=0;i<26;i++){
      const x=i*11
      box(g,x,123+61*Math.sin(.44*i),9,112*Math.cos(.87*i),colors[i%8])
    }
    oval(g,131,154,45,45,'#e3cf9988')
  }else if(index===3){
    for(let i=0;i<11;i++){
      const a=i*PI/5,x=119+Math.sin(a)*87,y=124+Math.cos(a)*87
      poly(g,r.pick(colors),x,y,x+56,y+23,x-7,y+71)
    }
  }else{
    for(let k=0;k<23;k++){
      const a=k*2.4
      g.beginPath();g.ellipse(128,128,45,117,a,0,2*PI)
      g.strokeStyle=colors[1+k%7];g.lineWidth=2.9;g.stroke()
    }
    oval(g,128,128,19,19,ink)
  }
}
