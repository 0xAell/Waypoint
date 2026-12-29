import {Rng} from '../core/math'
import {type Pen,type as letter} from './lettering'

const shops=[
  ['SNOW & FINCH','MILLINERS • PARIS • NEW YORK','hat'],
  ['BRAMLEY BOOKS','USED & RARE • WE BUY LIBRARIES','book'],
  ['PILOT RADIO','HOME RECEIVERS • REPAIRS','radio'],
  ['DAWN EXPRESS','COFFEE • BUTTER ROLLS • TEA','meal'],
  ['SOUTHERN STAR','OUTFITTERS FOR MEN','hat'],
  ['FLEET CHEMIST','PRESCRIPTIONS • FOUNTAIN','bottle'],
  ['LUCILE','CUT FLOWERS • WREATHS','flowers'],
  ['PARK VIEW CAFÉ','BREAKFAST SERVED ALL DAY','meal'],
  ['CORNELLS','RECORDS • PHONOGRAPHS','records'],
  ['WATERMAN & SON','WINE MERCHANTS','bottle'],
  ['SUMMIT NEWS','MORNING & EVENING PAPERS','book'],
  ['ORCHARD GROCER','FRUIT • VEGETABLES • DAIRY','fruit'],
  ['WESTERLEY','TRUNKS • REPAIRS • LEATHER','cases'],
  ['HAWTHORN','LINEN • RIBBONS • RUGS','rolls'],
  ['THE BRIAR ROSE','BRIDAL BOUQUETS','flowers'],
  ['FORMAN BROS.','GENTLEMEN’S CLOTHIERS','hat'],
  ['CARL’S LUNCH','SOUP & SANDWICH  25¢','meal'],
  ['PONTINE MARKET','FRESH PRODUCE • IMPORTED OILS','fruit'],
  ['L. SHORE','DRUGGIST • WE DELIVER','bottle'],
  ['LENOIR MUSIC','SONG ALBUMS • SHEET MUSIC','piano'],
  ['SYLVIA','LADIES’ HATS • GLOVES','hat'],
  ['LINNET STUDIO','PORTRAITS • CAMERAS','camera'],
  ['ECHO LUNCHES','PIE • ICE CREAM • MILK','meal'],
  ['CLARKE & BYRD','STATIONERS • INKS • BINDINGS','book'],
  ['R. FRASER','FANCY FRUIT • GROCERIES','fruit'],
  ['ATLAS BAKE SHOP','FRESH LOAVES EVERY HOUR','meal'],
  ['CARAVEL','HOME FURNISHINGS','chairs'],
  ['PEAR TREE','COFFEE • COCOA • TEA','bottle'],
  ['FAYE','FRESH FLOWERS • SINCE 1918','flowers'],
  ['BARTON TRAVEL','SUMMER CRUISES • TICKETS','liner'],
  ['STILLWELL','TAILOR • ALTERATIONS','hat'],
  ['BONNE NUIT','PASTRY • CHOCOLATES','meal'],
] as const

export const shopCount=shops.length
export const stockAt=(index:number)=>shops[index][2]
const enamels=['#173938','#642e28','#223447','#433429','#384738','#16242a','#54333d']
const brass='#e5b166'
const cream='#ffefca'
const ebony='#2a211e'
const condensed='"Barlow Condensed", "Arial Narrow", sans-serif'
const paint=['#b07846','#977541','#c5b382','#785331','#8c3e30','#937590','#d8be89','#5b6a58']

function display(g:Pen,category:string,rng:Rng){
  const lamp=g.createRadialGradient(82,14,1,82,58,135)
  lamp.addColorStop(0,'#f2c380')
  lamp.addColorStop(.53,'#966039')
  lamp.addColorStop(1,'#31221c')
  g.fillStyle=lamp;g.fillRect(0,0,162,146)
  function oval(x:number,y:number,w:number,h:number,col:string){
    g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()
  }
  function round(x:number,y:number,w:number,h:number,light:string,color:string){
    const shade=g.createRadialGradient(x-.29*w,y-.42*h,1,x,y,Math.max(w,h))
    shade.addColorStop(0,light);shade.addColorStop(.51,color);shade.addColorStop(1,'#3e2618')
    g.fillStyle=shade
    g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()
  }
  for(let j=0;j<3;j++){
    g.fillStyle='#2b221ba8'
    g.fillRect(0,13+j*44,162,4)
    g.fillRect(7+j*68,0,4,143)
  }
  if(category==='book'||category==='bottle'){
    for(let j=0;j<3;j++){
      let x=3
      while(x<154){
        const shelf=137-j*43
        const w=rng.int(5,12),h=rng.range(18,36)
        const tincture=rng.pick(paint)
        if(category==='book'){
          g.fillStyle=tincture
          g.fillRect(x,shelf-h,w,h)
          g.fillStyle='#fce49c'
          for(const v of [3,6,h-4])g.fillRect(x+1,shelf-h+v,w-2,1.13)
        }else{
          g.fillStyle=rng.pick(['#263d2a','#4b2920','#603923'])
          g.fillRect(x,shelf-h*.72,w,h*.72)
          g.fillRect(x+w*.31,shelf-h,w*.38,h)
          g.fillStyle=cream
          g.fillRect(x,shelf-h*.57,w,h*.31)
          g.fillStyle=brass
          g.fillRect(x+w*.28,shelf-h,w*.45,3)
        }
        x+=w+1
      }
    }
  }else if(category==='hat'){
    for(let j=0;j<3;j++){
      const x=j*51+29,h=j===1?82:51
      g.fillStyle='#e0bc81';g.fillRect(x-2,126-h,4,h)
      oval(x,126,11,4,'#8f694a')
      round(x,130-h,9,15,'#eedbac','#be9654')
      const color=rng.pick(['#732f34','#363753','#455143','#5c382b','#744a65'])
      const silk=g.createLinearGradient(x-14,109-h,x+14,109-h)
      silk.addColorStop(0,ebony);silk.addColorStop(.32,color);silk.addColorStop(1,'#2a151c')
      g.fillStyle=silk
      g.fillRect(x-14,109-h,28,19)
      oval(x,109-h,14,4,color)
      oval(x,128-h,24,4,color)
      g.fillStyle='#2e2732';g.fillRect(x-14,122-h,28,4)
    }
  }else if(category==='camera'){
    for(const x of [11,99]){
      const y=rng.int(21,39)
      g.fillStyle='#673725';g.fillRect(x,y,49,58)
      g.fillStyle='#f5dbad';g.fillRect(x+4,y+4,41,50)
      oval(x+24,y+43,18,9,'#422f24')
      oval(x+24,y+22,11,15,'#765034')
      oval(x+28,y+23,9,12,'#a67c55')
      oval(x+22,y+17,13,7,'#61432b')
      g.fillStyle='#402e1f';g.fillRect(x+28,y+21,4,2);g.fillRect(x+14,y+13,26,2)
      g.fillStyle='#e0c49f';g.fillRect(x+23,y+35,5,11)
    }
    for(const x of [31,74,123]){
      const y=x===74?81:92
      for(const k of [-1,1]){
        g.fillStyle='#302821'
        g.save();g.translate(x,y);g.rotate(.291*k);g.fillRect(-1,0,3,65);g.restore()
      }
      g.fillStyle=ebony;g.fillRect(x-18,y-14,36,29)
      g.fillStyle='#503126';g.fillRect(x-15,y-11,31,22)
      round(x,y,13,13,cream,brass);oval(x,y,9,9,'#171818');oval(x+2,y-2,3,3,'#91b8bf')
      g.fillStyle=ebony;g.fillRect(x-8,y-22,16,8)
      g.fillStyle=brass;g.fillRect(x-4,y-20,8,3)
    }
  }else if(category==='chairs'){
    for(const x of [37,129]){
      g.fillStyle='#583624'
      for(const side of [-1,1])g.fillRect(x+side*19-3,107,6,25)
      const fabric=rng.pick(['#98362b','#614438','#873f2b','#a77040'])
      round(x,72,27,36,'#edc187',fabric)
      g.fillStyle=fabric;g.fillRect(x-29,81,58,33)
      for(const side of [-1,1])round(x+25*side,89,8,18,'#d89d69',fabric)
      oval(x,96,21,7,'#d3975f')
      for(let j=-1;j<=1;j++)for(const v of [47,63,79])oval(x+12*j,v,1.43,1.44,'#482622')
    }
    g.fillStyle='#7f5932';g.fillRect(78,73,5,59)
    oval(81,131,14,3,ebony)
    g.fillStyle=cream
    g.beginPath();g.moveTo(55,78);g.lineTo(69,46);g.lineTo(93,46);g.lineTo(107,78);g.fill()
    oval(81,78,26,4,brass)
  }else if(category==='records'){
    for(const x of [38,123]){
      for(const k of [-1,1]){
        oval(x+k*9,79,25,25,'#241e1d')
        oval(x+k*9,79,9,9,rng.pick(paint))
      }
      g.fillStyle='#623a25';g.fillRect(x-32,99,64,33)
      g.fillStyle=brass;g.fillRect(x-24,109,48,9)
    }
  }else if(category==='piano'){
    g.fillStyle=ebony;g.fillRect(11,39,141,92)
    g.fillStyle='#70422e';g.fillRect(15,43,133,37);g.fillRect(16,101,131,29)
    g.fillStyle=cream;g.fillRect(9,83,144,16)
    for(let j=0;j<34;j++){
      g.fillStyle=ebony;g.fillRect(10+j*4.21,83,1,16)
      if(j%7!==2&&j%7!==5)g.fillRect(9+j*4.21,83,2.7,9)
    }
    g.fillStyle='#fff5d4';g.fillRect(61,52,42,27)
    g.fillStyle='#413335'
    for(let j=0;j<4;j++)g.fillRect(65,57+j*5,34,2)
  }else if(category==='rolls'){
    for(let j=0;j<13;j++){
      const x=12*j+6,y=rng.range(38,81)
      g.fillStyle=rng.pick(paint);g.fillRect(x-6,y,12,134-y)
      oval(x,y,6,4,cream);oval(x,y,3,2,ebony)
      g.fillStyle=brass;g.fillRect(x-6,y+12,12,3)
    }
  }else if(category==='cases'){
    for(let j=0;j<3;j++)for(const x of [39,116]){
      const y=103-34*j
      g.fillStyle=ebony;g.fillRect(x-35,y,70,33)
      g.fillStyle=rng.pick(['#9d5431','#633721','#754329','#9b714d'])
      g.fillRect(x-33,y+2,66,29)
      g.fillStyle=brass;g.fillRect(x-7,y+6,14,4)
      g.fillStyle=ebony;g.fillRect(x-20,y+2,4,29);g.fillRect(x+16,y+2,4,29)
    }
  }else if(category==='liner'){
    g.fillStyle='#4c798e';g.fillRect(7,26,148,107)
    g.fillStyle='#21455e';g.fillRect(7,105,148,28)
    oval(52,51,27,25,'#efb066')
    g.fillStyle=cream;g.fillRect(35,76,81,17);g.fillRect(47,70,43,9)
    for(let j=0;j<3;j++){
      g.fillStyle='#bb3d22';g.fillRect(52+j*18,56,10,18)
      g.fillStyle=ebony;g.fillRect(52+j*18,56,10,4)
    }
    g.beginPath();g.moveTo(19,90);g.lineTo(143,89);g.lineTo(121,107);g.lineTo(35,107);g.fill()
    letter(g,'ATLANTIC',82,119,17,129,cream)
  }else if(category==='radio'){
    for(let j=0;j<2;j++){
      const x=9+j*76,y=46+12*j
      g.fillStyle='#423327';g.fillRect(x,y,67,71)
      g.fillStyle='#aa6b4a';g.fillRect(x+4,y+4,59,62)
      g.fillStyle=ebony
      for(let k=0;k<7;k++)g.fillRect(x+11+k*7,y+11,3,26)
      oval(x+34,y+52,13,7,cream)
      for(const at of [11,56])oval(x+at,y+52,4,4,ebony)
    }
  }else if(category==='flowers'){
    for(let j=0;j<4;j++){
      const x=j*41+20
      g.fillStyle='#c39a68';g.fillRect(x-13,105,26,29)
      for(let k=0;k<13;k++){
        const u=x+rng.range(-22,22),v=rng.range(24,93)
        g.strokeStyle='#22452b';g.lineWidth=2
        g.beginPath();g.moveTo(x,112);g.lineTo(u,v);g.stroke()
        oval(u,v,rng.range(3,9),rng.range(4,8),rng.pick(['#ce5143','#d7b665','#e8dbb8','#ab2e33','#b2718c']))
      }
    }
  }else{
    for(let j=0;j<3;j++){
      const y=121-j*36
      g.fillStyle='#885733';g.fillRect(0,y,162,8)
      if(category==='fruit'){
        for(let k=0;k<9;k++){
          const x=7+k*18
          const color=rng.pick(['#e08728','#bb3424','#a1b733'])
          round(x,y-8,8,8,'#f9dfa3',color)
          round(x+4,y-19,8,8,'#fad788',color)
          g.fillStyle='#694c22';g.fillRect(x+4,y-30,2,6)
          oval(x+2,y-27,4,2,'#556c2b')
        }
      }else{
        for(let k=0;k<5;k++){
          const x=13+33*k
          const top=y-rng.range(8,13)
          const crust=rng.pick(['#d78632','#f5c675','#be6532'])
          round(x,top,15,10,'#ffefce',crust)
          g.strokeStyle='#edd397';g.lineWidth=1.89
          for(let j=-1;j<=1;j++){
            g.beginPath();g.moveTo(x+j*6,top-8);g.lineTo(x+j*6-4,top);g.stroke()
          }
        }
        g.fillStyle='#e7d09d';g.fillRect(95,y-5,46,11)
        letter(g,['RYE','BUTTER','ROLLS'][j],118,y+1,9,36,ebony,condensed)
      }
    }
  }
  g.fillStyle='#403127';g.fillRect(80,0,2,22)
  oval(81,28,15,5,'#392c1d')
  oval(81,33,8,5,'#ffe7a6')
  const glass=g.createLinearGradient(0,0,42,146)
  glass.addColorStop(0,'#0b141ac2')
  glass.addColorStop(.38,'#32505857')
  glass.addColorStop(.4,'#9ec9d340')
  glass.addColorStop(.76,'#1a28285c')
  glass.addColorStop(1,'#0d141790')
  g.fillStyle=glass;g.fillRect(0,0,162,146)
}

export function windowArt(g:Pen,index:number){
  const [shop,stock,category]=shops[index]
  const rng=new Rng(85431+index)
  const base=enamels[index%enamels.length]
  const nameFont=index%3===1?condensed:'Georgia, serif'
  g.fillStyle=base;g.fillRect(0,0,512,256)
  g.strokeStyle=brass;g.lineWidth=1.72
  g.strokeRect(8,6,496,46)
  g.strokeRect(10,8,492,42)
  letter(g,shop,257,31,34,438,'#100f11',nameFont)
  letter(g,shop,256,29,34,438,index%2?cream:brass,nameFont)
  for(const x of [19,331]){
    g.fillStyle='#110f10';g.fillRect(x-4,66,170,157)
    g.save();g.translate(x,70)
    g.beginPath();g.rect(0,0,162,146);g.clip()
    display(g,category,rng)
    g.restore()
    g.fillStyle=brass;g.fillRect(x,217,162,3)
    g.strokeRect(x,226,162,20)
  }
  g.fillStyle='#1c1917';g.fillRect(196,62,120,194)
  g.fillStyle=brass;g.fillRect(201,67,110,38)
  g.fillStyle='#302c25';g.fillRect(203,69,106,34)
  letter(g,''+(637+13*index),256,86,23,89,cream)
  g.fillStyle=base;g.fillRect(204,109,104,147)
  g.fillStyle='#171d1f';g.fillRect(211,115,90,95)
  g.fillStyle='#28373a';g.fillRect(214,118,84,89)
  const notice=['OPEN','COME IN','PULL','TODAY','OPEN','PULL','PUSH','PUSH'][index%8]
  letter(g,notice,256,158,18,75,brass,condensed)
  letter(g,stock.split(' • ')[0],256,181,12,78,cream,condensed)
  g.strokeRect(211,216,90,27)
  g.fillStyle=brass;g.fillRect(303,174,4,24)
}
