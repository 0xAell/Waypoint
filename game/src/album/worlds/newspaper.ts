import * as T from 'three'
import {Builder} from '../../core/builder'
import {lerp,smooth} from '../../core/math'
import {bars,hoop,loft,stem,surface,triangle,twig} from './forms'
import {pigment} from './pigment'
import {tau,type Pin,type V,type World} from './world'

const {PI,sin,cos}=Math
const ink=0x172442,print=0x292639,carbon=0x565065,shadow=0x28203b
const newsprint=0xffedc5,chalk=0xfff7e9,straw=0xe2b875,linen=0xd7c298
const indigo=0x344575,berry=0xa62b59,scarlet=0xed3d4b,amber=0xf8af34,gold=0xfdda54
const cyan=0x49d3da,aqua=0x9aefe7,coral=0xff8857,mauve=0x916ce2,rose=0xff72a3
const walnut=0x673934,oak=0xa55c38,edge=0xcc8c47,brass=0xf1b85d,cast=0x233147
type Palette=readonly [lacquer:number,trim:number,tie:number]
const press:Record<number,Palette>={
  4:[0x21635b,0xff8650,0xf8bf4a],15:[0x892658,0xff69ad,0x56d6df],
  23:[0x493479,0xcf8bff,0xfd5479],64:[0x15606c,0x7af6d5,0xff764b],
  74:[0x8d2549,0xff6583,0xffc74c],84:[0x822e37,0xed7048,0x57ccca],
  106:[0x204e6d,0xffad55,0x37d4bc],111:[0x4f3855,0xffcb69,0xff784a]
}

/** Local printing plates. One cut of the day’s picture appears on the
 * board, the open paper and the rack, with the same folds and rules.
 * Distances here are in print units. Each sleeve and board supplies a
 * uniform scale when merging the illustration into its existing mesh. */
class Plate extends Builder {
  constructor(){super('indexed')}
  line(k:number,c:number,x:number,y:number,w:number,h:number){
    surface(this,c,1,1,(u,v)=>[x+w*u,y+h*v,k*.194])
  }
  cut(k:number,c:number,...xy:number[]){
    const ring=[]
    for(let i=0;i<xy.length;i+=2)ring.push(new T.Vector2(xy[i],xy[i+1]))
    const g=new T.BufferGeometry()
    g.setIndex(T.ShapeUtils.triangulateShape(ring,[]).flat())
    g.setAttribute('position',new T.Float32BufferAttribute(ring.flatMap(p=>[p.x,p.y,k*.194]),3))
    this.add(g,c)
  }
  disc(k:number,c:number,x:number,y:number,r:number,h=r,sides=14){
    const xy=[]
    for(let i=0;i<sides;i++)xy.push(x+r*cos(tau*i/sides),y+h*sin(tau*i/sides))
    this.cut(k,c,...xy)
  }
  stroke(k:number,c:number,w:number,...xy:number[]){
    for(let i=2;i<xy.length;i+=2){
      const x=xy[i-2],y=xy[i-1],dx=xy[i]-x,dy=xy[i+1]-y
      const r=.5*w/Math.hypot(dx,dy),nx=-r*dy,ny=r*dx
      this.cut(k,c,x+nx,y+ny,x-nx,y-ny,x+dx-nx,y+dy-ny,x+dx+nx,y+dy+ny)
    }
  }
  glint(k:number,c:number,x:number,y:number,r:number){
    this.cut(k,c,x-r,y,x-.2*r,y+.18*r,x,y+r*1.29,x+.2*r,y+.18*r,
      x+r,y,x+.19*r,y-.21*r,x,y-1.29*r,x-.19*r,y-.21*r)
  }
  copy(x:number,y:number,width:number,count:number){
    for(let j=0;j<count;j++){
      const end=(j+1)%4===0?.575:.895+.084*sin(j*3.76)
      this.line(1,carbon,x,y-j*3.48,width*end,1.377)
    }
  }
}

// Full-bleed linocuts. One visual joke from each stop gets the space
// between the newspaper's nameplate and its columns. No readable text.
function illustration(p:Plate,n:number,[lacquer,trim]:Palette){
  p.line(1,ink,-64,-31,128,80)
  const stars=(c:number)=>{
    for(const [x,y,r] of [[-53,35,4],[37,41,2],[54,24,3],[-30,41,2]])p.glint(2,c,x,y,r)
  }
  if(n===4){
    // A kiln cat has claimed the pot before the potter can glaze it.
    p.disc(2,scarlet,-19,16,28,28,22)
    for(const s of [-1,1]){
      p.line(3,lacquer,s*47-11,-31,23,29)
      p.line(3.5,oak,s*47-4,-7,8,34)
      p.line(4,coral,s*47-6,22,12,5)
      for(let i=0;i<3;i++)p.disc(5,gold,s*47+sin(i*1.5)*6,31+i*6,1.75,1.95,6)
    }
    p.cut(4,print,-17,9,-18,37,-6,28,7,28,18,37,17,7)
    for(const s of [-1,1]){
      p.disc(5,chalk,s*8,20,3.94,4,8)
      p.disc(6,ink,s*8+1,21,1.83,2.3,6)
      p.disc(5,amber,s*21,0,9)
      p.disc(6,ink,s*21,0,5)
    }
    p.disc(7,trim,0,-7,23,20,20)
    p.line(8,coral,-19,2,38,12)
    p.line(9,gold,-22,11,44,4)
    p.line(9,oak,-15,-28,30,4)
    for(let i=-1;i<=1;i++)p.cut(9,ink,i*12-6,-3,i*12,-10,i*12+6,-3)
    for(const s of [-1,1])p.disc(10,print,s*11,13,4,3,8)
  }else if(n===15){
    // Six dinner plates have put the wardrobe on the dance floor.
    p.disc(2,berry,0,9,36,36,24)
    p.line(3,scarlet,-19,-19,38,53)
    p.line(4,ink,-15,-15,30,45)
    for(const s of [-1,1]){
      p.cut(5,trim,s*19,34,s*32,27,s*32,-23,s*19,-18)
      p.disc(6,chalk,s*27,4,2)
    }
    for(let i=0;i<6;i++){
      const a=i*PI/3+.26,x=48*cos(a),y=9+30*sin(a)
      p.disc(7,newsprint,x,y,9.7,5.5)
      p.disc(8,[rose,cyan,gold][i%3],x,y,7,3.3)
    }
    p.disc(5,cyan,0,11,12,12,16)
    for(let j=-1;j<=1;j++){
      p.line(6,indigo,-11,10+5*j,22,1.07)
      p.line(6,indigo,-.5+5*j,1,1,20)
    }
    p.glint(9,chalk,6,16,7)
  }else if(n===23){
    // The matching lift cars have picked opposite directions.
    p.line(2,lacquer,-51,-31,102,80)
    for(const s of [-1,1]){
      const x=s*23,y=9-s*14
      p.line(3,ink,x-19,-31,38,80)
      p.line(4,newsprint,x-1.2,y,2.4,48-y)
      p.line(5,s===1?trim:rose,x-16,y-15,32,30)
      p.line(6,lacquer,x-12,y-12,23,21)
      p.line(7,ink,x-1,y-12,2,21)
      p.cut(8,chalk,x-7,y+2*s,x,y-6*s,x+7,y+2*s,x+3,y+2*s,x+3,y+6*s,x-3,y+6*s,x-3,y+2*s)
    }
    for(let i=-4;i<=4;i++){
      const x=i*13
      p.cut(9,i%2?scarlet:amber,x-6,-31,x-7,-17+(i%3)*3,x+5,-31)
    }
    p.glint(8,aqua,0,10,7)
  }else if(n===64){
    // The cut tyre swan glides down a staircase between two lamps.
    p.disc(2,trim,-8,14,29,29,24)
    for(let i=0;i<6;i++)p.line(3,indigo,-60+i*18,-31,19,47-i*7)
    for(const s of [-1,1]){
      const y=22-s*11
      p.line(4,newsprint,s*48-1,y-27,2,25)
      p.disc(5,amber,s*48,y,7,7)
      p.disc(6,chalk,s*48,y,4,5)
    }
    p.disc(5,print,-6,0,18,17,20)
    p.disc(6,indigo,-6,0,10,9,16)
    p.cut(7,chalk,-32,13,-11,6,2,0,-16,0)
    p.stroke(6,chalk,5,10,-5,17,2,14,20,19,31,26,30)
    for(const [x,y] of [[17,2],[14,20],[19,31]])p.disc(6.5,chalk,x,y,2.53,2.53,8)
    p.disc(7,chalk,25,28,7,6)
    p.disc(8,ink,27,30,1.66,2,6)
    p.cut(9,coral,30,29,40,24,30,25)
    for(let i=0;i<2;i++)p.line(7,aqua,-36+i*11,-19-i*5,66-8*i,2)
  }else if(n===74){
    stars(chalk)
    // A wax seal has made the envelope take flight.
    for(const s of [-1,1]){
      p.cut(3,berry,s*13,14,s*41,35,s*59,39,s*51,16,s*28,-5,s*13,-2)
      for(let i=0;i<3;i++)p.cut(4,trim,s*24,i*5,s*(49+3*i),10+i*11,s*31,-2+i*4)
      p.glint(5,gold,s*44,-12,5)
    }
    p.line(5,newsprint,-27,-15,54,36)
    p.cut(6,linen,-27,-15,0,12,27,-15)
    p.cut(7,chalk,-27,21,0,-4,27,21)
    p.disc(8,scarlet,0,3,9,9,16)
    for(const s of [-1,1])p.disc(9,gold,2.6*s,5,3,3,8)
    p.cut(10,gold,-5,4,0,-2,5,4)
  }else if(n===84){
    // The silver falcon is the only guest left in the house.
    p.cut(2,lacquer,-61,-31,-17,48,17,48,61,-31)
    for(const s of [-1,1]){
      p.cut(3,scarlet,s*64,49,s*16,49,s*47,2,s*34,-31,s*64,-31)
      p.cut(4,lacquer,s*52,46,s*57,3,s*43,-27,s*62,-29,s*62,46)
      p.line(5,amber,47*s-7,-1,15,5)
    }
    for(let i=-2;i<=2;i++){
      p.disc(4,ink,14*i,-22,6,9,9)
      p.line(5,trim,14*i-6,-28,12,4)
    }
    p.cut(6,chalk,-29,34,-10,17,2,13,21,34,13,8,4,1,1,-13,-8,-1,-18,4)
    p.cut(7,aqua,-23,24,-6,9,-3,-6,-12,2)
    p.disc(8,newsprint,3,14,7,7,9)
    p.cut(9,gold,8,16,17,11,9,11)
    p.disc(10,ink,5,16,1.97,1.97,6)
  }else if(n===106){
    // The two halves of a clock have been darned together in copper.
    stars(chalk)
    p.disc(3,trim,0,9,34,34,32)
    for(const s of [-1,1]){
      const q=[]
      for(let i=0;i<=12;i++)q.push(s*(2+27*sin(i*PI/12)),9+28*cos(i*PI/12))
      p.cut(4,s===1?indigo:lacquer,...q)
      for(let i=0;i<5;i++){
        const a=(i+1)*PI/6
        p.disc(5,chalk,s*24*sin(a),9+24*cos(a),1.76,1.76,6)
      }
      for(let i=0;i<5;i++)p.stroke(6,coral,2.3,6*s,-16+i*10,-6*s,-8+i*10)
    }
    p.stroke(7,chalk,3,-17,19,0,9,14,25)
    p.disc(8,gold,0,9,4.4)
  }else{
    // A single feather has found its way out of the pin drawer.
    p.cut(2,lacquer,-64,-31,5,49,44,49,0,-31)
    p.cut(3,amber,-45,-31,15,49,34,49,-6,-31)
    for(let i=-7;i<=7;i++){
      const y=-18+4*sin(2.084*i)
      p.line(4,newsprint,i*8-1,-31,2,y+31)
      p.disc(5,trim,i*8,y,2.73,2.73,7)
    }
    p.cut(6,chalk,-27,-9,-18,13,-8,17,-12,21,8,30,33,34,17,16,4,12,9,9,-8,-2)
    p.stroke(7,berry,2,-39,-13,-5,9,23,28)
    p.glint(7,gold,43,13,7)
    p.glint(7,newsprint,-36,26,5)
  }
}

function issue(n:number,colours:Palette){
  const p=new Plate()
  p.line(0,newsprint,-70,-90,140,180)
  for(const y of [-85,52,85])p.line(1,print,-64,y,128,1.6)
  for(const s of [-1,1]){
    // Broad and fine rules around the winged sun masthead.
    const x=s<0?-64:24
    p.line(1,ink,x,71,40,7)
    p.line(1,colours[0],x,61,40,6)
    p.line(1,ink,x,57,40,2)
    p.cut(2,print,s*26,80,s*14,67,s*7,60,s*5,72)
  }
  p.disc(3,amber,0,70,12,12)
  p.cut(4,ink,-17,74,0,67,17,74,2,62,-2,62)
  illustration(p,n,colours)
  p.line(1,print,-64,-40,83,5)
  p.line(1,colours[0],23,-40,41,5)
  for(let j=0;j<3;j++){
    const x=-64+j*43.4
    p.copy(x,-45,41.4,10)
    if(j)p.line(1,carbon,x-2.3,-78,.65,35)
  }
  p.line(1,colours[0],-64,-82,128,1.8)
  return p
}

function reverse(c:Palette){
  const p=new Plate()
  p.line(0,newsprint,-70,-90,140,180)
  p.line(1,print,-63,73,126,9)
  for(let i=0;i<2;i++){
    p.copy(-62+i*38,64,37,16)
    p.copy(-62+i*65,-39,63,13)
  }
  p.line(1,c[0],16,6,46,62)
  p.line(1,print,-64,-33,128,3)
  p.line(1,print,-61,-4,72,5)
  p.copy(-61,-10,70,5)
  for(let i=0;i<6;i++)for(let j=0;j<8;j++){
    if((i*17+j*13)%7<2)continue
    p.line(2,j===3?c[1]:newsprint,19+i*7,10+j*7,5.6,5.6)
  }
  for(let s=0;s<2;s++)p.line(1,s?ink:c[0],16,-27+s*15,46,12)
  return p
}

function magazine(b:Builder,c:Palette,cover:Builder,back:Builder,x:number,i:number){
  const base=c[i%3],tone=[aqua,rose,amber,mauve,coral,scarlet][i]
  b.box(.342,.448,.041,linen,[x,.403,.544])
  if(i===1||i===4)b.merge(i===1?cover:back,[x,.403,.566],0,.002433)
  else{
    b.box(.339,.442,.006,i%3===0?ink:base,[x,.403,.568])
    const print=new Plate()
    print.line(2,chalk,-61,62,122,13)
    for(const s of [-1,1]){
      print.line(3,ink,38*s-17,66,31,5)
      print.line(3,newsprint,-62,-59+s*5,s===1?111:85,4)
    }
    if(i===2){
      // The gardening weekly, with a fruit tree in two colours.
      print.disc(3,ink,0,9,47)
      print.line(4,straw,-3,-36,6,60)
      for(let j=0;j<7;j++){
        const s=j%2?1:-1,y=j*10-29
        print.cut(5,tone,0,y,s*26,y+2,s*35,y+17,s*12,y+11)
      }
    }else if(i===3){
      print.line(2,shadow,-61,-41,122,95)
      print.disc(3,gold,-18,24,21)
      print.cut(4,tone,-52,-28,27,39,53,-29)
      print.cut(5,indigo,-57,-38,-25,6,37,-37)
      print.glint(5,chalk,42,37,6)
    }else{
      print.disc(3,tone,0,9,45)
      print.disc(4,i?indigo:ink,11,15,27)
      print.glint(5,chalk,18,21,22)
      print.glint(5,straw,-29,-11,9)
    }
    b.merge(print,[x,.403,.572],0,.0024)
  }
}

const lights=[new T.Vector3(-.76,2.008,.341),new T.Vector3(.462,2.019,.383)]
function kiosk(b:Builder,l:Builder,c:Palette,front:Builder,back:Builder){
  const [shell,ribbon,accent]=c
  // A pressed-metal roof with rolled edges, straps over the ridge and
  // a small brass fan at each end. Clear sightlines at both corners.
  const arch=(u:number)=>2.139+.281*sin(u*PI)
  const barrel=(u:number,v:number):V=>[-1.416+2.832*v,arch(u),-.694+1.327*u]
  surface(b,shell,14,1,barrel)
  for(let j=0;j<9;j++){
    const x=-1.401+.35*j
    surface(b,j%2?edge:brass,14,1,(u,v)=>[x+.027*v-.013,arch(u)+.009,-.694+1.327*u])
  }
  for(const s of [-1,1]){
    const x=1.394*s
    const z=s===1?.624:-.683
    b.box(2.839,.087,.058,walnut,[0,2.131,z])
    b.box(2.853,.026,.064,brass,[0,2.16,z])
    b.box(2.824,.016,.063,ribbon,[0,2.115,z])
    surface(b,shell,14,1,(u,v)=>[x,lerp(2.078,arch(u),v),-.694+1.327*u])
    for(let i=1;i<=7;i++){
      const u=i/8
      bars(b,edge,[x+s*.012,2.104,-.046],[x+s*.012,arch(u)-.033,-.694+1.327*u],.017)
    }
    for(const q of [-1,1]){
      const u=s*1.258,v=q===1?.463:-.537
      b.cyl(.054,.061,2.136,cast,[u,1.068,v],undefined,9)
      b.cyl(.093,.108,.154,shell,[u,.079,v],undefined,9)
      for(const y of [.155,.751,1.931,2.067])b.cyl(.074,.073,.038,brass,[u,y,v],undefined,9)
      bars(b,edge,[u,1.905,v],[u,2.098,v-.278*q],.034)
      bars(b,edge,[u,1.905,v],[u-.234*s,2.098,v],.034)
    }
  }
  b.box(2.765,.049,.063,brass,[0,2.439,-.031])
  for(const x of [-1.34,1.34]){
    b.cyl(.026,.046,.073,oak,[x,2.461,-.031],undefined,7)
    b.ball(.048,brass,[x,2.538,-.031],[1,1.144,1],7)
  }
  // A small winged sun, repeated on the masthead of every issue.
  const medal=new Builder('indexed')
  for(const s of [-1,1]){
    for(let i=0;i<3;i++){
      const y=.038-i*.039
      triangle(medal,brass,[.048*s,y,0],[s*(.32-i*.063),y+.021,0],[.103*s,y-.035,0])
    }
  }
  medal.cyl(.096,.096,.043,brass,[0,0,0],[PI*.5,0,0],15)
  medal.cyl(.079,.079,.047,shell,[0,0,.004],[PI*.5,0,0],15)
  medal.cyl(.052,.052,.051,accent,[0,0,.008],[PI*.5,0,0],12)
  b.merge(medal,[0,2.169,.667])

  for(const p of lights){
    const [x,y,z]=p.toArray()
    b.cyl(.022,.023,.19,brass,[x,y+.148,z],undefined,7)
    b.cyl(.053,.128,.071,oak,[x,y+.062,z],undefined,12)
    b.cyl(.131,.131,.022,brass,[x,y+.029,z],undefined,12)
    l.ball(.072,0xffdc8e,[x,y-.007,z],[1.036,.865,1.036],9,2.02)
    b.cyl(.027,.022,.044,cast,[x,y-.081,z],undefined,7)
  }

  // Locked display below the counter. A shallow ledge, retaining rail
  // and tilted feet keep the weeklies from falling into the street.
  b.box(2.438,.739,.547,shell,[0,.39,.241])
  b.box(2.466,.115,.613,walnut,[0,.061,.254])
  b.box(2.446,.576,.029,ink,[0,.401,.515])
  for(const y of [.144,.674]){
    b.box(2.463,.049,.137,oak,[0,y,.528])
    b.box(2.478,.019,.149,brass,[0,y,.531])
  }
  for(const x of [-1.194,0,1.194])b.box(.048,.556,.111,oak,[x,.411,.532])
  for(let i=0;i<6;i++)magazine(b,c,front,back,(i-2.5)*.394,i)
  for(const y of [.216,.267])b.box(2.394,.018,.019,brass,[0,y,.604])
  for(const s of [-1,1]){
    b.box(.084,.576,.619,walnut,[s*1.206,.412,.238])
    b.box(.054,.047,.071,brass,[s*1.174,.243,.578])
    b.box(.054,.047,.071,brass,[s*1.174,.586,.578])
  }
  b.box(2.576,.087,.676,oak,[0,.771,.26])
  b.box(2.59,.021,.695,edge,[0,.795,.26])
  b.box(2.559,.011,.674,walnut,[0,.819,.261])

  // A copy of the front sheet under four triangular brass clips.
  const board=new Builder('indexed')
  board.box(.858,1.064,.064,oak,[0,0,-.044])
  board.box(.812,1.017,.032,shell,[0,0,-.019])
  board.merge(front,[0,0,0],0,.005314)
  for(const s of [-1,1]){
    board.box(.024,1.049,.027,brass,[s*.41,0,-.002])
    board.box(.78,.018,.024,edge,[0,s*.511,-.002])
    board.box(.029,.992,.027,walnut,[s*.322,0,-.08])
    for(const q of [-1,1]){
      triangle(board,brass,[s*.393,q*.413,.012],[s*.393,q*.495,.012],[s*.304,q*.495,.012])
    }
  }
  b.merge(board,[-.765,1.384,-.128],.052)

  // Cash drawer with raised keys, pitched paper piles, thermos and mug.
  b.box(.384,.088,.231,shell,[-.93,.873,.34])
  b.box(.339,.026,.239,brass,[-.93,.851,.34])
  b.box(.307,.117,.091,cast,[-.93,.962,.289])
  b.box(.263,.051,.023,ribbon,[-.93,.971,.332])
  b.box(.111,.015,.02,brass,[-.93,.877,.459])
  for(let j=0;j<10;j++)b.cyl(.014,.016,.017,j===9?accent:newsprint,
    [-1.022+(j%5)*.046,.929,.376+Math.floor(j/5)*.043],undefined,6)
  for(const x of [-.509,.039]){
    for(let j=0;j<4;j++){
      const r=.042*sin(3.2*j+x*22),y=.833+.019*j
      b.box(.324,.018,.369,j%2?linen:newsprint,[x,y,.302],[0,r,0])
    }
    for(let j=0;j<3;j++)b.box(.254,.003,.023,print,[x,.903,.403-.05*j])
    b.box(.018,.089,.384,straw,[x-.054,.862,.302])
  }
  b.cyl(.06,.059,.224,shell,[1.087,.942,.141],undefined,10)
  b.cyl(.065,.065,.041,brass,[1.087,1.06,.141],undefined,10)
  b.cyl(.072,.058,.126,newsprint,[.993,.888,.383],undefined,10)
  b.cyl(.063,.063,.01,walnut,[.993,.95,.383],undefined,10)
  b.cyl(.069,.067,.028,ribbon,[.993,.901,.383],undefined,10)
  hoop(b,newsprint,1.074,.901,.383,.046,.043,.011,0,tau,1,12)
}

const bodyX=.388,bodyZ=-.337
const collar=new T.Vector3(bodyX,1.47,bodyZ+.045)
const shoulder=(s:number)=>new T.Vector3(bodyX+s*.185,1.39,bodyZ+.047)
const skin=0xa3553a,warm=0xc06e4c,lip=0x742938,hair=0x2e1d2e,lock=0x523344
function waistcoat(b:Builder,[shell,ribbon,tie]:Palette){
  const torso=new Builder('indexed')
  for(const s of [-1,1]){
    const x=s*.108
    loft(torso,cast,[[.095,.057,.063,x,0],[.395,.082,.075,x,0],[.534,.078,.091,x,.029],
      [.774,.094,.114,x,.015],[.955,.108,.124,.075*s,0]],8)
    loft(torso,walnut,[[.002,.066,.133,x,.044],[.065,.066,.132,x,.044],[.122,.069,.063,x,0]],9)
  }
  loft(torso,shell,[[.835,.217,.16],[.936,.198,.142],[1.063,.157,.113],[1.247,.177,.129,0,.015],
    [1.354,.203,.114,0,.041],[1.407,.186,.107,0,.041],[1.459,.079,.08,0,.04]],12)
  triangle(torso,chalk,[-.149,1.422,.135],[.149,1.422,.135],[0,1.195,.174])
  for(const s of [-1,1]){
    triangle(torso,ribbon,[s*.114,1.423,.144],[s*.091,1.324,.163],[s*.014,1.373,.169])
    torso.ball(.083,newsprint,[s*.185,1.39,.047],[1,1.013,.96],8)
    twig(torso,newsprint,[s*.11,1.403,.127],[s*.033,1.445,.102],.038,.021)
    torso.box(.09,.049,.018,walnut,[s*.094,1.086,.111],[0,.4*s,0])
    torso.box(.099,.014,.023,edge,[s*.094,1.107,.116],[0,.4*s,0])
  }
  for(let i=0;i<4;i++)torso.ball(.013,brass,[.001,1.173-i*.072,.146-.008*i],[1,1,.5],5)
  torso.cyl(.061,.068,.134,skin,[0,1.454,.046],undefined,10)
  loft(torso,tie,[[1.393,.12,.119,0,.045],[1.419,.137,.131,0,.043],[1.451,.11,.114,0,.044]],12)
  torso.ball(.049,tie,[-.047,1.389,.151],[1,.866,.68],7)
  for(const s of [-1,1])surface(torso,tie,2,5,(u,v)=>[
    -.044+(u-.5)*.06+s*(.013+.062*v),1.399-.148*v,.177+.019*sin(v*PI)+.005*sin(u*PI)
  ])
  b.merge(torso,[bodyX,0,bodyZ])
}

function portrait(b:Builder,[shell,ribbon,tie]:Palette){
  loft(b,skin,[[.001,.026,.029,0,.048],[.026,.06,.069,0,.026],[.071,.089,.093,0,.014],
    [.115,.098,.103,0,.004],[.177,.1,.099],[.223,.069,.073],[.244,.022,.024]],14)
  b.ball(.112,hair,[0,.138,-.053],[1.065,1.124,.999],12)
  b.ball(.089,hair,[-.021,.244,-.105],[1.32,1,.989],10)
  for(let j=0;j<10;j++){
    const a=tau*j/10
    b.ball(.041,j%3?hair:lock,[-.022+.095*cos(a),.248+.062*sin(a),-.105],[1,.925,1.164],6)
  }
  for(const s of [-1,1]){
    b.ball(.022,skin,[s*.091,.098,.002],[.691,1.322,.852],7)
    b.ball(.011,brass,[s*.098,.075,.014],1,5)
    hoop(b,brass,.099*s,.046,.012,.016,.022,.0031,0,tau,1,11)
    b.ball(.008,tie,[.099*s,.022,.012],1,5)
    b.ball(.024,warm,[s*.057,.083,.088],[.98,.485,.23],6)
    stem(b,hair,t=>[s*(.023+.051*t),.151+.007*sin(t*PI)-.008*t,.103-.035*t*t],
      t=>.006-.003*t,6,5)
    // Oval wire frames just in front of the cheeks.
    hoop(b,brass,.043*s,.111,.112,.033,.026,.0029,0,tau,1,16)
    twig(b,edge,[.075*s,.115,.112],[s*.096,.119,.003],.003,.0024,5)
    for(let j=0;j<3;j++)b.ball(.028,j?hair:lock,[s*(.08+.012*j),.173-.028*j,.034-.021*j],
      [1,.988,1.314],6)
  }
  twig(b,brass,[-.011,.114,.112],[.011,.114,.112],.0026,.003,5)
  twig(b,skin,[0,.132,.1],[0,.087,.115],.009,.014,7)
  b.ball(.015,warm,[0,.087,.114],[1.285,.905,.852],7)
  stem(b,lip,t=>[(t-.5)*.071,.048+.041*(t-.5)**2,.104-.028*(t-.5)**2],.005,7,5)
  stem(b,newsprint,t=>[(t-.5)*.052,.05+.025*(t-.5)**2,.108-.019*(t-.5)**2],.0018,5,4)

  // A scarf tied over curls. Curved piping catches the lamp above her.
  loft(b,ribbon,[[.169,.109,.121,0,-.019],[.201,.124,.139,0,-.021],[.233,.114,.13,0,-.023],
    [.267,.088,.094,0,-.037],[.274,.043,.052,0,-.064]],15)
  loft(b,shell,[[.201,.126,.14,0,-.02],[.216,.125,.141,0,-.02]],15)
  b.ball(.027,tie,[.055,.227,.096],1,7)
  for(const s of [-1,1]){
    surface(b,ribbon,8,1,(u,v)=>[
      .055+s*.069*sin(u*PI),.229+.038*sin(u*tau)+.013*(v-.5),.091+.027*sin(u*PI)
    ])
  }
}

function spectacles(b:Builder){
  for(const s of [-1,1]){
    b.ball(.017,newsprint,[.043*s,0,.096],[1.117,.721,.524],7)
    b.ball(.01,hair,[.043*s,.001,.103],[.936,1,.648],7)
    b.ball(.003,chalk,[.043*s-.004,.003,.109],1,5)
    twig(b,hair,[s*.026,.009,.106],[s*.067,.009,.092],.003,.004,5)
  }
}

const held=(s:number)=>new T.Vector3(.346*s,-.059,-.074)
function leaf(b:Builder,page:Builder,s:number){
  const x=.175*s
  // Trimmed signatures, then one loose inner leaf curling at the foot.
  b.box(.348,.448,.004,linen,[x,0,-.0026])
  b.box(.344,.451,.004,newsprint,[x,-.002,-.006])
  b.box(.347,.448,.003,straw,[x,-.006,-.009])
  b.merge(page,[x,0,0],0,.0025)
  const inside=(u:number,v:number,d=0):V=>[
    s*(.003+.343*u),-.228+.457*v-.017*u*u,-.012-.028*sin(PI*u)-.019*u*(1-v)-d
  ]
  surface(b,newsprint,12,3,inside)
  for(let i=0;i<3;i++)for(let j=0;j<5;j++){
    surface(b,carbon,4,1,(u,v)=>inside(.06+.31*i+.24*u,.889-.041*j+.012*v,.0011))
  }
  // A solid grip at the outer edge. Each thumb covers the blank margin
  // and the four knuckles curl from behind the fold.
  b.ball(.036,skin,[.352*s,-.036,-.042],[.867,1.128,1.24],8)
  b.ball(.028,skin,[.346*s,-.059,-.074],1,7)
  for(let i=0;i<4;i++){
    const y=-.003-.016*i
    twig(b,skin,[.37*s,y-.014,-.047],[s*.374,y,-.019],.01,.01,6)
    twig(b,skin,[.374*s,y,-.019],[s*.354,y+.003,-.002],.01,.008,6)
  }
  twig(b,warm,[s*.364,-.047,-.021],[s*.361,-.023,.013],.014,.012)
  twig(b,warm,[s*.361,-.023,.013],[s*.328,-.011,.013],.012,.01)
  b.ball(.008,berry,[s*.332,-.012,.02],[1,.684,.33],5)
}

const axisY=new T.Vector3(0,1,0)
const upper=.299,lower=.261
class Arm {
  root:T.Vector3
  hold:T.Vector3
  wrist=new T.Vector3()
  elbow=new T.Vector3()
  fold=new T.Quaternion()
  sleeve=new T.Quaternion()
  cuff=new T.Quaternion()
  private ray=new T.Vector3()
  private pole=new T.Vector3()
  constructor(readonly s:number){
    this.root=shoulder(s)
    this.hold=held(s)
  }
  reach(centre:T.Vector3,attitude:T.Quaternion,opening:number){
    // Rotation is about the printed fold, never the centre of the leaf.
    // The fingers stay in the same place on the paper throughout.
    this.fold.setFromAxisAngle(axisY,this.s*opening).premultiply(attitude)
    this.wrist.copy(this.hold).applyQuaternion(this.fold).add(centre)
    const line=this.ray.subVectors(this.wrist,this.root)
    const length=line.length(),h=(length*length+upper**2-lower**2)/(2*length)
    line.divideScalar(length)
    const guide=this.pole.set(.924*this.s,-1,-.125)
    guide.addScaledVector(line,-guide.dot(line)).normalize()
    this.elbow.copy(this.root).addScaledVector(line,h)
      .addScaledVector(guide,Math.sqrt(Math.max(0,upper**2-h*h)))
    this.sleeve.setFromUnitVectors(axisY,line.subVectors(this.elbow,this.root).normalize())
    this.cuff.setFromUnitVectors(axisY,line.subVectors(this.wrist,this.elbow).normalize())
  }
}

class PaperRound {
  readonly arms=[new Arm(-1),new Arm(1)]
  readonly face=new T.Quaternion()
  readonly eyes=new T.Vector3()
  readonly spine=new T.Vector3()
  blink=1
  private readonly inverse:T.Matrix4
  private readonly view=new T.Vector3()
  private readonly attitude=new T.Quaternion()
  private readonly euler=new T.Euler()
  private frame=-1
  constructor(p:Pin){this.inverse=p.matrix.clone().invert()}
  at(frame:number,w:World,phase:number){
    if(this.frame===frame)return this
    this.frame=frame
    const v=this.view.copy(w.site.focus).applyMatrix4(this.inverse)
    const t=w.t+phase*10.36/tau,u=t%10.36
    const arc=(a:number,b:number,c:number,d:number)=>smooth(a,b,u)-smooth(c,d,u)
    const show=arc(1.046,2.75,5.09,6.963)
    const reread=arc(7.14,7.69,8.22,9.044)
    const wind=sin(t*3.062)+.3*sin(t*6.032)
    const near=w.reduced?0:1-smooth(6.55,15,Math.hypot(v.x,v.z))
    const angle=Math.max(-.757,Math.min(.757,Math.atan2(v.x-bodyX,Math.max(v.z,1))))
    const present=show+(1-show)*near*(.811+.036*wind)
    const spread=present+.19*(1-present)*reread
    const raise=.024*spread+.009*wind+.009*w.strength
    this.spine.set(bodyX+.015*sin(1.75*t)+.022*near*angle,1.211+raise,.247-.033*spread)
    const rake=-.178+.098*spread+.023*w.strength
    this.attitude.setFromEuler(this.euler.set(rake,.153*angle*near,.024*wind-.043*reread,'YXZ'))
    for(const arm of this.arms){
      const fold=.936-.828*spread+.019*sin(4.45*t+.22*arm.s)
      arm.reach(this.spine,this.attitude,fold)
    }
    const notice=arc(.803,1.505,5.621,6.302)
    const smile=near*(1-.14*notice)
    this.face.setFromEuler(this.euler.set(
      .496*(1-.819*notice)*(1-smile)-.074*near+.019*wind,
      lerp(.197*sin(2.684*t)-.12*reread,angle,near),
      -.037+.06*present+.021*wind,'YXZ'))
    this.eyes.set(0,.112,0).applyQuaternion(this.face).add(collar)
    this.blink=1-.943*(arc(.771,.839,.886,1.019)+arc(4.295,4.364,4.399,4.54)+arc(8.2,8.28,8.311,8.424))
    return this
  }
}

/** The reading lamps share one material with the stand. No extra map
 * or contribution to the four global moving lights is required. */
function varnish(w:World,sites:Pin[]){
  const mat=pigment(w,'cloth')
  const lamps=sites.map(p=>lights.map(v=>v.clone().applyMatrix4(p.matrix)))
  const desk={value:new T.Vector4()},paper={value:new T.Vector3()}
  w.site.move.push(()=>{
    let best=Infinity,index=0
    for(let i=0;i<lamps.length;i++){
      const d=lamps[i][1].distanceToSquared(w.site.focus)
      if(d<best){best=d;index=i}
    }
    const [a,b]=lamps[index]
    desk.value.set(a.x,a.y,a.z,(1-smooth(29**2,60**2,best))*(.956+.104*w.strength))
    paper.value.copy(b)
  })
  const prepare=mat.onBeforeCompile
  mat.customProgramCacheKey=()=>'newsprint-varnish-1'
  mat.onBeforeCompile=(shader,r)=>{
    prepare.call(mat,shader,r)
    Object.assign(shader.uniforms,{deskLamp:desk,paperLamp:paper})
    shader.fragmentShader=/*glsl*/`
      uniform vec4 deskLamp;
      uniform vec3 paperLamp;
      float reader(vec3 offset,vec3 facing){
        float d=dot(offset,offset);
        float reach=1.-smoothstep(.057,5.137,d);
        return reach*reach*(.19+.81*max(.0,dot(offset,facing)*inversesqrt(.03+d)));
      }
    `+shader.fragmentShader.replace('#include <opaque_fragment>',/*glsl*/`
      vec3 pagePoint=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition;
      vec3 pageNormal=transpose(mat3(viewMatrix))*normal;
      float reading=reader(deskLamp.xyz-pagePoint,pageNormal)+reader(paperLamp-pagePoint,pageNormal);
      outgoingLight+=diffuseColor.rgb*(vec3(.062,.059,.071)+reading*deskLamp.w*vec3(.755,.568,.377));
      #include <opaque_fragment>
    `)
  }
  return mat
}

export function newspaper(w:World,sites:Pin[]){
  if(!sites.length)return
  const n=w.place.number,tones=press[n]??press[4]
  const front=issue(n,tones),back=reverse(tones)
  const finish={far:95,pigment:varnish(w,sites)}
  let frame=0
  w.site.move.push(()=>{frame++})
  const visits:PaperRound[]=[]
  const active=(i:number,f:number)=>(visits[i]??=new PaperRound(sites[i])).at(frame,w,f)
  w.piece('Reading room',sites,(b,l)=>{
    kiosk(b,l,tones,front,back)
    waistcoat(b,tones)
  },{...finish,emission:w.lens(w=>.934+.066*w.strength)})
  w.piece('Newsagent',sites,b=>portrait(b,tones),{...finish,motion:(_,o,f,i)=>{
    o.position.copy(collar)
    o.quaternion.copy(active(i,f).face)
  }})
  w.piece('Morning glance',sites,spectacles,{...finish,motion:(_,o,f,i)=>{
    const p=active(i,f)
    o.position.copy(p.eyes)
    o.quaternion.copy(p.face)
    o.scale.y=p.blink
  }})
  for(const index of [0,1]){
    const name=index?'Right':'Left'
    const side=index?1:-1
    w.piece(name+' sleeve',sites,b=>{
      loft(b,newsprint,[[0,.076],[.044,.086],[.13,.071],[.215,.078],[.252,.073],[upper,.064]],10)
      b.ball(.065,newsprint,[0,upper,0],1,7)
      b.cyl(.081,.078,.015,linen,[0,.22,0],undefined,10)
    },{...finish,motion:(_,o,f,i)=>{
      const a=active(i,f).arms[index]
      o.position.copy(a.root)
      o.quaternion.copy(a.sleeve)
    }})
    w.piece(name+' forearm',sites,b=>{
      loft(b,skin,[[.044,.054],[.093,.055],[.156,.042],[.227,.031],[lower,.027]],9)
      b.cyl(.067,.07,.071,newsprint,[0,.043,0],undefined,10)
      b.cyl(.072,.073,.03,linen,[0,.074,0],undefined,10)
      b.cyl(.073,.074,.012,tones[2],[0,.081,0],undefined,10)
      b.cyl(.035,.037,.019,index?brass:walnut,[0,.232,0],undefined,8)
    },{...finish,motion:(_,o,f,i)=>{
      const a=active(i,f).arms[index]
      o.position.copy(a.elbow)
      o.quaternion.copy(a.cuff)
    }})
    w.piece(index?'Front page':'Crossword',sites,b=>leaf(b,index?front:back,side),{
      ...finish,motion:(_,o,f,i)=>{
        const p=active(i,f)
        o.position.copy(p.spine)
        o.quaternion.copy(p.arms[index].fold)
      }
    })
  }
}
