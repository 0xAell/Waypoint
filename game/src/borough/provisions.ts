import {Builder} from '../core/builder'
import type {Rng} from '../core/math'
import {PI,bark,brass,chestnut,consoleCase,cream,gold,honey,ink,iron,linen,paper,rod,shelves,sides,signs,steel,tag,till,walnut,wood,workTop,type Kit} from './joinery'

const roast=['#d88c38','#be692d','#e6a549','#c8824a','#ad582a']
const produce=['#ab3024','#71943f','#ef9923','#c5aa42','#c64e24','#78323a']
const china='#f4e7ca',coffee='#351b13'

export function cup(b:Builder,x:number,y:number,z:number,hot=true){
  b.cyl(.049,.034,.097,china,[x,y+.049,z],undefined,11)
  b.cyl(.051,.051,.008,china,[x,y+.097,z],undefined,12)
  b.cyl(.044,.044,.004,hot?coffee:linen,[x,y+.101,z],undefined,11)
  if(hot){
    b.cyl(.026,.026,.005,'#bd8553',[x,y+.103,z],undefined,11)
    b.ball(.008,cream,[x,y+.106,z],[1.26,.35,1.94],6)
  }
  b.torus(.023,.007,china,[x+.043,y+.062,z],[0,0,-PI*.5],PI)
}

// Rack batches are made a tray at a time, with individually scored
// rolls, fruit tarts, round rye loaves or small iced cakes.
function bake(b:Builder,rng:Rng,x:number,y:number,z:number,batch:number){
  const crust=rng.pick(roast),size=rng.range(.91,1.017)
  if(batch===0||batch===4){
    b.ball(size,crust,[x,y+.046,z],[.106,.062,.079],9)
    for(const dx of [-.045,0,.045])b.box(.012,.008,.059,paper,[x+dx,y+size*.102-Math.abs(dx)*.118,z],
      [0,.39,-dx*4.61])
    if(batch===4)for(let j=0;j<9;j++){
      const u=rng.range(-.067,.067),v=rng.range(-.035,.034)
      const h=.046+.06*Math.sqrt(Math.max(0,size-(u/.106)**2-(v/.079)**2))
      b.box(.008,.006,.007,ink,[x+u,y+h,z+v])
    }
  }else if(batch===1){
    b.cyl(.088,.088,.052,crust,[x,y+.027,z],undefined,12)
    b.cyl(.079,.079,.009,'#f5d796',[x,y+.056,z],undefined,11)
    for(let i=0;i<7;i++){
      const a=i*2*PI/7
      b.cone(.022,.041,i%2?'#922d29':'#dc5945',[x+Math.cos(a)*.049,y+.082,z+Math.sin(a)*.049],[.13,a,.148],6)
    }
    b.cone(.029,.038,china,[x,y+.081,z],undefined,7)
  }else if(batch===2){
    const fruit=rng.pick(['#dcaf50','#c73933','#673c44','#55251f'])
    b.cyl(.081,.081,.058,crust,[x,y+.031,z],undefined,11)
    b.cyl(.082,.082,.023,china,[x,y+.068,z],undefined,11)
    b.cyl(.076,.076,.007,fruit,[x,y+.083,z],undefined,11)
    b.cone(.03,.046,paper,[x,y+.108,z],undefined,8)
  }else{
    b.ball(size,crust,[x,y+.056,z],[.097,.079,.102],10)
    for(const side of sides)b.box(.078,.014,.013,honey,[x,y+.129*size,z+side*.022],[0,side*.68,0])
  }
}

function tray(b:Builder,rng:Rng,x:number,y:number,z:number,w:number,d:number,kind:number){
  const n=Math.max(1,Math.floor(w/.241)),rows=Math.min(2,Math.max(1,Math.floor(d/.21)))
  b.box(w,.024,d,steel,[x,y+.013,z])
  b.box(w-.024,.006,d-.017,paper,[x,y+.027,z])
  for(const s of sides)b.box(w,.041,.012,iron,[x,y+.021,z+s*d*.5])
  for(let i=0;i<n;i++)for(let j=0;j<rows;j++)
    bake(b,rng,x+w*((i+.5)/n-.5),y+.03,z+d*((j+.5)/rows-.5),kind)
}

export function pastryCase(k:Kit){
  const {b,w,h,d,tint,lit,clear,rng}=k
  const base=h*.293
  b.box(w,base,d,tint,[0,.5*base,0])
  b.box(w+.021,.022,d+.027,brass,[0,base,0])
  b.box(w-.024,h-base,.041,bark,[0,(base+h)*.5,-d*.5+.027])
  for(const side of sides){
    const x=side*(w*.5-.029)
    b.box(.043,h,d,walnut,[x,h*.5,0])
    b.box(.047,h,.073,brass,[x,h*.5,d*.5-.035])
  }
  for(let i=0;i<2;i++){
    const y=base+.043+(h-base)*i*.47
    b.box(w-.056,.029,d-.082,'#655540',[0,y,-.012])
    const sections=Math.max(1,Math.round(w/.83))
    for(let j=0;j<sections;j++){
      const width=(w-.11)/sections,x=width*(j-(sections-1)*.5)
      tray(b,rng,x,y+.014,Math.max(0,(d-.56)*.45),width-.046,Math.min(.471,d-.116),(j+i*3+1)%5)
      tag(b,x+width*.22,y+.063,d*.5-.082)
    }
    lit.box(w-.188,.017,.015,'#ffd493',[0,y+(h-base)*.363,d*.35],undefined,1.42)
  }
  clear.box(w-.09,h-base-.059,.009,'#738995',[0,(h+base)*.5,d*.5-.013])
  b.box(w+.034,.052,d+.025,chestnut,[0,h-.029,0])
  b.box(w+.052,.012,d+.032,gold,[0,h-.049,0])
}

export function breadRack(k:Kit){
  const {w,d,h,b,rng}=k
  const groups=Math.max(1,Math.round(w/1.09))
  const width=(w-.129)/groups
  shelves(k,4,(i,y)=>{
    for(let j=0;j<groups;j++){
      const x=width*(j-(groups-1)*.5)
      tray(b,rng,x,y,.011,width-.042,d-.079,(j+i+3)%5)
      tag(b,x,y+.002,d*.5+.019)
    }
  },chestnut)
  if(w>1.5&&k.e.height>h+.54){
    for(const s of sides){
      const x=w*.291*s
      b.cyl(.137,.105,.249,'#b98955',[x,h+.124,0],undefined,11)
      for(let i=0;i<5;i++){
        b.cyl(.142,.142,.014,honey,[x,h+.209+i*.011,0],undefined,11)
        const shift=.039*(i-2)
        b.cyl(.033,.033,.29,rng.pick(roast),[x+shift,h+.319,shift*.21],[.06,0,-shift*2.42],8)
        b.ball(.035,rng.pick(roast),[x+shift*1.34,h+.458,shift*.21-.009],[1,1.28,1],7)
      }
    }
  }
}

function beans(b:Builder,x:number,y:number,z:number,c:string){
  b.box(.146,.244,.088,c,[x,y+.122,z])
  b.box(.151,.026,.061,honey,[x,y+.244,z],[.144,0,0])
  b.box(.112,.112,.011,paper,[x,y+.14,z+.044])
  b.cyl(.031,.031,.013,coffee,[x,y+.147,z+.051],[PI*.5,0,0],9)
  b.box(.066,.011,.013,c,[x,y+.102,z+.051])
}

function bottle(b:Builder,x:number,y:number,z:number,c:string,milk=false){
  const r=milk?.049:.028,liquid=milk?cream:'#4a3528'
  b.cyl(r,r,.18,liquid,[x,y+.091,z],undefined,9)
  b.cyl(.022,r,.038,liquid,[x,y+.199,z],undefined,9)
  b.cyl(.019,.019,.052,liquid,[x,y+.242,z],undefined,8)
  b.cyl(.022,.022,.018,c,[x,y+.267,z],undefined,8)
  b.cyl(r+.002,r+.002,.092,paper,[x,y+.111,z],undefined,9)
  b.cyl(r+.003,r+.003,.023,c,[x,y+.117,z],undefined,9)
}

export function coffeeRack(k:Kit){
  const {w,d,b,rng}=k
  shelves(k,4,(i,y)=>{
    const cups=i===2,count=Math.max(1,Math.floor((w-.109)/(cups?.204:i===3?.138:.209)))
    for(let j=0;j<count;j++){
      const x=(w-.121)*((j+.5)/count-.5),z=d*.5-.123
      if(cups){
        b.cyl(.059,.063,.19,china,[x,y+.096,z],undefined,9)
        for(let n=0;n<4;n++)b.cyl(.065,.065,.013,n===3?brass:linen,[x,y+.047*n+.043,z],undefined,9)
      }else if(i===3)bottle(b,x,y,z,rng.pick(signs))
      else beans(b,x,y,z,j%4===1?'#335477':rng.pick(signs))
    }
  })
}

export function espresso(k:Kit,x:number,y:number,z:number){
  const {b,lit,tint}=k
  b.box(.57,.073,.322,steel,[x,y+.046,z])
  b.box(.534,.321,.178,tint,[x,y+.187,z-.076])
  b.box(.59,.146,.288,steel,[x,y+.339,z-.016])
  b.box(.57,.069,.021,iron,[x,y+.354,z+.13])
  b.box(.531,.011,.143,ink,[x,y+.084,z+.08])
  for(let i=0;i<10;i++)b.box(.01,.011,.129,steel,[x+.05*(i-4.5),y+.089,z+.081])
  for(const s of sides){
    const u=x+s*.127
    b.cyl(.053,.053,.058,brass,[u,y+.244,z+.074],undefined,12)
    b.cyl(.031,.031,.037,ink,[u,y+.197,z+.11],[PI*.5,0,0],9)
    rod(b,[u,y+.222,z+.091],[u+.086*s,y+.205,z+.206],.014,ink)
    b.cyl(.038,.031,.064,paper,[u,y+.129,z+.088],undefined,9)
    b.cyl(.018,.018,.017,ink,[x+s*.227,y+.355,z+.145],[PI*.5,0,0],9)
    lit.box(.047,.012,.009,s>0?'#ffbe61':'#7fcb89',[u,y+.356,z+.148],undefined,1.28)
  }
  for(let j=0;j<5;j++)b.cyl(.034,.043,.067,paper,[x+(j-2)*.09,y+.445,z+.047],undefined,8)
  rod(b,[x+.259,y+.267,z+.056],[x+.321,y+.116,z+.144],.012,steel)
}

export function crate(b:Builder,rng:Rng,x:number,y:number,z:number,w:number,d:number,c:string){
  b.box(w,.031,d,wood,[x,y+.015,z])
  for(const s of sides){
    for(let j=0;j<2;j++){
      b.box(w,.047,.016,honey,[x,y+.046+j*.056,z+s*(d-.015)*.5])
      b.box(.019,.047,d,wood,[x+s*w*.48,y+.046+j*.056,z])
    }
  }
  const n=Math.max(1,Math.floor((w-.026)/.118)),rows=Math.max(1,Math.floor((d-.029)/.118))
  for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
    const dx=x+(w-.046)*((i+.5)/n-.5),dz=z+(d-.04)*((j+.5)/rows-.5)
    const height=rng.range(.103,.153)
    b.ball(.057,c,[dx,y+height,dz],[1,1.052,1],6,rng.range(.78,1.19))
    if((i+j)%3===0){
      b.box(.007,.032,.008,bark,[dx,y+height+.064,dz],[.08,0,.231])
      b.box(.036,.006,.016,'#477743',[dx+.018,y+height+.07,dz],[0,.185,.438])
    }
  }
}

export function market(k:Kit){
  const {b,w,d,h,rng,p}=k
  if(p.part==='case'){
    shelves(k,4,(i,y)=>{
      if(i===2){
        const n=Math.floor((w-.12)/.144)
        for(let j=0;j<n;j++)bottle(b,(w-.12)*((j+.5)/n-.5),y,d*.5-.107,j%2?'#557397':'#b03b31',true)
      }else{
        const n=Math.max(1,Math.floor((w-.101)/.589)),width=(w-.104)/n
        for(let j=0;j<n;j++){
          const x=width*(j-(n-1)*.5)
          crate(b,rng,x,y,.031,width-.024,Math.min(.346,d-.091),produce[(j+i)%6])
          tag(b,x,y+.011,d*.5+.019)
        }
      }
    },wood)
  }else{
    workStand(k)
    const n=w>1.55?3:2
    for(let i=0;i<n;i++)for(const side of sides)
      crate(b,rng,w*((i+.5)/n-.5),h,side*d*.25,w/n-.033,d*.46,rng.pick(produce))
  }
}

function workStand(k:Kit){
  const {b,w,h,d,tint}=k
  b.box(w-.09,h-.167,d-.081,tint,[0,h*.5,0])
  for(const p of sides){
    b.box(w,.065,d,walnut,[0,h*.5+p*(h-.067)*.5,0])
    for(const s of sides)b.box(.057,h,.074,wood,[s*(w-.067)*.5,h*.5,p*(d-.074)*.5])
  }
  const n=Math.ceil(w/.091)
  for(let i=0;i<n;i++)b.box(w/n-.008,h-.201,.03,wood,[w*((i+.5)/n-.5),h*.5,d*.5-.028])
}

export function groceryDesk(k:Kit){
  const {b,w,h,d,rng}=k
  consoleCase(k,'#45564b',wood)
  till(b,-w*.27,h,-.013,k.e.id)
  const x=w*.237
  b.box(.283,.138,.25,'#8d392c',[x,h+.07,0])
  b.cyl(.093,.093,.051,steel,[x,h+.143,.102],[PI*.5,0,0],18)
  b.cyl(.078,.078,.056,paper,[x,h+.144,.109],[PI*.5,0,0],18)
  b.box(.006,.071,.009,ink,[x+.013,h+.171,.139],[0,0,-.57])
  b.cyl(.052,.052,.093,iron,[x,h+.194,0],undefined,10)
  b.cyl(.159,.138,.057,steel,[x,h+.261,0],undefined,13)
  for(let i=0;i<3;i++)b.ball(.057,produce[i],[x+(i-1)*.092,h+.321,.012],1,7)
  if(w>=2.1){
    crate(b,rng,0,h,.047,.48,d*.54,produce[0])
    for(let k=0;k<6;k++)b.box(.196,.008,.257,honey,[w*.407,h+.014+k*.009,.01],[0,rng.range(-.089,.084),.01])
  }
}

export function cafeDesk(k:Kit){
  const {w,h,b,rng,e}=k
  if(e.kind==='bakery')pastryCase(k)
  else consoleCase(k,k.tint,walnut)
  till(b,-w*.273,h,.034,e.id)
  if(w>1.59){
    if(e.kind==='cafe')espresso(k,w*.257,h,-.071)
    else tray(b,rng,w*.29,h,.024,.568,.37,2)
    for(let j=0;j<Math.min(3,Math.floor(w/.76));j++){
      const x=(j-1)*.157
      b.cyl(.077,.077,.011,paper,[x,h+.011,.142],undefined,12)
      cup(b,x,h+.016,.142)
    }
  }else cup(b,w*.29,h,.048)
}

export function teaStand(k:Kit){
  const {b,w,d,h,rng,clear}=k
  workStand(k)
  b.box(w-.057,.027,d-.062,cream,[0,h+.013,0])
  const x=-w*.181
  b.cyl(.147,.168,.047,brass,[x,h+.043,.061],undefined,16)
  b.cyl(.037,.039,.132,brass,[x,h+.118,.061],undefined,10)
  b.cyl(.236,.214,.029,cream,[x,h+.183,.061],undefined,22)
  for(let i=0;i<3;i++){
    b.cyl(.181,.181,.047,i===2?'#5a2c21':'#e2bb76',[x,h+.226+i*.057,.061],undefined,22)
    b.cyl(.181,.181,.013,paper,[x,h+.251+i*.057,.061],undefined,22)
  }
  for(let i=0;i<12;i++){
    const a=i*PI/6
    b.ball(.024,i%2?'#c34a36':'#6f3636',[x+.144*Math.cos(a),h+.389,.061+.144*Math.sin(a)],1,6)
  }
  clear.lathe([[.219,0],[.219,.154],[.211,.221],[.18,.253],[.115,.291],[.067,.309],[.021,.314]],
    '#a2bcc1',[x,h+.204,.061],undefined,21)
  b.ball(.033,gold,[x,h+.532,.061],[1,1.21,1],9)
  for(const side of sides)tray(b,rng,w*.242,h+.031,side*d*.214,w*.361,d*.369,side===1?2:1)
}

export function breadCart(k:Kit){
  const {b,w,h,d,rng}=k
  workTop(k,honey,walnut)
  for(const side of sides){
    const mid=side*w*.238
    b.box(w*.407,.036,d*.791,wood,[mid,h+.018,0])
    for(let i=0;i<4;i++)for(const s of sides){
      const y=h+.057+i*.048
      b.box(w*.417,.041,.023,honey,[mid,y,s*d*.381])
      b.box(.026,.041,d*.771,wood,[mid+s*w*.196,y,0])
    }
    for(let i=0;i<6;i++){
      const x=mid+.124*((i%3)-1),z=d*(i>2?-.187:.187)
      const length=rng.range(.424,.736)
      b.cyl(.057,.057,length,rng.pick(roast),[x,h+length*.491,z],[side*.176,.089,-.074],9)
      b.ball(.057,rng.pick(roast),[x+.021,h+length*.964,z+side*.176*length*.5],[1,1.41,1],8)
      for(let j=0;j<3;j++)b.box(.047,.011,.009,paper,[x+.014,h+length*(.59+j*.126),z+.059+side*.176*length*(.09+j*.126)],[0,.038,.407])
    }
    tag(b,mid,h+.121,d*.407,.253)
  }
}
