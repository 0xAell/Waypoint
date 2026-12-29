import * as T from 'three'
import {Builder} from '../../core/builder'
import {lerp,Rng,smooth} from '../../core/math'
import {bars,loft,stem,surface,twig} from './forms'
import {pigment} from './pigment'
import {tau,type Pin,type World} from './world'

const {sin,cos,PI}=Math
const ink=0x211930,cream=0xffe4aa,white=0xfff3d2,brass=0xe5a845
const blue=0x4bd6eb,coral=0xff5b53,indigo=0x19254d,ruby=0xb42554
const sky=0x6479bf,cedar=0x99502a,wood=0xd69054,walnut=0x56352f
const skin=0xe79566,lip=0xae5242,hair=0x351e2c,lock=0x72323c
const paper=1.356,paintStart=-.464,paintEnd=-.229,strokeY=1.215,rise=.037
const length=Math.hypot(paintEnd-paintStart,rise),slope=Math.atan2(rise,paintEnd-paintStart)
const width=224,height=160

function blend(a:number,b:number,t:number) {
  const channel=(k:number)=>Math.round(lerp((a>>k)&255,(b>>k)&255,t))
  return channel(16)<<16|channel(8)<<8|channel(0)
}

/** Hand-painted studies in 5 mm dabs. Rasterise once into a mipmapped
 * pigment layer so the skyline stays quiet through a moving window.
 * Canvas coordinates run up from the bottom left, like texture space. */
function study(n:number){
  const rng=new Rng(1809+n*109)
  const swatch=new Uint32Array(width*height)
  function band(c:number,x:number,y:number,w:number,h:number){
    const a=Math.max(0,Math.round(x)),b=Math.min(width,Math.round(x+w))
    if(b<=a)return
    for(let v=Math.max(0,Math.round(y));v<Math.min(height,y+h);v++)
      swatch.fill(c,v*width+a,v*width+b)
  }
  function dab(c:number,x:number,y:number,r:number,h=r){
    for(let v=Math.ceil(y-h);v<=y+h;v++){
      const w=r*Math.sqrt(Math.max(0,1-((v-y)/h)**2))
      band(c,x-w,v,2*w,1)
    }
  }
  function line(c:number,r:number,...points:number[]){
    for(let i=2;i<points.length;i+=2){
      const x=points[i-2],y=points[i-1],dx=points[i]-x,dy=points[i+1]-y
      const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/r))
      for(let j=0;j<=steps;j++)dab(c,x+dx*j/steps,y+dy*j/steps,r)
    }
  }
  function shape(c:number,...pts:number[]){
    const hits:number[]=[]
    for(let y=0;y<height;y++){
      hits.length=0
      for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2){
        if((pts[i+1]>y)!==(pts[j+1]>y))
          hits.push(lerp(pts[i],pts[j],(y-pts[i+1])/(pts[j+1]-pts[i+1])))
      }
      hits.sort((a,b)=>a-b)
      for(let i=0;i<hits.length;i+=2)band(c,hits[i],y,hits[i+1]-hits[i],1)
    }
  }
  function star(x:number,y:number,r:number){
    line(white,1.2,x-r,y,x+r,y)
    line(cream,1.5,x,y-r*1.45,x,y+r*1.45)
    dab(white,x,y,r*.51)
  }
  // Leave a band of water or wet cobbles across the foreground.
  const cool=n===45||n===63||n===46
  const sunset=n===90||n===34||n===80
  const horizon=cool?0x75d8eb:sunset?0xffab57:0xff7c90
  const dusk=n===118?0x7753b8:cool?0x102750:0x331e56
  const water=n===34?0x126461:cool?0x26759a:0x633263
  for(let y=0;y<height;y++)band(y<38?blend(ink,water,y/38):blend(horizon,dusk,(y-38)/122),0,y,width,1)
  for(let j=0;j<55;j++)dab(j%4?cream:white,rng.int(3,221),rng.int(95,158),rng.range(.8,2.3))
  for(let j=0;j<10;j++)star(rng.int(0,224),rng.int(102,159),rng.range(2,6))
  for(let x=-7;x<width;x+=rng.int(10,22)){
    const h=rng.int(13,n===90?24:48),w=rng.int(16,27)
    band(blend(dusk,ink,rng.next()),x,38,w,h)
    for(let y=44;y<h+36;y+=9){
      if(rng.chance(.51))band(cream,x+3,y,3,4)
      if(rng.chance(.61))band(blue,x+9,y,3,4)
    }
  }
  for(let j=0;j<100;j++){
    const c=blend(water,rng.pick([cream,coral,blue,white]),rng.range(.1,.9))
    dab(c,rng.int(0,width),rng.int(1,35),rng.range(1,12),rng.range(.5,1.8))
  }
  if(n===2){
    // A faceted stone and the negative space of a paper crown.
    for(const s of [-1,1]){
      const x=112+49*s,y=83+6*s,c=s<0?blue:coral
      dab(brass,x,y,42)
      dab(ink,x,y,39)
      dab(c,x,y,33)
      shape(blend(ink,c,.53),x-31,y-9,x-8,y-31,x+29,y-14,x+13,y+10)
      shape(blend(c,white,.46),x-30,y+13,x-11,y+29,x+23,y+21,x+11,y+8)
      shape(blend(c,white,.29),x-11,y+9,x+11,y+8,x+17,y-7,x-4,y-23,x-21,y-6)
      shape(cream,x-25,y+48,x-10,y+42,x,y+59,x+11,y+41,x+24,y+48,x+19,y+33,x-20,y+33)
      dab(c,x,y+54,4)
      star(x-16,y+16,6)
    }
  }else if(n===31){
    // The pavement painter has caught the pair exactly as the two
    // lamps bow towards one another above the suspended crossing.
    for(const s of [-1,1]){
      const x=112+s*43,y=91+s*4,c=s>0?blue:coral
      line(ink,2.7,112+s*93,34,112+s*93,117)
      line(brass,1.8,112+s*93,113,112+s*62,56,112,38)
      line(ink,4,112+s*97,52,112+s*65,39,112,35)
      for(let k=0;k<4;k++){
        const u=112+s*(61+8*k)
        line(ink,1,u,39+3*k,u,56+13*k)
      }
      const a=-s*5
      shape(ink,x-31+a,y+31,x+31+a,y+31,x+31-a,y-31,x-31-a,y-31)
      shape(c,x-28+a,y+28,x+28+a,y+28,x+28-a,y-28,x-28-a,y-28)
      dab(ink,x+a,y+34,20,5)
      dab(cream,x+a,y+39,10,3)
      dab(ink,x,y,25)
      dab(brass,x,y,22)
      dab(c,x,y,19)
      dab(blend(c,white,.56),x-s*4,y-1,12)
      for(let j=-1;j<=1;j++)line(ink,1.4,x-23,y+8*j+a*.73,x+23,y+8*j-a*.73)
      star(x-s*11,y+6,5)
      for(let j=0;j<9;j++)dab(c,x+sin(j*2.41)*14,6+j*3.11,11-j*.77,1)
    }
    star(112,92,7)
  }else if(n===118){
    line(ink,4,8,99,46,58,110,46,180,59,217,99)
    for(const s of [-1,1]){
      const x=112+s*42,y=87,c=s<0?0xffce82:0xbb92ff
      dab(c,x,67,29,22)
      for(const dir of [-1,1]){
        const k=x+dir*22
        shape(c,k-dir*17,103,k+dir*6,133,k+dir*11,91)
        shape(ruby,k-dir*6,109,k+dir*5,124,k+dir*6,108)
      }
      dab(c,x,y,34,30)
      dab(white,x-s*9,y-11,21,14)
      for(const eye of [-1,1]){
        const ex=x-s*7+eye*14
        dab(ink,ex,y+3,6,9)
        dab(white,ex-2,y+7,2.2)
      }
      dab(ink,x-s*8,y-7,4,3.5)
    }
    star(179,117,8)
    band(ink,70,13,84,49)
    band(0x208088,75,18,74,39)
    dab(0xffbe3b,109,37,17,10)
    shape(cream,121,37,137,46,137,28)
    dab(ink,101,39,2.2)
  }else if(n===34){
    for(const s of [-1,1]){
      const c=s<0?blue:coral
      line(ink,7,112+20*s,35,112-10*s,56,112+7*s,88,112+49*s,119)
      line(brass,2,110+20*s,35,110-10*s,56,110+7*s,88,110+49*s,119)
      for(let j=0;j<48;j++){
        const x=112+s*rng.int(11,57),y=rng.int(88,139)
        if(Math.hypot(x-112-s*36,y-114)>34)continue
        dab(blend(c,white,rng.range(0,.77)),x,y,rng.int(3,10),rng.int(2,7))
      }
      star(112+s*34,127,8)
      star(112+s*17,108,5)
      line(cedar,5,112+33*s,38,112+47*s,65)
    }
    dab(brass,112,37,51,7)
    dab(0x378674,112,41,29,8)
  }else if(n===45){
    for(let j=0;j<3;j++)for(let i=-4;i<4;i++){
      const a=36-j*5,b=a-5
      if((i+j)%2)shape(cream,112+a*i,13*j,112+a*(i+1),13*j,112+b*(i+1),13*j+13,112+b*i,13*j+13)
    }
    for(const s of [-1,1]){
      const x=112+s*34,y=s<0?43:58,c=s<0?white:ink,trim=s<0?coral:blue
      dab(c,x,y,29,6)
      shape(c,x+25*s,y,x+14*s,y+19,x+22*s,y+41,x+17*s,y+76,x-6*s,y+58,
        x-35*s,y+37,x-26*s,y+29,x-3*s,y+34,x-22*s,y)
      line(trim,3,x+18*s,y+3,x+25*s,y+49,x+15*s,y+72)
      dab(trim,x-5*s,y+47,4)
      band(trim,x-22,y+6,44,4)
    }
  }else if(n===46){
    dab(cream,98,94,66,59)
    dab(indigo,58,96,20,28)
    dab(cream,58,96,14,19)
    shape(indigo,103,64,149,102,165,97,145,95,126,55)
    dab(indigo,94,82,41,34)
    band(blue,61,108,67,6)
    dab(indigo,94,115,25,9)
    dab(white,94,124,6)
    for(let k=-2;k<=2;k++)dab(brass,94+k*12,85,3)
    line(brass,2,163,97,170,84,170,58)
    dab(white,171,45,31,5)
    dab(coral,171,59,22,13)
    dab(cream,171,66,22,5)
    dab(cedar,171,66,17,3)
  }else if(n===63){
    for(const s of [-1,1]){
      const x=112+s*33,c=s<0?blue:coral
      line(ink,7,112+s*97,35,x,107)
      line(cream,1.4,112+s*94,31,x-s*4,104)
      dab(ink,x,94,23)
      dab(c,x,94,19)
      band(c,x-7,107,14,28)
      band(cream,x-10,128,20,4)
      dab(white,x-7,100,5)
      dab(c,112+s*80,40,8)
    }
  }else if(n===80){
    for(const s of [-1,1]){
      const x=s<0?13:154
      band(ink,x,44,58,96)
      for(let k=0;k<18;k++)band((k+s)%3?cream:coral,x+7+16*(k%3),50+Math.floor(k/3)*15,10,10)
    }
    dab(0xa2cd6a,126,34,51,11)
    line(0xa2cd6a,5,158,34,175,64)
    for(const s of [-1,1])line(white,2,175,64,173+s*7,78)
    dab(brass,110,64,37)
    for(let j=0;j<96;j++){
      const a=j*.128
      dab(walnut,110+2.53*a*cos(a),64+2.53*a*sin(a),2.8)
    }
  }else{
    shape(cream,126,128,7,116,0,68,130,118)
    shape(ink,44,27,107,64,200,49,224,37)
    shape(white,103,53,116,120,136,120,145,53)
    for(const j of [67,95])band(coral,j===67?108:112,j,j===67?34:27,12)
    band(ink,106,113,40,19)
    band(cream,114,117,24,12)
    shape(ink,100,132,126,148,152,132)
    star(122,124,9)
    line(ink,2,24,136,39,130,51,142)
    line(white,2,164,109,174,103,189,111)
  }
  // Positive paint in front of the remembered streak follows the moving
  // bristles. Leave a narrow ochre underdrawing when the stroke dries.
  line(brass,1.6,19,52,66,59.2)
  const data=new Uint8ClampedArray(width*height*4)
  for(let i=0;i<swatch.length;i++){
    const c=swatch[i],thin=(i%3===0?-.057:0)+(i%5===0?.035:0)
    const k=1+thin+rng.range(-.068,.068)
    data[4*i]=(c>>16)*k
    data[4*i+1]=((c>>8)&255)*k
    data[4*i+2]=(c&255)*k
    data[4*i+3]=255
  }
  const map=new T.DataTexture(new Uint8Array(data.buffer),width,height)
  map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=true
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.needsUpdate=true
  return map
}

const up=new T.Vector3(0,1,0)
const hip=new T.Vector3(-.786,.915,.54)

/** Brush positions on or above the oil. The first sweep leaves a bright
 * line until the varnish settles. The next two marks are short dabs.
 * During the pause the painter looks up and her ponytail follows. */
const marks=[
  [0,paintStart,strokeY,.002],
  [1.37,paintEnd,strokeY+rise,.002],
  [1.73,-.218,1.279,.052],
  [2.18,-.362,1.312,.026],
  [2.39,-.379,1.298,.0004],
  [2.73,-.337,1.324,.0004],
  [3.03,-.291,1.335,.045],
  [3.36,-.279,1.313,.0004],
  [3.71,-.238,1.341,.0004],
  [4.34,-.269,1.354,.119],
  [5.23,-.341,1.32,.162],
  [6.66,-.359,1.316,.154],
  [7.49,-.391,1.374,.091],
  [8.36,-.467,1.248,.042],
  [8.79,paintStart,strokeY,.002],
]
const period=marks[marks.length-1][0]

class Painter {
  private when=-1
  private direction=new T.Vector3()
  private pole=new T.Vector3()
  private euler=new T.Euler()
  private target=new T.Vector3()
  torso=new T.Quaternion()
  head=new T.Quaternion()
  pony=new T.Quaternion()
  brush=new T.Quaternion()
  upper=new T.Quaternion()
  lower=new T.Quaternion()
  neck=new T.Vector3()
  knot=new T.Vector3()
  shoulder=new T.Vector3()
  elbow=new T.Vector3()
  wrist=new T.Vector3()
  laid=0
  dry=0
  blink=1

  at(t:number,phase:number){
    if(t===this.when)return this
    this.when=t
    const local=t+phase*period/tau
    const u=local%period
    const turn=smooth(4.02,4.98,u)-smooth(6.49,7.39,u)
    const hold=smooth(3.77,5.25,u)-smooth(6.45,8.44,u)
    this.laid=smooth(0,marks[1][0],u)
    this.dry=smooth(3.93,7.17,u)
    const breath=sin(1.87*local)
    this.torso.setFromEuler(this.euler.set(.021+.01*breath-.049*turn,2.27-.321*turn,-.017+.028*turn,'YXZ'))
    this.shoulder.set(-.184,.477,.053).applyQuaternion(this.torso).add(hip)
    this.neck.set(0,.549,.065).applyQuaternion(this.torso).add(hip)

    let k=1
    while(u>marks[k][0])k++
    const a=marks[k-1],b=marks[k],f=smooth(a[0],b[0],u)
    const tip=this.target.set(lerp(a[1],b[1],f),lerp(a[2],b[2],f),lerp(a[3],b[3],f))
    const yaw=Math.atan2(tip.x-this.neck.x,tip.z-this.neck.z)
    const pitch=Math.atan2(this.neck.y+.122-tip.y,Math.hypot(tip.x-this.neck.x,tip.z-this.neck.z))
    this.head.setFromEuler(this.euler.set(lerp(.71*pitch,-.061,turn),
      lerp(yaw,1.146+.276*sin(1.77*(u-5.62)),turn),-.087+.16*turn,'YXZ'))
    this.knot.set(0,.114,-.106).applyQuaternion(this.head).add(this.neck)
    this.pony.setFromEuler(this.euler.set(.45+.083*sin(3.317*local),
      2.411-1.27*turn,-.149+.25*turn+.116*sin(3.19*local),'YXZ'))
    const shut=smooth(3.99,4.07,u)-smooth(4.09,4.2,u)+smooth(6.38,6.46,u)-smooth(6.48,6.61,u)
    this.blink=1-.945*shut

    // Locate the wrist from the dry end of the brush, then solve the two
    // sleeves against a low elbow pole. Lengths are fixed in metres.
    const direction=this.direction.set(.467-.287*hold,.247+.423*hold+.039*breath,-.84+.104*hold).normalize()
    this.wrist.copy(tip).addScaledVector(direction,-.254)
    this.brush.setFromEuler(this.euler.set(-Math.asin(direction.y),Math.atan2(direction.x,direction.z),-.43,'YXZ'))
    direction.subVectors(this.wrist,this.shoulder)
    const d=direction.length(),h=(d*d+.314**2-.263**2)/(2*d)
    direction.divideScalar(d)
    this.pole.set(.28,-1,.28)
    this.pole.addScaledVector(direction,-this.pole.dot(direction)).normalize()
    this.elbow.copy(this.shoulder).addScaledVector(direction,h)
      .addScaledVector(this.pole,Math.sqrt(Math.max(0,.314**2-h*h)))
    this.upper.setFromUnitVectors(up,direction.subVectors(this.elbow,this.shoulder).normalize())
    this.lower.setFromUnitVectors(up,direction.subVectors(this.wrist,this.elbow).normalize())
    return this
  }
}

const trims:Record<number,number>={2:0xd33257,31:0xef6e39,34:0xcc5537,45:0x205898,46:0x0b7291,
  63:0x178ca3,80:0xc34734,90:0xa13353,118:0xc94583}

function shelter(b:Builder,l:Builder,colour:number){
  // The canvas sits on a splayed ashwood tripod, secured by a sliding
  // clamp. The upper lip carries a hooded brass picture light.
  for(const s of [-1,1]){
    bars(b,wood,[s*.417,.033,.084],[.051*s,1.865,-.244],.065)
    b.box(.099,.057,.124,walnut,[s*.417,.028,.087])
    b.box(.026,.824,.05,cedar,[s*.581,paper,-.015])
    b.box(.011,.837,.018,brass,[s*.567,paper,.002])
    for(const side of [-1,1]){
      const x=s*.569,y=paper+side*.413
      b.box(.073,.017,.013,brass,[x-s*.019,y,.019])
      b.box(.016,.061,.012,brass,[x,y-side*.018,.018])
      b.ball(.009,walnut,[x,y,.024],[1,1,.53],5)
    }
  }
  b.box(.067,1.61,.063,cedar,[0,1.105,-.129])
  bars(b,walnut,[0,.037,-.692],[0,1.827,-.168],.059)
  b.box(.1,.067,.107,ink,[0,.033,-.692])
  b.box(.665,.047,.061,cedar,[0,.571,-.007])
  b.box(.177,.055,.173,walnut,[0,1.799,-.182])
  b.box(.789,.065,.077,cedar,[0,.903,-.081])
  b.box(1.185,.051,.219,wood,[0,.907,.007])
  b.box(1.17,.834,.045,cream,[0,paper,-.031])
  for(const s of [-1,1])b.box(1.19,.038,.053,cedar,[0,paper+s*.422,-.013])
  b.box(.211,.045,.107,wood,[0,1.809,-.016])
  b.cyl(.024,.026,.062,brass,[0,1.858,-.016],undefined,7)
  bars(b,brass,[0,1.836,-.092],[0,1.938,.157],.023)
  b.box(.563,.059,.09,walnut,[0,1.933,.16])
  l.box(.531,.015,.076,0xffcf72,[0,1.9,.16],undefined,2.49)

  // Offset the rear upright from the sightline between the hand and
  // the lower left of the canvas. Two stays carry the high ridge pole.
  for(const s of [-1,1]){
    const x=s===1?.624:-1.299
    b.box(.047,2.331,.047,walnut,[x,1.171,-.161])
    b.box(.107,.087,.128,ink,[x,.043,-.161])
    for(const y of [.131,1.714,2.197])b.box(.065,.036,.063,brass,[x,y,-.161])
    bars(b,brass,[x,1.713,-.16],[x,2.121,.677],.019)
    bars(b,brass,[x,2.299,.077],[x,2.064,.73],.019)
    b.cyl(.022,.018,.064,brass,[x,2.32,.077],undefined,6)
    bars(b,brass,[x,2.153,-.286],[x,2.321,.077],.019)
    bars(b,walnut,[x,2.331,-.16],[x,2.34,.101],.03)
    b.cyl(.029,.029,.147,brass,[x,2.308,-.16],undefined,7)
  }
  b.box(2.057,.041,.039,cedar,[-.325,2.341,.079])
  b.box(2.061,.028,.024,walnut,[-.325,2.112,.706])
  const span=2.072/11
  for(let i=0;i<11;i++){
    const x=-1.361+span*i
    const stripe=i%2?cream:colour
    const seam=(u:number)=>sin(u*PI)**2
    surface(b,stripe,4,3,(u,v)=>[x+span*u,2.374-.233*v-.043*sin(v*PI)-.018*seam(u),.079+v*.655])
    surface(b,stripe,4,1,(u,v)=>[x+span*u,2.374-.147*v-.018*seam(u),.079-v*.365])
    const hem=(u:number)=>2.076-.055*sin(u*PI)
    surface(b,stripe,5,1,(u,v)=>[x+span*u,lerp(2.141-.018*seam(u),hem(u),v),.734+.013*v])
    surface(b,brass,5,1,(u,v)=>[x+span*u,hem(u)-.011*v,.747])
    if(i===0||i===10){
      const edge=x+(i===0?0:span)
      surface(b,stripe,6,1,(u,v)=>[edge,lerp(2.092,2.373-.234*u-.05*sin(u*PI),v),.079+.655*u])
      surface(b,stripe,1,1,(u,v)=>[edge,lerp(2.092,2.374-.147*u,v),.079-.365*u])
    }
    if(i%2){
      b.cyl(.018,.031,.063,brass,[x+.5*span,2.058,.648],undefined,7)
      b.box(.017,.049,.091,cedar,[x+.5*span,2.095,.673])
      l.ball(.029,0xffc572,[x+.5*span,2.008,.648],[1,1.19,1],6,2.17)
    }
  }

  // An open paint case with worn corners. Tubes pick up the colours
  // of this street. The smallest loose brushes rest in the wash pot.
  b.box(.611,.183,.32,cedar,[.105,.117,.373])
  b.box(.612,.252,.05,walnut,[.104,.325,.207],[-.225,0,0])
  b.box(.563,.211,.021,0xc47a48,[.102,.325,.239],[-.225,0,0])
  b.box(.589,.025,.303,ink,[.105,.213,.374])
  b.box(.177,.019,.027,walnut,[.105,.141,.575])
  for(const s of [-1,1]){
    b.box(.026,.054,.053,brass,[.105+.08*s,.141,.55])
    for(const x of [.105-.283,.105+.283])b.box(.042,.049,.343,brass,[x,.118+.069*s,.374])
  }
  for(let i=0;i<4;i++){
    const y=.273+i*.036
    b.box(.336,.017,.021,i%2?wood:walnut,[.107,y,.243+.229*(y-.333)])
    b.box(.038,.019,.024,brass,[.262,y,.243+.229*(y-.333)])
  }
  for(let i=0;i<7;i++){
    const x=-.138+i*.079
    const shade=[blue,coral,brass,white,indigo,colour,ruby][i]
    b.box(.055,.034,.146,cream,[x,.245,.362])
    b.box(.059,.039,.072,shade,[x,.245,.369])
    b.cyl(.015,.015,.027,ink,[x,.242,.451],[PI*.5,0,0],6)
  }
  for(const s of [-1,1]){
    const x=.105+.217*s
    b.box(.046,.186,.324,walnut,[x,.118,.374])
    b.box(.081,.047,.034,brass,[x,.167,.545])
    b.box(.078,.042,.171,ink,[x,.021,.364])
  }
  b.cyl(.087,.075,.164,0x287e8c,[.535,.087,.453],undefined,12)
  b.cyl(.093,.093,.014,brass,[.535,.171,.453],undefined,12)
  b.cyl(.084,.083,.011,ink,[.535,.175,.453],undefined,12)
  for(let i=0;i<5;i++){
    const x=.535+.071*(i-2),y=.294+.061*(i%3)
    twig(b,i%2?wood:coral,[.527+.019*(i-2),.173,.463],[x,y,.44],.008,.007)
    twig(b,i%2?walnut:brass,[x,y,.44],[x+.012*(i-2),y+.037,.438],.014,.007)
  }
}

const tartan=0x205f66,denim=0x23415d,apron=0xf4c779
function legs(b:Builder){
  const stance=new Builder('indexed')
  for(const s of [-1,1]){
    const x=.133*s,z=-.117*s
    const leg=new Builder('indexed')
    loft(leg,denim,[
      [.126,.064,.061],[.29,.082,.074,0,-.022*z],[.486,.071,.084,-s*.012,.034-.28*z],
      [.553,.076,.087,-s*.017,.032-.47*z],[.793,.092,.114,-s*.032,-.72*z],[.948,.113,.127,-s*.049,-z]
    ],9)
    leg.cyl(.082,.077,.047,tartan,[0,.207,0],undefined,8)
    leg.cyl(.081,.082,.026,cream,[0,.181,0],undefined,9)
    loft(leg,cedar,[[.018,.071,.134,0,.053],[.071,.071,.139,0,.053],
      [.105,.064,.113,0,.034],[.129,.081,.081],[.171,.081,.081]],9)
    leg.cyl(.087,.086,.029,walnut,[0,.153,0],undefined,9)
    loft(leg,ink,[[.001,.068,.128,0,.057],[.031,.073,.138,0,.053]],9)
    leg.box(.086,.026,.077,walnut,[0,.014,-.037])
    for(let i=0;i<3;i++)leg.box(.067,.009,.012,brass,[0,.129-.014*i,.076+.037*i])
    stance.merge(leg,[x,0,z],.16*s)
  }
  b.merge(stance,[hip.x,0,hip.z],2.27)
}

function blouse(b:Builder,colour:number){
  // The folded linen skirt covers the trousers at the hip through the
  // full turn. Paint on the hem picks up the colours of the umbrella.
  const coat=[
    [-.233,.239,.239,-.001,-.012],[-.181,.233,.228,0,-.017],[-.055,.224,.198,0,-.019],
    [.025,.217,.178,0,-.021],[.116,.163,.115,0,0],[.29,.196,.137,0,.036],
    [.467,.213,.113,0,.051],[.533,.117,.077,0,.067],[.542,.022,.023,0,.066]
  ] as const
  loft(b,tartan,coat,12)
  loft(b,denim,[[-.228,.243,.243,0,-.012],[-.21,.241,.24,0,-.014]],12)
  // Follow the coat at the back of the shoulders. The second leather
  // strap passes over the first under a brass stud.
  const back=(x:number,y:number)=>{
    const j=coat.findIndex(r=>r[0]>y)
    const a=coat[j-1],c=coat[j],f=(y-a[0])/(c[0]-a[0])
    const r=lerp(a[1],c[1],f)
    return lerp(a[4],c[4],f)-lerp(a[2],c[2],f)*Math.sqrt(Math.max(0,1-(x/r)**2))
  }
  for(const s of [-1,1]){
    bars(b,leather,[s*.112,.51,.126],[s*.112,.51,-.019],.032)
    surface(b,0xbe7140,1,14,(u,v)=>{
      const y=.504-.378*v,x=(.112-.235*v)*s+.033*(u-.5)
      return [x,y,back(x,y)-.011-.004*s]
    })
    surface(b,apron,12,2,(u,v)=>{
      const y=.097+.037*v
      const a=u*1.67
      return [s*(.184-.015*v)*cos(a),y,-(.14-.016*v)*sin(a)]
    })
    surface(b,apron,1,2,(u,v)=>[(.184-.015*v+.007*u)*s,.097+.037*v,.13*u])
    surface(b,apron,9,1,(u,v)=>[
      s*(.024+.067*sin(u*PI)),.115+.029*sin(u*tau)+.024*(v-.5),-.151-.021*sin(u*PI)
    ])
    surface(b,apron,2,11,(u,v)=>{
      const y=.113-v*(s===1?.195:.23)
      const x=s*(.021+.039*v+.041*(u-.5)+.009*sin(v*6))
      return [x,y,back(x,y)-.031-.009*sin(PI*u)]
    })
  }
  b.ball(.012,brass,[0,.323,back(0,.323)-.017],1,6)
  b.ball(.034,cream,[0,.119,-.151],[1,.8,.71],7)
  const bib=(u:number,v:number):[number,number,number]=>{
    const t=v>.6?.32*(v-.6)/.4:0
    const a=(u-.5)*(2.35-2.03*t)
    const r=.238-.078*v+.036*v*v
    return [sin(a)*r,v*.699-.242+.012*sin(u*7*PI)*(1-v),
      .018+.06*v+cos(a)*(.2-.108*v+.061*v*v)-.03*smooth(.69,1,v)]
  }
  surface(b,apron,14,6,bib)
  surface(b,cream,14,1,(u,v)=>{
    const p=bib(u,.024+v*.027)
    return [p[0],p[1],p[2]+.004]
  })
  for(let j=0;j<13;j++){
    const shade=[indigo,colour,cream,0x50869c][j%4]
    const p=bib(.15+(j*.61)% .71,.08+(j*.494)% .42)
    b.box(.014*(1+j%2),.029*(1+j%3),.007,shade,[p[0],p[1],p[2]+.003],[0,0,j*.521])
  }
  for(const s of [-1,1]){
    const x=.112*s
    bars(b,leather,[x,.367,.185],[x,.458,.171],.031)
    bars(b,leather,[x,.458,.171],[x,.51,.121],.031)
    b.ball(.013,brass,[x,.381,.199],1,5)
    b.ball(.077,tartan,[s*.184,.477,.053],[1,1.11,1.08],7)
  }
  b.box(.136,.128,.024,0xe6974f,[.006,.099,.199])
  b.box(.149,.017,.027,cream,[.006,.16,.204])
  for(let i=-1;i<=1;i++){
    const x=.013+i*.038
    twig(b,i===-1?ruby:walnut,[x,.16,.196],[x+.022*i,.253+.034*i,.217],.005,.011)
  }
  b.cyl(.056,.067,.132,skin,[0,.556,.064],undefined,9)
  loft(b,colour,[[.482,.106,.131,0,.067],[.503,.139,.142,0,.051],[.543,.138,.123,0,.076],
    [.567,.104,.11,0,.059]],12)
  b.ball(.057,colour,[-.089,.497,.151],[.81,1.05,.69],7)
  twig(b,colour,[-.094,.492,.153],[-.122,.302,.219],.036,.013)
  b.box(.065,.018,.014,cream,[-.115,.351,.212],[.25,0,-.08])

  // The far hand steadies a small walnut palette.
  const off=new Builder('indexed')
  twig(off,tartan,[-.849,.471,.366],[-.811,.198,.196],.081,.069,9)
  off.ball(.075,tartan,[-.811,.198,.196],1,7)
  twig(off,cream,[-.807,.197,.196],[-.744,.178,.18],.074,.072)
  twig(off,skin,[-.763,.18,.184],[-.564,.095,.171],.055,.038)
  off.ball(.051,skin,[-.539,.083,.182],[1.39,.66,1],7)
  off.ball(.184,wood,[-.485,.122,.201],[1,.081,.605],12)
  const oils=[colour,white,coral,brass,blue,sky,indigo]
  for(let i=0;i<oils.length;i++){
    const a=-2.13+.623*i
    off.ball(.021,oils[i],[-.486+.131*cos(a),.135,.199+.081*sin(a)],[1,.69,.84],5)
  }
  off.ball(.023,skin,[-.559,.134,.201],[1,.78,.83],6)
  const q=2.27,dx=hip.x,dz=hip.z
  b.merge(off,[-dx*cos(q)+dz*sin(q),0,-dx*sin(q)-dz*cos(q)],-q)
}

const leather=0x884531

function portrait(b:Builder,colour:number){
  loft(b,skin,[
    [.003,.023,.029,0,.041],[.029,.056,.064,0,.03],[.067,.081,.087,0,.014],
    [.122,.09,.096,0,.005],[.177,.092,.096,0,.001],[.219,.067,.078],[.236,.026,.029]
  ],13)
  b.ball(.015,skin,[0,.084,.102],[.83,1.2,.91],7)
  twig(b,skin,[0,.131,.09],[0,.089,.107],.012,.008)
  stem(b,lip,t=>[(t-.5)*.062,.054+.017*(t-.5)**2*2,.099-Math.abs(t-.5)*.011],.0034,7,4)
  for(const s of [-1,1]){
    b.ball(.033,hair,[s*.076,.155,.024],[.87,1.24,1.03],7)
    b.ball(.019,skin,[s*.086,.089,.001],[.79,1.49,.87],6)
    b.ball(.01,brass,[s*.094,.064,.005],1,6)
    b.ball(.014,blue,[s*.094,.047,.004],[.65,1,.71],6)
    b.ball(.019,0xe98164,[s*.049,.081,.083],[1,.41,.28],7)
    twig(b,hair,[s*.017,.136,.098],[s*.059,.14,.079],.006,.003,5)
    twig(b,hair,[s*.059,.14,.079],[s*.073,.134,.06],.003,.001,5)
  }
  b.ball(.116,hair,[0,.123,-.042],[1,1.107,.891],11)
  for(const s of [-1,1]){
    stem(b,hair,t=>[s*(.028+.066*t),.206-.109*t*t,.042+.041*sin(t*PI)-.034*t],
      t=>.039-.02*t,8,7)
    stem(b,lock,t=>[s*(.032+.065*t),.215-.11*t*t,.072+.036*sin(t*PI)-.039*t],
      .007,6,4)
  }
  // A soft paint-spattered beret, asymmetric as it falls over one ear.
  loft(b,colour,[[.168,.113,.119],[.182,.119,.13],[.191,.135,.145,-.011],
    [.221,.151,.141,-.017],[.246,.116,.111,-.021],[.269,.001,.001,-.014]],14)
  b.cyl(.014,.011,.029,ink,[-.017,.269,.002],[0,0,.22],7)
  b.ball(.017,brass,[-.091,.189,.095],1,6)
  for(let i=0;i<4;i++)b.box(.01,.019,.009,cream,[.016+i*.016,.201+.012*(i%2),.135-.004*i],[0,0,.81+i])
}

function locks(b:Builder,colour:number){
  for(const s of [-1,1]){
    const path=(t:number):[number,number,number]=>[
      s*.04*sin(PI*t)+.024*sin(t*6.32),-.266*t,-.069*sin(2.17*t)-.04*t
    ]
    stem(b,s===1?hair:0x452135,path,t=>.044+.018*sin(t*PI)-.034*t*t,10,7)
    stem(b,lock,t=>{
      const p=path(t)
      const r=.044+.018*sin(t*PI)-.034*t*t
      return [p[0]+.792*r*s,p[1],p[2]-.527*r]
    },t=>.008*(1-t*.8),9,5)
  }
  b.ball(.046,colour,[0,-.017,-.026],[1.31,.54,1.21],7)
  for(const s of [-1,1]){
    twig(b,colour,[0,-.021,-.043],[.085*s,-.019,-.058],.016,.031)
    surface(b,colour,2,7,(u,v)=>[
      s*(.057+.025*v+.031*(u-.5)),-.022-.116*v,-.066-.054*v-.011*sin(PI*v)-.005*sin(PI*u)
    ])
  }
}

/** The axis through the wrist is +Z in this frame. The thumb keeps the
 * handle between the first two fingers, just behind the brass ferrule. */
function hand(b:Builder){
  b.ball(.038,skin,[0,0,.029],[1,.78,1.39],8)
  b.ball(.031,skin,[.009,-.004,.057],[1.18,1,1.19],7)
  for(let j=0;j<4;j++){
    const z=.083-j*.014,x=.024-.003*j
    twig(b,skin,[x,.003,z-.021],[x,.013,z],.011,.01)
    twig(b,skin,[x,.013,z],[x-.022,.021-.003*j,z],.01,.008)
  }
  twig(b,skin,[-.031,.003,.034],[-.026,.012,.068],.014,.011)
  twig(b,skin,[-.026,.012,.068],[-.004,.009,.092],.012,.01)
  twig(b,walnut,[0,0,-.034],[0,0,.174],.005,.009)
  twig(b,brass,[0,0,.171],[0,0,.224],.009,.013)
  twig(b,hair,[0,0,.224],[0,0,.238],.013,.01)
  twig(b,white,[0,0,.237],[0,0,.254],.011,.0003)
}

/** A shallow cone from the picture light, with a second broad fill from
 * the row of bulbs. Both fade on approach, stay out of the district's
 * four moving lamp slots, and only touch our own materials. */
function lamplight(w:World,row:Pin[],materials:T.MeshLambertMaterial[]){
  const lamps=row.map(p=>({
    key:new T.Vector3(-.141,1.897,.152).applyMatrix4(p.matrix),
    fill:new T.Vector3(-.48,2.009,.647).applyMatrix4(p.matrix)
  }))
  const key={value:new T.Vector4()},fill={value:new T.Vector3()}
  w.site.move.push(()=>{
    let near=Infinity,index=0
    for(let j=0;j<lamps.length;j++){
      const d=lamps[j].key.distanceToSquared(w.site.focus)
      if(d<near){near=d;index=j}
    }
    const lamp=lamps[index]
    key.value.set(lamp.key.x,lamp.key.y,lamp.key.z,1-smooth(31*31,61*61,near))
    fill.value.copy(lamp.fill)
  })
  for(const mat of materials){
    const prepare=mat.onBeforeCompile
    mat.customProgramCacheKey=()=>'atelier-light-1'
    mat.onBeforeCompile=(shader,r)=>{
      prepare.call(mat,shader,r)
      Object.assign(shader.uniforms,{portraitKey:key,pendants:fill})
      shader.fragmentShader=/*glsl*/`
        uniform vec4 portraitKey;
        uniform vec3 pendants;
        float hood(vec3 offset,vec3 face){
          float d=dot(offset,offset);
          float incident=dot(face,offset)*inversesqrt(.036+d);
          float reach=1.-smoothstep(.03,5.12,d);
          return reach*reach*(.17+.83*max(.0,incident));
        }
      `+shader.fragmentShader.replace('#include <opaque_fragment>',/*glsl*/`
        vec3 clothPoint=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition;
        vec3 weave=transpose(mat3(viewMatrix))*normal;
        vec3 spot=vec3(.85,.593,.311)*hood(portraitKey.xyz-clothPoint,weave);
        vec3 bulbs=vec3(.49,.386,.256)*hood(pendants-clothPoint,weave);
        outgoingLight+=diffuseColor.rgb*(vec3(.06,.039,.037)+(spot+bulbs)*portraitKey.w);
        #include <opaque_fragment>
      `)
    }
  }
}

function canvas(w:World,n:number){
  const map=w.site.texture(study(n))
  const linen=w.site.material(new T.MeshBasicMaterial({map}))
  // World.piece preserves object positions, normals and colours. Work
  // out UVs in metres and catch a little light on the thicker daubs.
  linen.customProgramCacheKey=()=>'street-atelier-2'
  linen.onBeforeCompile=shader=>{
    shader.uniforms.canvasTooth=w.brush.field
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',
      'vMapUv=position.xy/vec2(1.12,.80)+.5;')
    shader.fragmentShader='uniform sampler2D canvasTooth;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',/*glsl*/`
        vec2 weaveUV=vMapUv*vec2(1.12,.8);
        vec4 warp=texture2D(canvasTooth,weaveUV);
        vec4 brush=texture2D(canvasTooth,weaveUV*vec2(.37,.84));
        vec2 stroke=(warp.ba+brush.gb-1.)*vec2(.0047,.0063);
        vec3 dye=texture2D(map,vMapUv+stroke).rgb;
        vec2 nearestEdge=min(vMapUv,1.-vMapUv);
        float lip=smoothstep(.0,.041,min(nearestEdge.x,nearestEdge.y));
        vec2 q=(vMapUv-vec2(.47,.823))*vec2(1.29,1.);
        float pool=1.-smoothstep(.0,1.18,dot(q,q));
        vec3 paintLight=mix(vec3(.43,.405,.38),vec3(.94,.839,.721),pool);
        float ridge=.16*(warp.a-.5)+.18*(brush.b-.5)+.107*(brush.g-.5);
        vec3 oil=dye*paintLight*(.61+.39*lip)*(1.+ridge);
        diffuseColor.rgb=oil+vec3(.030,.025,.021)*max(.0,warp.b+brush.a-1.13);
      `)
  }
  return linen
}

/** All movement and all pigments belong to this address. The parent
 * supplies the sheared pin and the culling distance for the whole stall. */
export function atelier(w:World,pins:Pin[]){
  if(!pins.length)return
  const n=w.place.number,trim=trims[n]??0xdb6334
  const row=w.offset(pins,.44,0,-.066,1,-.356)
  const woodwork=pigment(w,'wood')
  const cloth=pigment(w,'cloth')
  lamplight(w,row,[woodwork,cloth])
  const linen=canvas(w,n)
  const actors:Painter[]=[]
  const pose=(w:World,phase:number,i:number)=>(actors[i]??=new Painter()).at(w.t,phase)
  w.piece('Striped rain fly',row,(b,l)=>{
    shelter(b,l,trim)
    legs(b)
  },{pigment:woodwork,far:95})
  w.piece('En plein air',w.offset(row,0,paper,0),(_b,l)=>{
    l.add(new T.PlaneGeometry(1.12,.8),white)
  },{emission:linen,far:95})
  w.piece('Gold on the water',row,(_b,l)=>{
    surface(l,white,7,1,(u,v)=>[u,(.003+.006*sin(u*PI))*(2*v-1),0],1.3)
  },{far:95,motion:(w,o,f,i)=>{
    const {laid,dry}=pose(w,f,i)
    o.rotation.z=slope
    o.position.set(lerp(paintStart,paintEnd,dry),strokeY+rise*dry,.002)
    o.scale.x=length*(laid-dry)
  }})
  w.piece('Linen apron',row,b=>blouse(b,trim),{far:95,pigment:cloth,motion:(w,o,f,i)=>{
    o.position.copy(hip)
    o.quaternion.copy(pose(w,f,i).torso)
  }})
  w.piece('Street portrait',row,b=>portrait(b,trim),{far:95,pigment:cloth,motion:(w,o,f,i)=>{
    const actor=pose(w,f,i)
    o.position.copy(actor.neck)
    o.quaternion.copy(actor.head)
  }})
  w.piece('Look up',row,b=>{
    for(const s of [-1,1]){
      b.ball(.015,cream,[.037*s,0,.088],[1.11,.73,.61],7)
      b.ball(.01,ink,[.036*s,0,.094],[.97,1,.69],7)
      b.ball(.003,white,[.036*s-.003,.003,.101],1,5,1.3)
      twig(b,hair,[.023*s,.009,.097],[.057*s,.008,.084],.0027,.002)
    }
  },{far:95,pigment:cloth,motion:(w,o,f,i)=>{
    const actor=pose(w,f,i)
    o.quaternion.copy(actor.head)
    o.position.set(0,.11,0).applyQuaternion(actor.head).add(actor.neck)
    o.scale.y=actor.blink
  }})
  w.piece('Ribbon in the wind',row,b=>locks(b,trim),{far:95,pigment:cloth,motion:(w,o,f,i)=>{
    const actor=pose(w,f,i)
    o.position.copy(actor.knot)
    o.quaternion.copy(actor.pony)
  }})
  w.piece('Smock sleeve',row,b=>{
    loft(b,tartan,[[0,.079],[.038,.087],[.131,.072],[.191,.069],[.267,.081],[.314,.067]],10)
    b.ball(.069,tartan,[0,.314,0],1,8)
    b.cyl(.082,.078,.039,denim,[0,.23,0],undefined,9)
    b.cyl(.083,.082,.012,wood,[0,.237,0],undefined,9)
  },{far:95,pigment:cloth,motion:(w,o,f,i)=>{
    const actor=pose(w,f,i)
    o.position.copy(actor.shoulder)
    o.quaternion.copy(actor.upper)
  }})
  w.piece('Rolled cuff',row,b=>{
    loft(b,skin,[[.041,.058],[.11,.054],[.173,.041],[.239,.029],[.263,.029]],9)
    b.cyl(.067,.069,.056,tartan,[0,.037,0],undefined,9)
    b.cyl(.069,.075,.041,cream,[0,.074,0],undefined,9)
    b.cyl(.069,.069,.014,trim,[0,.081,0],undefined,9)
    b.cyl(.036,.038,.019,leather,[0,.23,0],undefined,8)
  },{far:95,pigment:cloth,motion:(w,o,f,i)=>{
    const actor=pose(w,f,i)
    o.position.copy(actor.elbow)
    o.quaternion.copy(actor.lower)
  }})
  w.piece('Sable and ferrule',row,hand,{far:95,pigment:cloth,motion:(w,o,f,i)=>{
    const actor=pose(w,f,i)
    o.position.copy(actor.wrist)
    o.quaternion.copy(actor.brush)
  }})
}
