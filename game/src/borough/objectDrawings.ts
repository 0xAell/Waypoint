import {Rng} from '../core/math'
import {PI,brass,chestnut,cream,gold,ink,paper,steel,wood} from './joinery'
import {box,green,indigo,ivory,jade,line,navy,ochre,oval,poly,teal,vermillion,type,type Brush} from './paint'

// Each drawing occupies the unit page (256 square here). The final paper
// aspect and any framing or holes in front of it belong to the article.
export function streetPlan(g:Brush){
  box(g,0,0,256,256,'#d9c693')
  box(g,22,28,216,190,'#91aaa2')
  const r=new Rng(83)
  g.save()
  g.beginPath();g.rect(22,28,216,190);g.clip()
  g.translate(87,107);g.rotate(-.277)
  poly(g,ivory,-45,-180,166,-180,132,-93,159,-52,116,54,119,131,96,212,-53,212)
  for(let i=0;i<8;i++)line(g,wood,1,-39+i*19,-180,-39+i*19,212)
  for(let j=-17;j<23;j++)line(g,chestnut,1,-39,j*11,94,j*11)
  for(let i=0;i<3;i++)for(let j=-5;j<5;j++){
    const x=-20+19*i,y=j*22
    box(g,x,y,18,21,r.pick(['#8a8b4e','#bea556','#a8a566','#74825c']))
    for(let k=1;k<4;k++)box(g,x+4*k,y+1,1,19,'#dec9796b')
  }
  line(g,chestnut,3,75,-180,80,-11,65,140)
  line(g,vermillion,2,-23,173,41,30,46,1,26,-118)
  type(g,'FARMS',10,-76,'bold 11px Georgia',ink,47)
  g.restore()
  g.strokeStyle=chestnut;g.lineWidth=3;g.strokeRect(18,24,224,198)
  type(g,'MANHATTAN',162,244,'bold 17px Georgia',ink,131)
  poly(g,ink,39,41,43,73,39,66,35,73)
}

export function leafMarker(g:Brush){
  const r=new Rng(347)
  for(const x of [18,142])for(let j=0;j<14;j++)
    box(g,x,43+12*j,r.range(51,88),3,j%4?'#906247':'#573c2d')
  for(const x of [123,128,133])box(g,x,0,3,256,'#a073493b')
  type(g,'SONNET',56,31,'bold 12px Georgia',chestnut,78)
  g.translate(163,108);g.rotate(.302)
  for(const d of [-1,1]){
    poly(g,d<0?'#b86929':'#9c4922',0,-82,d*24,-16,d*18,63,0,70)
    for(let j=0;j<4;j++){
      const a=-45+j*28,w=15-1.51*Math.abs(j-1)
      oval(g,d*21,a,w,24,d<0?'#b86929':'#9c4922',d*.86)
      line(g,gold,1,0,a+23,d*29,a-7)
    }
  }
  oval(g,0,-62,11,21,'#995321')
  line(g,brass,4,0,-74,1,61,-7,101)
}

export function mint(g:Brush){
  box(g,0,0,256,256,ivory)
  oval(g,130,126,91,79,teal)
  const c='#cc773a'
  for(let i=0;i<3;i++){
    const x=123+(i-1)*55,y=62+i*14
    line(g,jade,5,x,y,129,151)
    for(const d of [-1,1]){
      oval(g,x+d*18,y+10,24,10,i%2?'#79a453':'#93b562',-.65*d)
      line(g,green,1,x,y+19,x+28*d,y+2)
    }
  }
  poly(g,c,67,136,189,136,171,212,90,212)
  box(g,59,127,137,17,'#f2b665')
  for(let x=86;x<183;x+=13)line(g,ivory,4,x,151,x+6,161,x+12,151)
  box(g,87,183,86,7,ochre)
  type(g,'SPEARMINT',128,33,'bold 27px Georgia',green,212)
  type(g,'PERENNIAL',130,243,'bold 16px Arial',green,191)
}

export function fabrics(g:Brush,acorns:boolean){
  box(g,0,0,256,256,acorns?'#1e4441':'#ddd1ab')
  if(!acorns){
    for(let j=-1;j<5;j++)for(let i=-1;i<6;i++){
      const x=i*54+(j%2)*27,y=68*j
      for(const d of [-1,1]){
        line(g,teal,3,x+d*27,y+71,x,y+47,x-d*11,y+23,x,y+6)
        oval(g,x+d*12,y+23,8,16,jade,-d*.63)
      }
      oval(g,x,y,10,17,'#a8543b')
      oval(g,x,y+5,5,9,ochre)
    }
    return
  }
  for(let j=-1;j<7;j++)for(let i=-4;i<7;i++){
    const x=50*i+j*25,y=j*44
    g.save();g.translate(x,y);g.rotate((j%2?.714:-.714))
    oval(g,0,0,9,14,j%2?cream:ochre)
    oval(g,0,-7,12,6,'#be7045')
    line(g,ivory,2,0,-10,-2,-17,-9,-19)
    g.restore()
  }
}

export function cabPhoto(g:Brush){
  const dark='#3c302a',warm='#cdb28c'
  box(g,0,0,256,256,'#916d50')
  for(let i=0;i<22;i++)box(g,0,i*8,256,1,warm)
  box(g,0,148,256,108,warm)
  box(g,0,201,256,55,'#715239')
  box(g,174,0,62,146,dark)
  for(let x=180;x<229;x+=26)box(g,x,13,21,61,'#937456')
  for(let j=0;j<5;j++)box(g,172-j*7,107+j*14,67,13,j%2?'#85654a':'#775232')
  for(let i=0;i<3;i++){
    const x=8+i*49
    box(g,x,6,41,94,dark)
    for(let j=0;j<2;j++)box(g,x+4,10+j*41,33,39,steel)
    box(g,x+18,8,4,92,dark)
  }
  const r=new Rng(51)
  line(g,dark,5,153,173,149,115,152,51)
  for(let i=0;i<22;i++){
    const x=r.range(121,177),y=r.range(18,79)
    line(g,dark,2,152,91,x,y)
    oval(g,x,y,10,17,i%2?'#605336':'#846d38')
  }
  oval(g,89,207,77,12,dark)
  box(g,11,159,146,38,ink)
  poly(g,ink,31,160,43,116,104,116,128,160)
  poly(g,warm,41,156,49,124,73,124,73,156)
  poly(g,warm,79,156,79,124,101,124,119,156)
  box(g,63,108,25,8,warm)
  box(g,12,168,119,3,warm)
  for(const x of [39,124]){
    oval(g,x,194,14,21,ink);oval(g,x,194,7,10,warm)
  }
  box(g,149,163,7,11,paper)
  for(let i=0;i<382;i++)box(g,r.range(0,255),r.range(0,255),1,2,'#efddb540')
}

export function skyline(g:Brush){
  box(g,0,0,256,256,'#8cadb7')
  oval(g,171,93,35,54,'#ffcd82')
  const r=new Rng(31)
  for(let j=0;j<2;j++)for(let i=0;i<18;i++){
    const x=-17+i*16+j*7,h=r.range(44,131)-j*21
    const c=j?indigo:'#6d7682'
    box(g,x,183-h,17,h,c)
    if(h>86)box(g,x+4,168-h,9,21,c)
    if(h>122)box(g,x+7,136-h,2,42,c)
    for(let q=0;q<7;q++){
      if(q*10>h-10)break
      box(g,x+5,189-h+10*q,8,3,q%2?gold:'#8b99a0')
    }
  }
  box(g,0,183,256,74,teal)
  for(let i=0;i<46;i++)box(g,r.range(0,251),r.range(184,216),r.range(5,27),2,'#dbeac79f')
  type(g,'NEW YORK',145,245,'bold 28px Georgia',ivory,193)
}

export function vessel(g:Brush){
  box(g,0,0,256,256,'#dba765')
  box(g,11,16,234,191,teal)
  poly(g,paper,29,122,222,122,198,163,55,163)
  for(let j=0;j<2;j++){
    box(g,46+j*15,94-j*29,153-j*30,25,paper)
    for(let x=53+j*15;x<191-j*15;x+=14)box(g,x,102-j*29,8,9,teal)
  }
  box(g,131,42,22,27,vermillion)
  box(g,75,32,2,46,paper)
  for(let j=0;j<3;j++)box(g,48+j*24,168+8*j,132,2,jade)
  type(g,'STATEN ISLAND',137,241,'bold 26px Georgia',navy,195)
}

export function bridges(g:Brush){
  for(let y=4;y<254;y+=82)for(let x=4;x<254;x+=82){
    g.save();g.translate(x,y)
    box(g,0,0,77,77,'#625489')
    const cable='#e1dacd'
    for(let i=0;i<14;i++)box(g,5+i*5,25+17*Math.sin(i*.23),2,28-17*Math.sin(i*.23),cable)
    line(g,ink,4,3,52,74,52)
    line(g,cable,2,0,23,11,29,22,36,35,41,46,41,56,37,68,28,78,23)
    line(g,cable,3,8,57,8,20,15,20,15,53)
    line(g,cable,3,59,57,59,20,65,20,65,53)
    type(g,'NY',57,71,'bold 13px Arial',ivory,28)
    g.restore()
  }
}

export function dial(g:Brush,pressure:boolean){
  if(pressure){
    oval(g,128,128,126,126,ivory)
    for(let j=0;j<41;j++){
      const a=j*PI*.035-PI*.7,h=j%5===0?83:102
      const x=Math.sin(a),y=-Math.cos(a)
      line(g,j>=34?vermillion:ink,4,128+116*x,128+116*y,128+h*x,128+h*y)
      if(j%10===0)type(g,String(j*2),128+64*x,135+64*y,'bold 21px Arial',ink,31)
    }
    type(g,'PSI',128,198,'bold 26px Arial',ink,60)
    poly(g,vermillion,102,147,205,58,125,159)
    oval(g,128,128,15,15,ink)
    oval(g,128,128,8,8,brass)
  }else{
    oval(g,128,128,128,128,'#e7b757')
    for(const r of [99,32]){
      oval(g,128,128,r,r,navy)
      oval(g,128,128,r*.82,r*.82,'#e7b757')
    }
    for(let k=0;k<9;k++){
      const a=k*PI*2/9
      line(g,navy,11,128+88*Math.sin(a),128-88*Math.cos(a),128+29*Math.sin(a),128-29*Math.cos(a))
    }
    oval(g,128,128,11,11,navy)
  }
}
