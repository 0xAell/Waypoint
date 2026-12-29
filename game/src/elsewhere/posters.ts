import {Builder} from '../core/builder'
import {Rng} from '../core/math'
import {elevation} from '../manhattan/line'
import type {Plot} from './boulevard'
import {pictures} from './cinema'
import {panels,plaque,type as letter,type Pen} from './lettering'
import {pin,scatter,type Pin} from './props'
import type {Site} from './site'

export const exhibitions=['AUTUMN SALON','EXPLORERS’ HALL','THE AGE OF FLIGHT','PUBLIC LIBRARY',
  'MODERN FORMS','THE SILK ROAD','PORTRAITS','MUSIC HALL']
const halls=['A CENTURY OF PAINTING','VOYAGES INTO THE UNKNOWN','MACHINES OF THE SKY','THE RARE BOOK ROOM',
  'ARCHITECTURE OF TOMORROW','JOURNEYS OF THE CARAVANS','AMERICA ON CANVAS','THE RECITAL SERIES']
const paper='#f4deb0',ochre='#d8ac56',amber='#de832e',rust='#b54428',navy='#1f3645',pine='#224940'
const shades=['#743d22','#275452','#203849','#5e2932','#204458','#793823','#62323e','#25443e']
const condensed='"Barlow Condensed","Arial Narrow",sans-serif'

function motif(g:Pen,i:number,x:number,y:number,r:number){
  g.save();g.translate(x,y);g.scale(r/64,r/64)
  function circle(x:number,y:number,r:number,c:string){
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
  }
  function rect(x:number,y:number,w:number,h:number,c:string){
    g.fillStyle=c;g.fillRect(x,y,w,h)
  }
  function poly(c:string,...p:number[]){
    g.fillStyle=c
    g.beginPath();g.moveTo(p[0],p[1])
    for(let j=2;j<p.length;j+=2)g.lineTo(p[j],p[j+1])
    g.closePath();g.fill()
  }
  circle(0,0,64,paper)
  g.clip()
  if(i===0){
    circle(18,-13,41,ochre)
    g.rotate(.39)
    poly(rust,0,42,-5,22,-37,22,-31,13,-55,-7,-43,-8,-44,-23,-19,-17,-22,-44,-11,-36,
      0,-63,13,-36,25,-46,21,-19,44,-24,43,-9,54,-6,29,13,34,22,5,22)
    poly(navy,-5,69,0,-40,3,69)
    for(const s of [-1,1])poly(navy,0,6,37*s,-11,0,12)
  }else if(i===1){
    circle(26,-17,29,amber)
    for(let k=0;k<5;k++)rect(-66,21+k*10,132,7,k%2?navy:pine)
    poly(navy,-48,9,49,12,35,28,-31,28)
    rect(-8,-57,4,77,navy)
    poly(rust,-9,-51,-11,3,-42,0)
    poly(pine,0,-44,38,5,0,6)
    poly(rust,-6,-57,14,-52,-6,-47)
  }else if(i===2){
    circle(-18,-15,36,amber)
    for(let k=0;k<3;k++)rect(-72,12+14*k,126-13*k,6,rust)
    g.rotate(-.49)
    poly(navy,-52,-4,36,-11,56,-4,43,2,-51,5)
    poly(pine,7,-8,-28,-51,-1,-44,17,-8)
    poly(navy,2,-4,-28,43,-8,44,22,-6)
    poly(navy,-51,4,-62,-24,-49,-21,-34,1)
    circle(31,-6,4,paper)
    rect(48,-18,3,27,navy)
  }else if(i===3){
    circle(0,-20,27,amber)
    poly(rust,0,23,-11,-25,-5,-48,0,-34,11,-56,15,-29,4,28)
    for(const s of [-1,1]){
      poly(navy,0,44,-57*s,33,-57*s,-6,0,7)
      poly(ochre,0,39,-51*s,27,-51*s,-13,0,4)
      poly(paper,0,33,-47*s,23,-47*s,-19,0,6)
      for(let k=0;k<4;k++)poly(pine,-44*s,k*7-12,-4*s,k*6+6,-4*s,k*6+8,-44*s,k*7-10)
    }
    rect(-2,-11,4,53,navy)
  }else if(i===4){
    circle(-8,-12,41,rust)
    for(let j=0;j<9;j++){
      const x=(j-4)*14-6,y=Math.abs(j-4)*14-39
      rect(x,y,14,102,j%2?pine:navy)
      rect(x+3,y+3,3,88,amber)
      rect(x+8,y+3,2,88,paper)
    }
    rect(-1,-68,2,33,navy)
  }else if(i===5){
    circle(9,-17,39,rust)
    poly(ochre,-78,2,-31,-3,12,8,46,-2,74,9,71,72,-75,72)
    poly(amber,-69,13,-28,8,36,21,78,6,75,62,-77,64)
    poly(navy,-70,43,-17,29,51,38,68,25,62,65,-64,69)
    for(const s of [-1,1]){
      rect(s*32-3,-19,6,59,navy)
      g.beginPath();g.ellipse(s*32,-18,7,21,0,0,Math.PI*2);g.fill()
    }
    rect(-19,0,38,36,navy)
    circle(0,7,19,navy)
    circle(0,15,9,ochre)
    rect(-9,15,18,19,ochre)
  }else if(i===6){
    circle(-8,-13,42,pine)
    poly(rust,-56,62,-42,41,-12,31,-16,7,13,6,15,32,43,46,53,64)
    circle(7,-17,27,amber)
    poly(amber,12,17,28,14,35,-1,42,-2,33,-21,14,-19)
    circle(-12,-15,26,navy)
    circle(2,-33,17,navy)
    circle(25,-14,3,navy)
    circle(8,4,5,paper)
    poly(navy,-43,-39,40,-35,17,-26,-24,-21)
  }else{
    rect(-66,-7,131,77,navy)
    g.rotate(-.48)
    for(let k=-6;k<=6;k++){
      rect(k*12,-6,11,66,paper)
      if(k%3)rect(k*12+7,-6,7,39,navy)
    }
    circle(-14,-33,21,rust)
    circle(-14,-33,12,ochre)
    circle(-14,-33,6,navy)
  }
  g.restore()
}

export function banner(g:Pen,i:number){
  g.fillStyle=shades[i];g.fillRect(0,0,192,448)
  g.strokeStyle=ochre;g.lineWidth=3;g.strokeRect(8,8,176,432)
  motif(g,i,96,168,77)
  letter(g,'NEW YORK',96,46,28,145,ochre,condensed)
  letter(g,exhibitions[i],96,282,31,153,paper,condensed)
  letter(g,'1936',96,344,56,157,paper)
  letter(g,'OCTOBER',96,401,24,147,ochre,condensed)
  for(let x=0;x<192;x++){
    const t=.5+.5*Math.sin(x*.139+i+.47*Math.cos(x*.183))
    g.fillStyle='rgba(12, 9, 21, '+(.15*t)+')';g.fillRect(x,0,1,448)
  }
}

export function standard(g:Pen,i:number){
  g.fillStyle=shades[i];g.fillRect(0,0,192,128)
  g.fillStyle=ochre;g.fillRect(0,12,192,104)
  g.fillStyle=i%2?navy:'#642633';g.fillRect(0,17,192,94)
  motif(g,i,96,64,43)
  for(const s of [-1,1])for(let j=-1;j<=1;j++){
    g.fillStyle=j===0?ochre:paper
    g.fillRect(96+52*s,61+j*12,s*(44-Math.abs(j)*16),6)
  }
}

function bill(g:Pen,i:number){
  const gallery=i<8,index=i%8
  const [sponsor,title,claim]=gallery?['THE FIFTH AVENUE CIRCLE',exhibitions[i],halls[i]]:pictures[i-8]
  g.fillStyle=shades[index];g.fillRect(0,0,360,108)
  g.strokeStyle=ochre;g.lineWidth=2;g.strokeRect(4,4,352,100)
  motif(g,gallery?i:[2,6,4,0,1,7,3][index],58,54,43)
  g.fillStyle=paper;g.fillRect(114,9,236,90)
  g.fillStyle=rust;g.fillRect(116,11,232,24)
  letter(g,sponsor+(gallery?'':'   •   TONIGHT'),232,23,18,217,paper,condensed)
  letter(g,title,232,55,33,215,navy)
  letter(g,claim,232,83,17,214,rust,condensed)
  const rng=new Rng(i+19293)
  for(let j=0;j<370;j++){
    const x=rng.range(0,360),y=rng.range(0,107)
    g.fillStyle=rng.pick(['#e1cfaa32','#3021232b','#5927232b'])
    g.fillRect(x,y,rng.range(.55,3.3),rng.range(.64,1.89))
  }
  for(const x of [90,180,270]){
    g.fillStyle='#1a142037';g.fillRect(x,0,1,108)
    g.fillStyle='#fffccd27';g.fillRect(x+1,0,2,108)
  }
}

interface Bill {
  plot:Plot
  index:number
  sign:number
  width:number
  height:number
  at:Pin
}

/** Museum and picture-house side walls have no shop fronts. Fit a
 * handbill to each of those visible approaches, inside the stone base. */
export function posters(plots:Plot[]){
  let movie=8,exhibit=0
  const sheets:Bill[]=[]
  for(const p of plots){
    const gallery=p.kind==='gallery'
    if(!gallery&&p.kind!=='theatre')continue
    const index=gallery?exhibit++:movie++
    const width=Math.min(gallery?13.73:10.7,p.depth*.58)
    const height=.3*width
    for(const sign of gallery?[-1,1]:[-1]){
      const x=p.front+(p.side===2?-1:1)*(1.31+width*.5)
      const z=p.z+sign*(p.width*.5+.121)
      const y=elevation(z)+1.139+height*.5
      const at=pin(x,y,z,sign<0?Math.PI:0,[width,height,1],plaque(index,.35))
      sheets.push({plot:p,index,sign,width,height,at})
    }
  }
  return sheets
}

export function galleries(site:Site,plots:Plot[]){
  const backs:Pin[]=[],bills:Pin[]=[],lamps:Pin[]=[]
  for(const {at,width,height,sign} of posters(plots)){
    const m=at.matrix.elements
    bills.push(at)
    backs.push(pin(m[12],m[13],m[14]-.084*sign,0,[width+.26,height+.26,.153]))
    for(const dx of [-.344,0,.344])lamps.push(pin(m[12]+width*dx,m[13]+height*.5,m[14],sign<0?Math.PI:0))
  }
  const frame=new Builder('indexed').box(1,1,1,0x312e25)
  const fitting=new Builder('indexed')
  fitting.box(.07,.07,1.24,0x253339,[0,.381,.494])
  fitting.box(1.32,.139,.287,0x26403d,[0,.34,1.11],[-.52,0,0])
  const lamp=new Builder('indexed').box(1.21,.066,.216,0xffce87,[0,.269,1.078],[-.52,0,0],1.21)
  scatter(site,'Bronze mounts',frame,site.paint,backs,{far:175,cast:true})
  scatter(site,'Poster lights',fitting,site.paint,lamps,{far:119})
  scatter(site,'Reading lamps',lamp,site.lit,lamps,{far:119})
  panels(site,'Side street bills',bills,360,108,4,15,bill,174)
}
