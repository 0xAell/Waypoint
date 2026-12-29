import * as T from 'three'
import {canvasTexture} from '../core/builder'
import {Rng} from '../core/math'
import {collection} from './collection'
import {PI,brass,chestnut,cream,gold,ink,paper,wood} from './joinery'
import type {Item} from './neighbours'
import type {Print} from './objects'
import {bridges,cabPhoto,dial,fabrics,leafMarker,mint,skyline,streetPlan,vessel} from './objectDrawings'
import {box,green,ivory,line,navy,ochre,oval,poly,teal,type,vermillion,type Brush} from './paint'

function design(g:Brush,item:Item){
  const base=(color:string)=>box(g,0,0,256,256,color)
  const rim=(c:string,width=4,pad=8)=>{
    g.strokeStyle=c;g.lineWidth=width
    g.strokeRect(pad,pad,256-2*pad,256-2*pad)
  }
  const title=(text:string,y:number,size:number,color:string,x=128,width=216)=>
    type(g,text,x,y,'bold '+size+'px Georgia',color,width)
  const label=(text:string,y:number,size:number,color:string,x=128,width=216)=>
    type(g,text,x,y,'bold '+size+'px Arial',color,width)
  const written=(text:string,y:number,size:number,color:string)=>
    type(g,text,128,y,'italic '+size+'px Georgia',color,211)
  const bar=(x:number,y:number,width:number)=>{
    for(let j=0;j<39;j++)box(g,x+j*width/39,y,Math.min(3,width/45)*(j%3?.67:1),26,ink)
  }
  base(paper)
  switch(item){
    case 'Garden':
      base('#c39c67')
      for(let j=0;j<16;j++)line(g,'#99643980',1,0,j*16,71,j*16+4,184,j*16-1,256,j*16+3)
      label('7',210,207,ink)
      break
    case 'Bookmark':leafMarker(g);break
    case 'Seeds':mint(g);break
    case 'Swatch':fabrics(g,false);break
    case 'Supper':
      base('#22453e');rim(ochre,3);rim(ochre,1,16)
      title('Garden room',79,36,cream)
      label('BUILDING SUPPER',118,17,ochre)
      title('6 PM',190,59,paper)
      break
    case 'Photo':cabPhoto(g);break
    case 'Chess':
      base(navy)
      title('CHESS',47,46,paper)
      for(let j=0;j<4;j++)for(let i=0;i<7;i++)box(g,31+i*28,64+j*28,28,28,(j+i)%2?'#1c3731':'#315a53')
      poly(g,ochre,82,79,174,79,174,98,157,113,165,149,178,158,178,165,78,165,78,158,92,149,99,113,82,98)
      for(const x of [95,120,145])box(g,x,76,14,12,navy)
      line(g,navy,5,93,103,162,103)
      label('EAST 69 ST',213,31,paper)
      label('OUTDOOR TABLES',238,15,gold)
      break
    case 'Bag':
      base('#b88f55');rim(chestnut)
      label('BY RAIL',69,21,chestnut)
      title('J M',134,61,'#614637')
      box(g,21,151,214,46,cream)
      label('TRAIN  286',184,28,navy)
      break
    case 'Bags':
      base('#c08d55')
      for(const t of [0,256])line(g,'#e1bd7a',2,t,0,t===0?22:234,29,t===0?22:234,224,t,254)
      line(g,chestnut,2,0,222,256,222)
      line(g,'#edc48c',3,0,219,256,219)
      oval(g,128,130,77,61,'#996437');oval(g,128,130,73,58,'#c08d55')
      title('MARKET',134,31,chestnut)
      label('MADISON',159,14,chestnut)
      break
    case 'Race':
      box(g,0,0,256,53,teal)
      label('PARK  RUN',41,34,ivory)
      label('208',197,167,'#ad2d24')
      bar(88,215,105)
      for(const x of [12,244])for(const y of [13,243])oval(g,x,y,4,6,ink)
      break
    case 'Recipe':
      for(let j=0;j<8;j++)line(g,'#7f8d89',1,0,54+25*j,256,54+25*j)
      line(g,vermillion,1,31,0,31,256)
      title('Red lentil soup',45,29,chestnut)
      written('lentils, onion, celery',97,24,navy)
      written('simmer till soft',147,24,navy)
      written('+ a pinch of fennel',195,28,ink)
      line(g,ink,2,82,206,198,194)
      break
    case 'Package':
      base('#ebdeb7');rim(chestnut,2)
      label('A P T',57,23,chestnut);written('6B',164,112,green)
      bar(91,198,121)
      break
    case 'Ticket':vessel(g);break
    case 'Book':
      base('#264b45');rim(gold)
      oval(g,131,156,69,49,gold)
      for(const r of [65,39,18]){
        oval(g,131,156,r,46,'#264b45')
        g.strokeStyle=gold;g.lineWidth=2;g.beginPath();g.ellipse(131,156,r,46,0,0,2*PI);g.stroke()
      }
      for(let y=126;y<196;y+=15)line(g,gold,2,74,y,185,y)
      title('ATLAS',82,46,paper)
      break
    case 'Transfer':
      base('#f2d79c')
      box(g,0,0,256,61,navy)
      label('TRANSFER',47,43,ivory)
      label('13M',177,134,'#2a5880')
      for(let i=0;i<7;i++)label(String(i+1),230,27,ink,30+i*32)
      oval(g,182,141,11,16,ivory)
      oval(g,184,138,10,15,ink)
      break
    case 'Map':streetPlan(g);break
    case 'Tile':
      base('#f5ecdc');rim('#244979',3);rim('#244979',2,14)
      title('12',189,171,'#23497c')
      break
    case 'Sleeve':
      base('#1a1b22')
      title('Nocturne',43,28,ivory)
      oval(g,139,104,61,61,'#6e6261')
      oval(g,136,108,38,49,'#271e20')
      oval(g,145,112,28,38,'#d8b183')
      oval(g,122,87,42,23,'#362822',-.46)
      oval(g,157,109,7,4,ink)
      poly(g,ink,83,195,98,146,129,134,167,157,191,199)
      line(g,ivory,8,93,201,168,129,199,112)
      line(g,ivory,13,167,128,157,166,149,192)
      oval(g,149,191,24,8,ivory)
      label('THE  EAST  SIDE',238,16,cream)
      break
    case 'Guide':
      base('#f5e8cd')
      for(let k=0;k<4;k++){
        box(g,51+k*38,34+k*19,30,161-k*24,[navy,teal,vermillion,ochre][k])
      }
      title('Gallery',219,29,ink);label('GUIDE',242,15,teal)
      break
    case 'Post':skyline(g);break
    case 'Milk':
      base('#efc755')
      title('DAIRY',68,39,ink)
      g.translate(-7,9);g.rotate(-.081)
      g.strokeStyle=vermillion;g.lineWidth=7;g.strokeRect(15,84,224,107)
      label('5:15 AM',167,71,'#a33125')
      break
    case 'Mail':
      line(g,chestnut,2,114,23,114,228)
      box(g,187,11,57,72,teal)
      poly(g,paper,196,65,216,22,237,65)
      oval(g,177,63,21,31,ink);oval(g,177,63,18,27,paper)
      label('NY',71,15,ink,177)
      for(let y=44;y<89;y+=15)line(g,ink,3,198,y,249,y-19)
      for(let i=0;i<5;i++)line(g,'#764b34',2,13,57+i*22,32,62+i*22,50,53+i*22,89,58+i*22)
      for(let i=0;i<3;i++)line(g,chestnut,2,131,113+i*38,233,112+i*38)
      type(g,'Brooklyn',185,180,'italic 24px Georgia',navy,91)
      break
    case 'Coat':
      base('#d7bd89');rim(navy)
      label('COAT CHECK',67,25,navy)
      title('41',157,91,navy)
      for(let j=0;j<19;j++)box(g,10+13*j,181,6,2,chestnut)
      title('41',222,35,navy,172)
      break
    case 'Coffee':
      base('#2c4c75');rim(paper)
      title('Coffee',71,39,paper)
      oval(g,128,126,39,23,ochre,-.674)
      line(g,navy,4,101,149,131,127,139,103,150,107)
      label('WHOLE BEAN',182,21,paper)
      label('ROASTED HERE',211,14,paper)
      break
    case 'Paint':
      for(let i=0;i<4;i++)box(g,0,i*54,256,53,['#b5b898','#79977a','#547961','#224536'][i])
      label('17',203,37,paper,159)
      label('SPRUCE',243,24,green,166,153)
      break
    case 'Tag':
      base('#ce9b4b')
      oval(g,128,40,10,10,ink)
      title('NORI',149,62,chestnut)
      oval(g,128,192,19,13,chestnut)
      for(let j=0;j<4;j++)oval(g,109+j*13,177-6*Math.sin(j),5,6,chestnut)
      break
    case 'Label':
      base('#d78345');title('B',93,79,ink)
      oval(g,128,128,10,10,ink)
      label('1',174,26,ink,107)
      label('2',207,29,ink,107)
      line(g,ink,4,146,177,136,211,164,189,129,189,158,211,146,177)
      break
    case 'Parcel':
      for(let j=-4;j<19;j++){
        const x=24*j
        line(g,j%2?vermillion:navy,17,x-60,256,x+60,0)
      }
      box(g,14,17,228,220,paper)
      poly(g,navy,52,54,53,93,219,73)
      line(g,navy,11,106,41,143,77,104,108)
      title('AIR MAIL',145,34,navy)
      bar(89,183,98)
      break
    case 'Badge':dial(g,false);break
    case 'Paper':
      line(g,'#bca77e',3,2,4,119,149,130,152,141,145,254,4)
      line(g,'#bca77e',2,2,254,95,119)
      line(g,'#bca77e',2,254,254,160,118)
      oval(g,128,144,14,20,vermillion)
      title('F',153,24,paper)
      break
    case 'Notes':
      base('#245380');rim(ochre)
      for(let j=0;j<6;j++)line(g,gold,3,31+j*21,45,42+j*33,129,231-j*21,67)
      title('MATINEE',36,21,paper)
      title('East Hall',162,38,paper)
      g.translate(78,182);g.rotate(-.173)
      box(g,0,0,148,57,ivory)
      label('ADMIT ONE',21,16,ink,79,117)
      label('2 PM',46,24,navy,96,95)
      break
    case 'Stamps':bridges(g);break
    case 'Card':
      rim(brass,3)
      title('Family stories',72,25,ink)
      line(g,gold,2,38,96,216,96)
      written('On loan from a family.',154,31,wood)
      break
    case 'Pattern':fabrics(g,true);break
    case 'Print':collection(g,new Rng(44),2,false);break
    case 'Tire':dial(g,true);break
    case 'Sketch':
      g.save();g.translate(21,19);g.scale(.84,.721)
      collection(g,new Rng(798),7,true)
      g.restore()
      title('1   ·   STONE',239,22,chestnut)
      break
    case 'Frame':collection(g,new Rng(413),0,false);break
  }
}

export function printObject(item:Item,{x,y,z,w,h,round}:Print,pixels=512){
  const scale=Math.min(pixels/Math.max(w,h),4736)
  const map=canvasTexture(Math.round(w*scale),Math.round(h*scale),(g,width,height)=>{
    g.scale(width/256,height/256)
    g.save();design(g,item);g.restore()
    const r=new Rng(716)
    // Soft stock variation keeps the face from looking backlit in the hand.
    const shade=g.createLinearGradient(68,256,172,0)
    shade.addColorStop(0,'#3715063c');shade.addColorStop(.456,'#6c432410');shade.addColorStop(1,'#fedfb00f')
    g.fillStyle=shade;g.fillRect(0,0,256,256)
    for(let j=0;j<918;j++)box(g,r.range(0,256),r.range(0,256),.831,.982,j%2?'#ebd9bb2c':'#39250e25')
  })
  const geo=round?new T.CircleGeometry(.5*w,42):new T.PlaneGeometry(w,h)
  const panel=new T.Mesh(geo,new T.MeshBasicMaterial({map}))
  panel.position.set(x,y,z)
  return {
    panel,
    dispose(){panel.removeFromParent();geo.dispose();panel.material.dispose();map.dispose()}
  }
}
