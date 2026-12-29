import type {Entry,Kind} from './addresses'
import {PI,brass,ink,linen,paper,shade} from './joinery'
import {type Brush,box,line,oval,poly,type} from './prints'
import {shingle} from './entrySigns'

const block='"Barlow Condensed", Impact, sans-serif'

function crest(g:Brush,e:Entry,c:string,d:string){
  switch(e.kind){
    case 'bakery':
      oval(g,52,63,36,22,c,-.281)
      for(let i=0;i<3;i++)oval(g,36+i*15,58-i*3,3,13,d,.56)
      break
    case 'cafe':
      oval(g,72,61,13,12,c);oval(g,72,61,7,7,d)
      poly(g,c,18,49,68,49,61,79,26,79)
      line(g,c,5,16,85,73,85)
      for(let i=0;i<3;i++)line(g,c,3,29+i*14,42,25+i*14,35,30+i*14,28)
      break
    case 'florist':
      for(let i=0;i<6;i++){
        const a=i*PI/3
        oval(g,50+Math.sin(a)*19,64+Math.cos(a)*19,9,16,c,-a)
      }
      oval(g,50,64,11,11,d);oval(g,50,64,7,7,c)
      break
    case 'books':
      for(const s of [-1,1]){
        poly(g,c,50+s*3,43,50+s*29,33,50+s*29,74,50+s*3,86)
        line(g,c,3,50,96,50+s*35,81,50+s*35,43)
        for(let i=0;i<3;i++)line(g,d,2,50+s*8,51+8*i,50+s*22,46+8*i)
      }
      break
    case 'music':
      oval(g,50,64,35,35,c);oval(g,50,64,14,14,d);oval(g,50,64,4,4,c)
      for(let i=0;i<4;i++){
        g.strokeStyle=d;g.lineWidth=1.8
        g.beginPath();g.arc(50,64,18+i*4,2.61,4.57);g.stroke()
      }
      break
    case 'market':
      for(const s of [-1,1])oval(g,49+s*11,69,19,26,c,-s*.366)
      oval(g,61,34,7,13,c,1.09)
      line(g,c,4,42,26,48,46);line(g,d,4,48,46,49,53)
      break
    case 'hotel':
      poly(g,c,15,44,36,59,50,32,64,59,85,44,76,78,24,78)
      box(g,24,82,52,9,c)
      break
    case 'tailor':
      for(const s of [-1,1]){
        oval(g,51+s*15,84,13,14,c);oval(g,51+s*15,84,7,8,d)
        line(g,c,6,49+s*9,79,49-s*23,29)
      }
      oval(g,49,64,3,3,d)
      break
    case 'workshop':
      oval(g,49,64,35,35,c);oval(g,49,64,29,29,d)
      for(let i=0;i<12;i++)line(g,c,2,49,64,49+Math.cos(i*PI/6)*30,64+Math.sin(i*PI/6)*30)
      oval(g,49,64,7,7,c)
      break
    case 'gallery':
      box(g,21,31,59,66,c);box(g,25,35,51,58,d)
      oval(g,51,53,13,13,c)
      poly(g,c,29,88,46,62,57,73,66,59,73,88)
      break
    default:
      box(g,16,42,71,48,c)
      line(g,d,4,15,43,52,68,87,43)
  }
}

export function bladeArt(g:Brush,e:Entry){
  const field=shade(e)
  box(g,0,0,256,128,field)
  g.strokeStyle=paper;g.lineWidth=2;g.strokeRect(6,6,244,116)
  crest(g,e,paper,field)
  line(g,paper,1.96,94,21,94,107)
  type(g,shingle(e.kind).text,170,70,'bold 42px '+block,paper,128)
  type(g,'E '+e.street+' ST',170,100,'500 25px '+block,paper,125)
}

export function hangingCard(g:Brush,e:Entry){
  const label=e.kind==='hotel'?'WELCOME':e.kind==='apartment'?'VISITORS':'OPEN'
  const fill=e.kind==='apartment'?brass:e.id%2===0?'#852b2b':'#21514b'
  for(const side of [0,1]){
    g.save()
    g.translate(0,side*128)
    const c=side?paper:fill,d=side?ink:paper
    box(g,0,0,256,128,c)
    g.strokeStyle=d;g.lineWidth=3;g.strokeRect(8,8,240,112)
    type(g,side?'THANK YOU':label,128,76,'bold 67px '+block,d,208)
    type(g,side?'CALL AGAIN':'E A S T   S I D E',128,106,'600 24px '+block,d,199)
    g.restore()
  }
}

const boards:Partial<Record<Kind,[string,string,string]>>={
  bakery:['Baked today','Seeded rye','Apple turnovers'],
  cafe:['Breakfast','Coffee & toast','7 dollars'],
  books:['An evening','Local readings','At the counter'],
  music:['New in','Jazz & soul','Used records'],
  tailor:['Alterations','Silk linings','Hand finish'],
  gallery:['Exhibition','Draw with us','Pencils inside'],
  workshop:['Bike repairs','Flat tires','While you wait']
}

export function sidewalkType(g:Brush,e:Entry,news:boolean){
  if(news){
    box(g,0,0,256,256,'#ede1c9')
    type(g,'EAST SIDE',128,35,'bold 34px Georgia',ink,223)
    type(g,'M O R N I N G   P O S T',128,57,'bold 17px '+block,ink,225)
    box(g,13,62,230,4,ink)
    type(g,'Late buses return',128,96,'bold 29px Georgia',ink,229)
    box(g,14,109,132,77,'#7e9596')
    for(let j=0;j<6;j++)box(g,17+j*22,114+j*5,15,57-j*5,'#52686f')
    box(g,29,141,100,34,'#653b31')
    for(let j=0;j<7;j++)box(g,33+13*j,145,10,13,linen)
    for(const x of [49,112])oval(g,x,176,8,8,ink)
    for(let j=0;j<14;j++)box(g,154,111+j*5.36,j%4?84:63,2,ink)
    for(let i=0;i<3;i++)for(let j=0;j<9;j++)box(g,14+i*78,194+5.37*j,j%4?69:51,2,ink)
  }else{
    const [headline,first,second]=boards[e.kind]??[e.name,'Open today','Step inside']
    box(g,0,0,256,256,'#263939')
    g.strokeStyle=paper;g.lineWidth=2.31;g.strokeRect(11,11,234,234)
    g.save();g.translate(78,5)
    crest(g,e,'#edcd8a','#263939');g.restore()
    type(g,headline,128,132,'italic bold 34px Georgia','#edcd8a',204)
    line(g,paper,1.93,42,148,214,148)
    type(g,first,128,184,'500 32px '+block,paper,211)
    type(g,second,128,222,'500 32px '+block,paper,211)
  }
}
