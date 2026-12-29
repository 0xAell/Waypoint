import * as T from 'three'
import {Builder} from '../core/builder'
import {Rng} from '../core/math'
import {elevation} from '../manhattan/line'
import {vapour} from './air'
import {panels,plaque,type as letter,type Pen} from './lettering'
import {parkEntrances} from './meadow'
import {pin,rod,scatter,type Pin} from './props'
import type {Site} from './site'

export function newsstandSites(){
  return parkEntrances.map((gate,i)=>{
    const z=gate-9.46
    return {x:-11.147,z,y:elevation(z)+.17,kind:i%2===0?'paper':'roast',issue:i%6}
  })
}

const walnut=0x663d27,iron=0x242725,brass=0xba8b4f,oak=0x955233,red=0x92351f,
  chestnut=0x7d3d20,ivory=0xe1d5b5,green=0x22453e
const angle=Math.PI*.5

function stand(){
  const b=new Builder('indexed'),l=new Builder('indexed')
  b.box(2.58,.241,1.126,green,[0,.057,0])
  b.box(2.57,2.171,.117,green,[0,1.151,-.489])
  b.box(2.61,.924,.442,green,[0,.569,.361])
  b.box(2.672,.104,.539,oak,[0,1.052,.379])
  b.box(2.638,.08,.146,walnut,[0,.61,.632])
  for(const y of [.174,.904,2.114])b.box(2.68,.059,.061,brass,[0,y,.609])
  for(const k of [-1,1]){
    b.box(.151,2.231,.901,green,[k*1.199,1.109,-.016])
    b.box(.108,2.294,.145,walnut,[k*1.229,1.136,.496])
    b.box(.113,.75,1.136,oak,[k*1.241,1.613,-.007])
    b.box(.179,.104,1.117,brass,[k*1.241,2.091,-.007])
    b.box(.605,.77,.116,walnut,[k*.901,1.567,.115])
    b.cyl(.041,.061,.831,brass,[k*.561,1.57,.299],undefined,7)
    b.box(.611,.779,.038,green,[k*.901,1.587,.173])
    for(let j=0;j<5;j++){
      b.box(.476,.031,.29,ivory,[k*.853,1.116+.032*j,.482],[0,.043*k*j,0])
    }
    for(const y of [1.279,1.63,1.974])b.box(.65,.023,.216,brass,[k*.905,y,.219])
    l.box(.51,.031,.104,0xffcc78,[k*.767,2.1,.362],undefined,1.76)
  }
  b.box(2.799,.42,1.182,green,[0,2.351,.062])
  for(const y of [2.147,2.582])b.box(2.861,.074,1.286,brass,[0,y,.092])
  b.box(2.81,.104,1.196,green,[0,2.636,.074])
  b.box(2.571,.083,.971,iron,[0,2.73,.042])
  return {b,l}
}

function cart(){
  const b=new Builder('indexed')
  b.box(1.713,.589,.582,red,[0,.711,.229])
  b.box(1.849,.124,.647,walnut,[0,.433,.251])
  b.box(1.884,.114,.703,oak,[0,1,.213])
  for(const y of [.456,.921])b.box(1.852,.053,.666,brass,[0,y,.219])
  for(const side of [-1,1]){
    b.add(new T.TorusGeometry(.369,.043,6,16),iron,[.433,.411,.191+side*.384])
    b.cyl(.085,.085,.176,brass,[.433,.411,.191+side*.384],[angle,0,0],8)
    for(let j=0;j<6;j++)b.box(.038,.718,.036,oak,[.433,.411,.191+side*.372],[0,0,.521*j])
    b.box(.086,.537,.081,iron,[-.657,.267,.237+side*.231])
    b.box(.156,.042,.161,walnut,[-.657,.021,.237+side*.231])
    rod(b,[.828,.946,.225+side*.243],[1.24,.882,.225+side*.243],.041,oak,7)
    b.box(.052,.277,.449,red,[side*.914,.784,.22])
    b.box(.018,.517,.66,red,[side*.947,.774,.221])
  }
  b.cyl(.348,.326,.427,0xba6a36,[-.507,1.243,.166],undefined,14)
  for(const y of [1.111,1.433])b.cyl(.353,.353,.063,lead,[-.507,y,.166],undefined,14)
  b.cyl(.123,.366,.114,brass,[-.507,1.501,.166],undefined,12)
  b.cyl(.052,.094,.316,iron,[-.507,1.683,.166],undefined,9)
  b.cyl(.081,.078,.05,brass,[-.507,1.851,.166],undefined,9)
  b.box(.955,.113,.453,walnut,[.36,1.098,.281])
  const rng=new Rng(77528)
  for(let i=0;i<7;i++)for(let j=0;j<3;j++){
    const x=-.048+.133*i
    b.ball(rng.range(.059,.076),rng.pick([chestnut,0x67412b,0x9e5230,0xaa612f]),
      [x,1.151+(j===1?.041:.011),.12+j*.141],[1,.77,.921],6)
  }
  for(const x of [.721,.798]){
    b.cone(.103,.301,ivory,[x,1.211,.513],[0,0,Math.PI+.082],7)
  }
  return b
}

const lead=0x535958
function attendant(site:Site,spots:Pin[],roast:boolean){
  const b=new Builder('indexed')
  const face=roast?0xa86f4a:0xd09877,jacket=roast?0x564434:0x2e4054,cap=roast?0x373635:0x4a3025
  b.cyl(.212,.193,.614,jacket,[0,1.143,0],undefined,8)
  b.box(.231,.446,.077,roast?0xe4d5bb:0xacaeae,[0,1.17,.159])
  b.box(.117,.059,.072,roast?red:green,[0,1.382,.197])
  b.cyl(.067,.069,.119,face,[0,1.474,0],undefined,7)
  b.ball(.112,face,[0,1.625,.03],[.933,1.216,1],10)
  b.ball(.078,face,[0,1.574,.046],[.992,.99,.971],8)
  b.ball(.027,face,[0,1.622,.148],[.811,1.249,.86],7)
  b.ball(.108,cap,[0,1.65,0],[.985,1.126,.96],8)
  b.box(.067,.009,.014,0x6c3424,[0,1.57,.126])
  if(!roast)b.box(.091,.017,.019,cap,[0,1.589,.143])
  b.ball(.134,cap,[0,1.735,.034],[1.039,.542,1.15],9)
  b.ball(.134,roast?iron:walnut,[0,1.711,.111],[.939,.111,.849],8)
  for(const side of [-1,1]){
    b.box(.031,.009,.011,cap,[side*.042,1.672,.131],[0,0,side*.153])
    b.ball(.013,ivory,[side*.042,1.657,.134],[1.23,.71,.71],6)
    b.ball(.008,0x292421,[side*.041,1.657,.142],1,6)
    b.ball(.026,face,[side*.099,1.627,.028],[.68,1.122,.807],6)
    b.box(.173,.812,.226,0x363033,[side*.106,.503,0])
    b.box(.183,.171,.299,cap,[side*.106,.097,.036])
    rod(b,[side*.147,1.366,0],[side*.273,1.108,.177],.084,jacket,7)
    rod(b,[side*.273,1.108,.177],[side*.195,1.293,.389],.063,jacket,7)
    b.ball(.073,face,[side*.195,1.293,.389],[.869,.971,1.22],7)
  }
  if(roast){
    rod(b,[.181,1.271,.321],[.253,1.293,.53],.018,iron,7)
    b.ball(.091,lead,[.284,1.291,.563],[1.02,.39,1.21],8)
    b.ball(.051,chestnut,[.285,1.347,.542],1,6)
    b.cone(.081,.236,ivory,[-.181,1.301,.414],[0,0,Math.PI+.109],8)
  }else{
    b.box(.419,.22,.016,ivory,[0,1.312,.371],[-.523,0,0])
    for(let j=0;j<11;j++){
      const rise=.091-.017*j
      const y=1.319+rise*.866,z=.381-rise*.5
      if(j===0)b.box(.313,.014,.007,lead,[0,y,z],[-.523,0,0])
      else for(let k=0;k<3;k++){
        b.box(.104-.006*(j%3),.005,.005,lead,[(k-1)*.126,y,z],[-.523,0,0])
      }
    }
  }
  const mat=site.paint.clone()
  mat.onBeforeCompile=s=>{
    s.uniforms.seconds=site.u.seconds
    s.vertexShader='uniform float seconds;\n'+s.vertexShader.replace('#include <begin_vertex>',/*glsl*/`
      #include <begin_vertex>
      float time=seconds+instanceMatrix[3].z*7.03;
      if(position.y>1.48){
        float yaw=.38*sin(1.232*time);
        transformed.xz=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*position.xz;
        transformed.y+=.012*cos(time*1.84);
      }else if(position.z>.194&&position.y>1.05){
        transformed.y+=.096*smoothstep(.194,.327,position.z)*sin(1.29*time);
      }
    `)
  }
  scatter(site,roast?'Street cooks':'News agents',b,mat,spots,{far:76})
}

const reports=['MAIL OVER THE PARK','NIGHT TRAIN ADDED','FALL SALON OPENS','AT THE PICTURES','BRASS IN THE PARK','LATE BUS RETURNS']
function news(g:Pen,i:number){
  const ink='#262723',rng=new Rng(172+i)
  g.fillStyle=['#ded4bd','#efe1c9','#fff4da'][i%3]
  g.fillRect(0,0,256,318)
  g.fillStyle=ink
  for(const y of [4,42,61,112,302])g.fillRect(7,y,242,3)
  letter(g,['The Uptown Sun','The Evening Postage','East Side Record'][i%3],128,25,27,238,ink)
  letter(g,'CITY EDITION   •   OCTOBER 1936   •   THREE CENTS',128,52,11,229,ink,'serif')
  letter(g,reports[i],128,87,34,234,ink,'sans-serif',900)
  g.fillStyle='#888779';g.fillRect(7,118,158,105)
  if(i%2===0){
    for(let j=0;j<13;j++){
      const h=rng.range(19,53)
      g.fillStyle=j%2?'#333429':'#565649'
      g.fillRect(j*12+7,223-h,11,h)
      g.fillStyle='#d2ccad'
      for(let k=0;k<4;k++)g.fillRect(j*12+11,176+k*11,3,3)
    }
    g.fillStyle='#d1cdb6'
    g.beginPath()
    g.ellipse(83,145,65,15,-.129,0,2*Math.PI)
    g.fill()
    g.fillStyle=ink
    g.fillRect(72,157,22,5)
    g.fillRect(133,128,9,23)
  }else{
    for(let j=0;j<7;j++){
      const x=8+j*22
      g.fillStyle=ink;g.fillRect(x,148,22,49)
      g.fillStyle='#e3dac4';g.fillRect(x+2,156,16,19)
      g.fillStyle=ink;g.fillRect(x,184,15,21)
    }
    g.fillRect(7,209,158,6)
  }
  for(let k=0;k<3;k++)for(let y=k<2?227:119;y<299;y+=5){
    g.fillStyle=ink
    g.fillRect(8+k*81,y,rng.range(57,76),2)
  }
}

export function* vendors(site:Site){
  const huts:Pin[]=[],kettles:Pin[]=[],steam:Pin[]=[],clerks:Pin[]=[],cooks:Pin[]=[],papers:Pin[]=[],titles:Pin[]=[]
  for(const {x,y,z,kind,issue} of newsstandSites()){
    if(kind==='paper'){
      huts.push(pin(x,y,z,angle))
      clerks.push(pin(x-.284,y+.131,z,angle))
      titles.push(pin(x+.661,y+2.356,z,angle,[2.691,.371,1],plaque(0,.81)))
      titles.push(pin(x+.064,y+2.356,z-1.407,Math.PI,[1.081,.364,1],plaque(1,.79)))
      for(const side of [-1,1]){
        for(const h of [1.449,1.811])papers.push(pin(x+.217,y+h,z+side*.897,angle,[.271,.307,1],plaque((issue+(side>0?1:3)+(h>1.5?1:0))%6,.55)))
      }
      for(let j=0;j<6;j++)papers.push(pin(x+.621,y+.765,z-.982+j*.393,angle,[.267,.269,1],plaque((issue+j)%6,.57)))
      for(const side of [-1,1]){
        papers.push(pin(x+.06,y+1.611,z-side*1.341,side>0?Math.PI:0,[.553,.694,1],plaque(issue,.56)))
      }
    }else{
      kettles.push(pin(x,y,z,angle))
      cooks.push(pin(x-.311,y+.013,z-.434,angle))
      steam.push(pin(x+.166,y+1.87,z+.507,0,[.467,1.96,1]))
      titles.push(pin(x+.54,y+.693,z+.376,angle,[.829,.245,1],plaque(2,.51)))
      titles.push(pin(x+.217,y+.766,z-.965,Math.PI,[.64,.191,1],plaque(3,.71)))
    }
  }
  const {b,l}=stand()
  scatter(site,'Afternoon editions',b,site.paint,huts,{far:143,cast:true,mirror:true})
  scatter(site,'Kiosk strip lights',l,site.lit,huts,{far:103})
  scatter(site,'Roast chestnuts',cart(),site.paint,kettles,{far:109,cast:true})
  attendant(site,clerks,false)
  attendant(site,cooks,true)
  vapour(site,'Chestnut steam',steam,'steam')
  yield
  panels(site,'Front pages',papers,256,318,3,6,news,81)
  panels(site,'Vendor signs',titles,448,86,1,4,(g,i)=>{
    g.fillStyle=i<2?'#184242':'#902e21'
    g.fillRect(0,0,448,86)
    g.strokeStyle='#d4ab66';g.lineWidth=3;g.strokeRect(4,4,440,78)
    letter(g,['PAPERS   •   3¢','NEWS','HOT CHESTNUTS','A BAG 5¢'][i],224,45,59,417,'#ffe8a7')
  },117)
  return [...huts,...kettles]
}
