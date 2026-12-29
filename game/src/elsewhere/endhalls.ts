import {Shape} from 'three'
import {Builder} from '../core/builder'
import {rod,type V} from './props'
import type {Place} from './atlas'

const pi=Math.PI
const iron=0x242d36,zinc=0x809296,ivory=0xefe9dc,gold=0xc78c34,brass=0xdcad5e
const glass=0x284852,cream=0xffe296,aqua=0x64fffb,ruby=0xc44529,snow=0xf6fbff
const sides=[-1,1]
const front:V=[pi*.5,0,0],across:V=[0,0,pi*.5]
interface Works {hub:V; rate:number}
interface Yard {
  body:Builder
  lights:Builder
  part:Builder
  lit:number
}

function station({body:b,lights:l,part,lit}:Yard):Works{
  const face=0xcbb394,stone=0xa98e70,copper=0x487768
  b.box(41,13.45,13.22,stone,[0,6.707,-29.11])
  b.box(16.23,18.93,13.81,face,[0,9.44,-29.14])
  b.box(14.44,2.17,13.92,copper,[0,19.524,-29.15])
  b.box(17.14,.569,14.72,stone,[0,19.043,-29.17])
  b.box(42,.473,13.83,ivory,[0,13.62,-29.11])
  b.box(41.6,.219,14.231,iron,[0,13.176,-29.11])
  for(const s of sides){
    for(let i=0;i<4;i++){
      const x=(9.67+i*3.05)*s
      b.box(2.4,10.2,.18,iron,[x,6.45,-22.481])
      for(let j=0;j<3;j++){
        l.box(1.93,2.9,.341,j===1?cream:glass,[x,3.123+3.14*j,-22.306],undefined,j===1?.59*lit:.91)
      }
      b.box(.13,10.19,.281,copper,[x,6.49,-22.029])
      b.box(.371,12.07,.71,face,[x-1.417*s,6.76,-22.437])
      b.box(.491,.873,.649,ivory,[x-1.417*s,11.79,-22.301])
    }
    b.box(12.3,.247,.48,face,[14.376*s,11.51,-22.193])
    b.box(12.3,1.77,.683,face,[14.376*s,.896,-22.213])
    b.box(1.041,17.314,1.026,stone,[7.364*s,9,-21.9])
    b.box(.52,17.314,.551,brass,[7.364*s,9,-21.491])
    b.cyl(.28,.39,5.9,brass,[5.469*s,2.973,-18.416],undefined,8)
    b.cyl(.47,.47,.7,iron,[5.469*s,.388,-18.416],undefined,8)
    b.cyl(.111,.199,10.09,iron,[9.417*s,5.105,-14.983],undefined,7)
    l.ball(.53,cream,[9.417*s,10.223,-14.983],1,9,lit)
  }
  // Fan window and radiating brass glazing bars.
  b.cyl(5.19,5.19,.48,copper,[0,11.219,-22.233],front,32)
  l.cyl(4.81,4.81,.484,cream,[0,11.219,-21.974],front,32,.52*lit)
  for(let j=0;j<18;j++){
    const a=j*pi/18
    b.box(9.79,j%3===0?.22:.078,.359,iron,[0,11.219,-21.664],[0,0,a])
  }
  b.torus(3.24,.174,iron,[0,11.219,-21.495])
  b.cyl(1.576,1.576,.576,brass,[0,11.219,-21.442],front,20)
  b.cyl(1.32,1.32,.476,iron,[0,11.219,-21.162],front,20)
  for(const s of sides)b.box(1.78,1.78,.306,brass,[0,11.219,-20.869],[0,0,s>0?0:pi/4])
  b.box(14,.452,4.76,copper,[0,5.793,-20.137])
  for(let j=-5;j<=5;j++){
    const x=j*1.1
    b.box(1.13,5.511,.72,iron,[x,2.755,-22.103])
    l.box(.928,4.424,.513,j%3?cream:brass,[x,2.876,-21.722],undefined,.711*lit)
    b.box(1.12,.288,.66,copper,[x,2.88,-21.549])
  }
  for(const x of [-5.72,5.72]){
    b.box(.173,5.858,.151,gold,[x,2.989,-18.198])
    l.box(.488,.437,3.477,cream,[x,5.548,-20.197],undefined,lit)
  }
  for(let j=-7;j<=7;j++)l.ball(.111,cream,[.889*j,5.828,-17.736],1,6,lit)
  // The company globe revolves on a vertical spindle.
  b.cyl(1.52,2.61,1.27,copper,[0,21.203,-24.93])
  b.cyl(.15,.15,8.529,gold,[0,25.072,-24.93])
  l.ball(.367,cream,[0,29.402,-24.93],1,8,lit)
  part.ball(2.98,glass,[0,0,0],1,12)
  for(let k=0;k<4;k++)part.torus(3,.115,brass,[0,0,0],[0,pi*k/4,0])
  part.torus(3,.174,gold,[0,0,0],front)
  part.torus(3.58,.148,gold,[0,0,0],[pi*.36,0,0])
  return {hub:[0,25.29,-24.93],rate:.571}
}

function conservatory({body:b,lights:l,part,lit}:Yard):Works{
  const metal=0x316d79,pine=0x48815b
  b.box(33.61,4.32,14.7,glass,[0,2.15,-29.481])
  // A glazed, ribbed barrel roof below the suspended return loop.
  for(let j=0;j<24;j++){
    const a=(j+.5)*pi/24
    const x=16.622*Math.cos(a),y=4.214+7.911*Math.sin(a)
    const pitch=Math.atan2(-7.911*Math.cos(a),16.622*Math.sin(a))
    const face:V=[0,0,pitch]
    const length=Math.hypot(16.622*Math.sin(a),7.911*Math.cos(a))*pi/24+.068
    b.box(length,.473,15.167,j%5===2?0x98d9dc:0x67aebe,[x,y,-29.413],face)
    b.box(length+.046,.589,.597,ivory,[x,y,-21.731],face)
    if(j%2)l.box(length,.177,.151,aqua,[x,y-.446,-21.676],face,lit)
    b.box(.143,.794,15.621,ivory,[x,y,-29.587],face)
  }
  for(let j=-15;j<=15;j++){
    const x=1.037*j
    const h=3.87+7.705*Math.sqrt(1-(x/16.031)**2)
    const leaf=j%3===0?0x346960:j%3===1?0x2e8292:0x448e85
    b.box(1.041,h-.161,.211,leaf,[x,h*.5,-22.137])
    if(j%3!==1){
      const height=(.59+.168*Math.cos(j*4.131))*h
      b.ball(.61,pine,[x,height*.63,-21.973],[1,height*.66,1],6)
    }
    b.box(.129,h,.254,ivory,[x+.514,h*.5,-22.026])
  }
  for(const s of sides){
    b.box(12,.324,1.124,ivory,[s*11.17,4.661,-21.891])
    l.box(12,.174,.217,aqua,[s*11.17,4.422,-21.259],undefined,lit)
    for(let j=0;j<3;j++){
      const x=s*(10.7+j*2.7)
      b.cyl(.779,1.013,1.322,ivory,[x,.721,-17.46])
      b.cyl(.69,.713,.066,0x665941,[x,1.384,-17.46],undefined,9)
    }
    rod(b,[s*6.6,.151,-18.164],[s*9.4,6.126,-18.938],.211,metal)
    rod(l,[s*6.516,.151,-17.987],[s*9.316,6.126,-18.761],.083,aqua)
  }
  b.box(12.28,6.91,1.74,metal,[0,3.443,-21.192])
  for(let i=-5;i<=5;i++){
    b.box(.89,5.28,.334,glass,[i,2.679,-20.317])
    l.box(.77,.19,.473,aqua,[i,4.338,-20.14],undefined,lit)
  }
  for(let j=0;j<3;j++)b.box(15.62+j,.186,4.92,ivory,[0,5.842+.331*j,-20.497])
  b.cyl(.135,.211,3.81,gold,[0,8.655,-19.28])
  part.torus(2,.143,ivory,[0,0,0],front)
  for(let j=0;j<6;j++){
    const a=j*pi/3,x=Math.cos(a),z=Math.sin(a)
    part.ball(.716,j%2?brass:ivory,[1.439*x,0,1.439*z],[.777,1.937,.777],8)
    rod(part,[0,0,0],[2*x,0,2*z],.088,metal,6)
  }
  return {hub:[0,9.163,-19.28],rate:1.383}
}

function mountain({body:b,lights:l,part,lit}:Yard):Works{
  const timber=0x7f4930,dark=0x452f2c,bark=0x5d4031,lead=0x3c525e
  const gable=new Shape()
  gable.moveTo(-14.186,7.21)
  gable.lineTo(14.186,7.21)
  gable.lineTo(0,14.73)
  gable.closePath()
  b.extrude(gable,14.533,bark,[0,0,-35.58])
  b.box(28.71,7.364,9.73,timber,[0,3.682,-30.789])
  for(const s of sides)b.box(7.23,7.364,5.16,timber,[s*10.74,3.682,-23.365])
  b.box(15.16,6.72,4.17,dark,[0,3.346,-24.341])
  for(const s of sides){
    for(let j=0;j<18;j++)b.box(6.74,.271,.21,j%3===0?bark:timber,[s*3.634,.216+j*.31,-22.174])
    for(const y of [.671,4.913])b.box(6.82,.161,.127,lead,[s*3.657,y,-21.982])
    for(const t of [.353,6.867])b.box(.141,5.5,.107,dark,[s*t,2.83,-21.93])
    rod(b,[s*.438,.407,-21.936],[s*6.78,2.163,-21.936],.105,bark,4)
    b.box(.181,.139,.118,zinc,[s*.67,1.926,-21.824])
    b.box(6.83,.108,.16,lead,[s*3.79,.28,-22.023])
    for(let j=0;j<3;j++){
      const x=s*(1.56+2.127*j)
      b.box(1.813,1.394,.226,iron,[x,3.13,-22.04])
      l.box(1.618,1.172,.429,cream,[x,3.13,-21.867],undefined,lit)
      b.box(.113,1.317,.506,lead,[x,3.13,-21.681])
      b.box(1.662,.111,.507,lead,[x,3.13,-21.684])
    }
    for(const x of [1.11,7.24,13.54]){
      b.box(.489,7.091,.621,dark,[s*x,3.583,-20.607])
      rod(b,[s*x,4.169,-20.437],[s*(x-2.193),6.776,-20.437],.149,bark,5)
    }
    for(let j=0;j<7;j++){
      const x=s*(7.897+j)
      b.box(.871,2.343,.173,bark,[x,3.359,-20.738])
      l.box(.718,1.756,.364,j%2?snow:cream,[x,3.621,-20.564],undefined,.682*lit)
    }
    b.box(7.31,.259,.832,bark,[s*10.697,2.645,-20.537])
    b.box(7.4,.149,.891,snow,[s*10.697,2.832,-20.483])
    // Two pitched roofs and a recessed loading bay beneath the ridge.
    const a:V=[0,0,-s*.481]
    b.box(17.889,.672,18.467,dark,[s*7.879,10.981,-26.867],a)
    b.box(16.491,.862,.617,timber,[s*7.397,10.348,-20.638],a)
    b.box(18.3,.541,18.622,snow,[s*8.028,11.481,-26.866],a)
    for(let j=0;j<7;j++){
      const w=27.723-j*4.124
      if(s>0)b.box(w,.981,14.966,j%2?timber:bark,[0,7.674+j*.901,-28.194])
      b.box(1.37-j*.139,.723,.126,dark,[s*(1.514-j*.153),7.731+j*.903,-20.635])
    }
    rod(b,[s*15.197,7.255,-18.145],[0,14.123,-18.145],.219,timber,6)
    b.box(15.285,.421,.311,dark,[s*7.53,7.419,-18.182])
    b.box(.421,6.27,.471,bark,[s*7.121,3.277,-18.417])
    rod(b,[s*7.121,3.913,-18.417],[s*4.268,6.842,-18.417],.194,bark,5)
    for(const j of [9.626,12.545]){
      b.cyl(.08,.08,1.392,iron,[s*j,6.589,-18.153],undefined,6)
      l.cyl(.316,.216,.91,cream,[s*j,5.642,-18.153],undefined,7,lit)
      b.cyl(.131,.52,.412,iron,[s*j,6.087,-18.153],undefined,7)
    }
    for(const x of [9.29,11.81,14.68])b.ball(1.34,snow,[x*s,.178,-13.61],[1.453,.62,.766],7)
  }
  for(let j=-6;j<=6;j++){
    const h=5.116-.673*Math.abs(j)
    b.box(.557,h,.257,dark,[j*1.781,7.685+h*.5,-18.121])
  }
  b.box(15.1,.381,4.81,dark,[0,5.784,-20.21])
  b.box(15.159,.176,4.86,snow,[0,6.059,-20.243])
  b.cyl(.115,.193,7,iron,[0,16.261,-19.993],undefined,6)
  for(let k=0;k<5;k++)b.cyl(.159,.159,.44,k%2?ivory:ruby,[0,15.781+.441*k,-19.993],undefined,6)
  for(const s of sides){
    rod(b,[s*2.61,13.597,-19.993],[0,17.471,-19.993],.042,iron,5)
    b.box(.511,.208,.187,zinc,[s*.26,18.409,-19.993])
  }
  l.ball(.246,ruby,[0,19.97,-19.993],1,8,lit)
  for(let j=0;j<3;j++){
    const x=1.904*Math.sin(2*pi*j/3),z=1.904*Math.cos(2*pi*j/3)
    rod(part,[0,0,0],[x,0,z],.081,zinc,5)
    part.ball(.445,ruby,[x,0,z],1,8)
  }
  return {hub:[0,18.943,-19.993],rate:3.871}
}

function refinery({body:b,lights:l,part,lit}:Yard):Works{
  const ironstone=0x7d4a3f,steel=0x625354,seal=0x311f23
  b.box(28.81,8.17,15.23,steel,[0,4.089,-28.401])
  b.box(14.95,6.039,3.45,seal,[0,3.023,-19.901])
  for(const s of sides){
    b.box(7.149,5.122,.248,ironstone,[s*3.631,2.66,-18.087])
    for(let j=0;j<9;j++)b.box(6.814,.276,.164,j%2?steel:gold,[s*3.61,.487+.548*j,-17.946])
    b.box(.866,5.632,.348,steel,[s*5.287,2.939,-17.984])
    b.box(.429,5.632,.379,ivory,[s*5.287,2.939,-17.777])
    l.box(.24,4.78,.545,0xff9917,[s*.3,2.779,-17.879],undefined,lit)
    for(const y of [1,4.791])b.box(2.912,.39,.41,zinc,[s*5.265,y,-17.694])
    const ht=s<0?18.82:13.52
    for(let j=0;j<2;j++){
      const x=s*(9.337+j*4.87),h=ht*(j?1.283:1)
      b.cyl(2.19,2.19,h,j?ivory:steel,[x,h*.5,-23.62])
      b.ball(2.19,j?ivory:steel,[x,h,-23.62],[1,.91,1],12)
      for(const a of [.167,.54,.859,.969])b.cyl(2.27,2.27,.678,j?ruby:zinc,[x,h*a,-23.62])
      b.cyl(.509,.751,1.163,zinc,[x,h+2.297,-23.62])
      l.ball(.316,0xff4e18,[x,h+3.21,-23.62],1,8,lit)
      for(const v of [-1,1])b.cyl(.136,.136,h*.89,gold,[x+v*.376,h*.467,-21.211],undefined,7)
      for(let k=1;k<12;k++)b.box(1.119,.098,.116,zinc,[x,1.394+k*.613,-21.038])
    }
    b.box(1.399,8.45,2.189,ivory,[s*7.728,4.219,-18.978])
    b.box(.438,8.553,.52,ruby,[s*7.728,4.266,-17.852])
    for(let k=0;k<4;k++)l.box(.63,.269,.32,0xff6c16,[s*7.728,4.89+.53*k,-17.481],undefined,lit)
    rod(b,[s*11.484,.08,-14.746],[s*7.693,6.179,-17.89],.346,ironstone,6)
    b.box(8.314,.789,.931,iron,[s*11.49,7.921,-18.683])
    b.cyl(.581,.581,6.6,gold,[s*11.61,8.746,-19.093],across,8)
  }
  b.box(15.62,1.081,2.99,ironstone,[0,7.885,-19.942])
  b.box(10.191,6.98,7.82,iron,[0,11.591,-24.21])
  b.cyl(3.953,3.953,1.724,ruby,[0,12.163,-20.679],front,16)
  b.cyl(3.447,3.447,2.381,zinc,[0,12.163,-20.29],front,22)
  b.cyl(3.083,3.083,2.419,seal,[0,12.163,-20.148],front,30)
  b.torus(3.31,.207,steel,[0,12.163,-18.576])
  for(let j=0;j<7;j++){
    const a=j*pi*2/7
    part.box(.999,2.891,.168,j===0?gold:ivory,[-1.462*Math.sin(a),1.462*Math.cos(a),0],[.17,.184,a])
  }
  // Blade pitch tips the outer corner away from the fixing plate.
  part.cyl(.847,.847,.583,steel,[0,0,.221],front,9)
  part.cyl(.485,.485,.63,gold,[0,0,.311],front,8)
  return {hub:[0,12.163,-18.314],rate:-2.773}
}

function ferry({body:b,lights:l,part,lit}:Yard):Works{
  const sea=0x256479,tar=0x1d313f,signal=0xff6937
  b.box(29.87,2.449,16.82,sea,[0,1.24,-28.88])
  b.box(29.99,.41,16.58,ivory,[0,2.541,-28.881])
  b.box(28,.214,.342,signal,[0,1.583,-20.436])
  // Mooring dolphins on either side of the ramp. Each hoist holds
  // two sheaves and a pair of long diagonal stays.
  for(const s of sides){
    const x=s*8.67
    b.box(1.084,15.813,1.103,ivory,[x,7.898,-18.611])
    b.box(.237,15.348,1.341,signal,[x,7.736,-18.611])
    b.box(1.49,.761,1.47,tar,[x,14.792,-18.611])
    b.box(1.47,.636,1.41,sea,[x,9.35,-18.611])
    b.cyl(.243,.277,1.428,iron,[x,16.173,-18.611],undefined,6)
    l.ball(.398,s>0?signal:aqua,[x,17.212,-18.611],1,9,lit)
    for(const y of [12.53,13.886]){
      b.cyl(.59,.59,1.17,iron,[x,y,-18.347],front)
      b.cyl(.329,.329,1.218,brass,[x,y,-18.31],front,9)
      rod(b,[x,y,-18.183],[x+s*5.537,2.389,-14.126],.071,zinc,5)
      rod(b,[x,y,-18.241],[x-s*5.861,7.723,-18.313],.071,zinc,5)
    }
    rod(b,[x,11.213,-18.529],[x,1.382,-29.428],.161,zinc,6)
    rod(b,[x,8.612,-18.612],[s*10.464,0,-15.028],.249,sea,6)
    for(let j=0;j<4;j++){
      b.box(.198,6.242,.316,sea,[s*(2.47+j*1.3),3.389,-19.623])
      b.box(7.612,.119,.117,zinc,[s*3.91,2.926+.773*j,-19.784])
    }
    b.box(.304,4.816,.31,signal,[s*.227,2.478,-19.816])
    b.box(6.27,.43,.358,ivory,[s*3.342,4.977,-19.841])
    for(let j=0;j<4;j++)b.box(.721,.446,.39,signal,[s*(.953+1.518*j),4.979,-19.841])
    for(const u of [9.746,13.694]){
      b.cyl(.569,.62,4.221,tar,[s*u,2.162,-12.28],undefined,9)
      for(const y of [2.641,3.773])b.cyl(.633,.633,.411,signal,[s*u,y,-12.28],undefined,9)
      b.cyl(.661,.689,.206,ivory,[s*u,4.287,-12.28],undefined,9)
    }
  }
  b.box(18.481,.312,1.29,sea,[0,7.762,-18.617])
  b.box(18.481,.361,1.342,sea,[0,5.623,-18.617])
  b.box(11.72,6.313,6.188,sea,[0,5.81,-25.071])
  b.box(14.071,.398,9.62,ivory,[0,8.87,-23.72])
  b.box(12.38,2.721,8.491,tar,[0,10.414,-24.613])
  for(let j=-5;j<=5;j++){
    const x=j*1.096
    l.box(.913,2.053,.265,j%3?0x548695:aqua,[x,10.523,-20.294],[-.13,0,0],j%3?.91:.363*lit)
  }
  b.box(14,.401,9.693,ivory,[0,11.971,-24.1])
  b.box(11.413,.776,7.317,signal,[0,12.478,-24.1])
  b.cyl(.57,1.441,1.88,ivory,[0,13.621,-24.1],undefined,10)
  b.cyl(.31,.32,1.88,tar,[0,14.817,-24.1],undefined,10)
  l.box(11.571,.144,.309,aqua,[0,8.61,-18.794],undefined,lit)
  part.box(6.771,.714,.556,ivory)
  part.box(5.446,.489,.104,tar,[0,0,.255])
  for(const s of sides)part.box(.493,.762,.613,signal,[s*3.217,0,0])
  return {hub:[0,15.766,-24.1],rate:1.413}
}

const works={past:station,future:conservatory,alpine:mountain,ember:refinery,tide:ferry}
const walk={past:0xaa9a84,future:0xb7cccf,alpine:0xdfedfb,ember:0x8c4836,tide:0x785747}
const lane={past:0x655449,future:0x4c6474,alpine:0x788392,ember:0x6d3326,tide:0x496268}

/** Four views of one terminal type per place. The ticket board and the
 * approach follow the same dimensions. The train passes over the glass
 * house. The low roof keeps the full banking envelope clear. */
export function hall(place:Place,dark:number){
  const body=new Builder('indexed'),lights=new Builder('indexed'),part=new Builder('indexed')
  const lit=1.32+1.219*dark
  const urban=place==='past'||place==='future',sea=place==='tide'
  const h=sea||place==='alpine'?19:1
  body.box(34,h,38,lane[place],[0,-h*.5+.02,-19])
  for(const s of sides){
    body.box(9.521,.15,28.42,walk[place],[s*12.24,.095,-23.79])
    for(let j=0;j<7;j++){
      body.box(.166,.046,.931,ivory,[s*7.123,.053,-9.741-j*1.65])
      body.box(4.94,.1,.36,iron,[s*12.312,.213,-9.796-j*1.629])
    }
    if(!urban){
      for(const y of [.66,1.31])body.box(13.181,.15,.133,iron,[s*13.941,y,-10.054])
      for(let j=0;j<5;j++){
        const x=s*(7.66+j*2.41)
        body.box(.207,1.201,.21,zinc,[x,.733,-10.054])
        lights.box(.271,.233,.237,place==='alpine'?cream:aqua,[x,1.428,-10.054],undefined,lit)
      }
    }
  }
  body.box(10.41,1.681,2.53,iron,[0,6.692,-19.222])
  const {hub,rate}=works[place]({body,lights,part,lit})
  return {body,lights,part,hub,rate}
}
