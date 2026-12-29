import * as T from 'three'
import {Builder} from '../core/builder'
import {rod,type V} from './props'
import {blockY,blockZ} from './sounding'

const ivory=0xecead8,alarm=0xf0592b,gold=0xf7ae32,blue=0x18374e
const steel=0x769594,rubber=0x1f2730,marine=0x157d84,signal=0x91ffdd
const across:V=[0,0,Math.PI*.5]

function pontoons(b:Builder){
  const shape=new T.Shape()
  shape.moveTo(.31,-2.96)
  shape.lineTo(.429,-2.52)
  shape.lineTo(.429,1.74)
  shape.quadraticCurveTo(.369,2.63,0,3.239)
  shape.quadraticCurveTo(-.369,2.63,-.429,1.74)
  shape.lineTo(-.429,-2.52)
  shape.lineTo(-.31,-2.96)
  shape.closePath()
  function band(y:number,height:number,wide:number,c:number){
    for(const x of [-.766,.766]){
      const g=new T.ExtrudeGeometry(shape,{depth:height,curveSegments:5,bevelEnabled:false})
      const p=g.attributes.position
      for(let i=0;i<p.count;i++){
        const z=p.getY(i),f=Math.max(0,(z-.977)/2.262)
        const level=y-p.getZ(i)
        p.setXYZ(i,x+p.getX(i)*wide*(1-.317*Math.max(0,.19-level)),level+.269*f*f,z)
      }
      g.computeVertexNormals()
      b.add(g,c)
    }
  }
  band(.179,1.057,.983,blue)
  band(.263,.086,1.01,ivory)
  band(.667,.406,1,alarm)
  band(.804,.139,1.094,rubber)
  band(.849,.047,.99,steel)
  b.box(2.18,.261,5.19,blue,[0,.638,-.235])
  b.box(2.244,.097,5.267,ivory,[0,.794,-.239])
}

function pilot(b:Builder){
  const coat=0x275e6e,skin=0xa96d48
  b.box(.49,.716,.117,blue,[0,1.49,.361])
  b.box(.477,.153,.459,rubber,[0,1.239,.523])
  b.ball(.306,coat,[0,1.566,.538],[.711,1.166,.554],12)
  b.cyl(.168,.21,.244,gold,[0,1.727,.533])
  b.cyl(.124,.091,.148,skin,[0,1.87,.519])
  b.ball(.123,skin,[0,2.026,.551],[.853,1.173,.961],11)
  b.ball(.13,blue,[0,2.091,.531],[.903,.692,.992],10)
  b.box(.184,.029,.127,blue,[0,2.098,.638])
  b.box(.184,.041,.052,rubber,[0,2.037,.636])
  for(const s of [-1,1]){
    const x=s*.223
    const elbow:V=[x,1.497,.696]
    rod(b,[x*.807,1.787,.521],elbow,.063,coat)
    rod(b,elbow,[x*.697,1.639,.934],.054,coat)
    b.ball(.062,skin,[x*.697,1.642,.946],[1,.874,1.143],8)
    b.ball(.057,rubber,[x*.487,2.033,.547],[.521,1,.782],7)
  }
  b.torus(.192,.019,rubber,[0,1.669,.961],[-.33,0,0])
  b.box(.76,.719,.412,blue,[0,1.231,1.249])
  b.box(.759,.078,.451,steel,[0,1.578,1.224],[-.164,0,0])
}

function bridge(b:Builder,g:Builder){
  const left=.837
  b.box(2,.173,2.637,marine,[0,.971,.693])
  b.box(1.717,.321,2.114,ivory,[0,1.157,.619])
  b.box(1.696,.317,.098,ivory,[0,1.447,1.637])
  b.box(1.696,.491,.119,ivory,[0,1.471,-.394])
  b.box(1.751,.239,2.207,ivory,[0,2.383,.589])
  b.box(1.922,.122,2.489,blue,[0,2.561,.573])
  b.box(1.873,.086,2.429,alarm,[0,2.673,.579])
  for(const s of [-1,1]){
    const x=s*left
    b.box(.092,.358,2.069,ivory,[x,1.429,.638])
    b.box(.097,.073,2.094,alarm,[x,1.242,.638])
    for(const z of [-.391,.349,1.652])b.box(.084,.758,.077,steel,[x,1.927,z])
    b.box(.099,.713,.069,blue,[x,1.915,.279])
    rod(b,[x,2.263,1.617],[x,2.071,1.349],.017,rubber,5)
    b.box(.198,.171,.348,ivory,[s*.776,2.779,1.433])
    g.box(.209,.113,.271,s>0?0xff431f:0x34feb1,[s*.776,2.821,1.471],undefined,2.07)
    g.box(.062,.071,.401,signal,[s*.437,1.66,1.334],[-.181,0,0],1.19)
    b.box(.046,.799,.061,ivory,[s*.371,1.907,-.414])
  }
  b.box(.061,.793,.076,blue,[0,1.893,1.631])
  b.cyl(.168,.217,.313,steel,[0,2.804,.821])
  b.cyl(.081,.089,.873,ivory,[0,3.367,.821])
  b.cyl(.247,.237,.163,marine,[0,3.671,.821])
  b.box(.967,.076,.063,steel,[0,3.349,.821])
  b.cyl(.034,.043,.704,blue,[.381,3.666,.822],undefined,6)
  g.ball(.079,0xffd483,[0,3.848,.821],[1,1.286,1],8,2.47)
  b.box(.876,.097,.144,blue,[0,2.697,1.757])
  g.box(.819,.079,.089,0xffd7a4,[0,2.713,1.866],undefined,1.94)
}

export function skiff(){
  const b=new Builder('indexed'),g=new Builder('indexed')
  pontoons(b)
  pilot(b)
  bridge(b,g)
  for(const s of [-1,1]){
    const x=1.094*s
    b.cyl(.143,.162,.46,blue,[x*.71,1.021,-2.639])
    b.box(.182,.069,.451,steel,[x*.71,1.247,-2.64])
    b.box(.123,.63,.443,alarm,[x,1.104,1.772])
    const bow:V=[s*.723,1.681,2.919]
    const rail:V=[x,1.527,1.687]
    const aft:V=[x,1.538,-2.453]
    rod(b,aft,rail,.036,ivory)
    rod(b,rail,bow,.031,ivory)
    rod(b,bow,[s*.724,1.051,2.917],.025,steel)
    for(const z of [-2.45,-1.046,.34,1.682])rod(b,[x,.84,z],[x,1.532,z],.026,steel)
    for(const z of [-1.86,1.019]){
      b.torus(.186,.062,rubber,[x*1.123,.737,z],[0,Math.PI*.5,0])
      rod(b,[x,1.519,z],[x*1.114,.947,z],.019,blue,5)
    }
    b.box(.417,.35,.79,marine,[x*.647,1.042,-1.089])
    b.box(.457,.128,.829,steel,[x*.647,1.277,-1.089])
    const block:V=[s*.569,blockY,blockZ]
    rod(b,[x,.937,-2.491],block,.086,gold)
    rod(b,[x,1.056,-1.381],block,.071,ivory)
    b.cyl(.133,.133,.119,alarm,block,across,10)
    g.box(.097,.133,.116,0xff5237,[s*.579,blockY+.137,blockZ],undefined,1.49)
  }
  rod(b,[-.631,blockY,blockZ],[.631,blockY,blockZ],.056,blue)
  b.box(.718,.301,.78,marine,[0,.993,-2.171])
  b.box(.768,.068,.814,blue,[0,1.167,-2.171])
  for(const x of [-.267,0,.267])g.box(.177,.023,.431,signal,[x,1.207,-2.216],undefined,.786)
  return {hull:b.geometry(),lamps:g.geometry()}
}

export function sampler(){
  const drum=new Builder('indexed')
  drum.cyl(.133,.133,.476,steel,[0,0,0],across)
  for(const x of [-.241,.241])drum.cyl(.213,.213,.057,alarm,[x,0,0],across)
  drum.box(.514,.027,.062,blue,[0,.131,0])
  for(let i=-4;i<=4;i++)drum.cyl(.143,.143,.021,ivory,[.042*i,0,0],across)
  const cage=new Builder('indexed')
  cage.cyl(.244,.244,.076,blue,[0,.31,0])
  cage.cyl(.198,.198,.469,marine)
  cage.cyl(.21,.21,.231,gold)
  cage.cyl(.239,.262,.069,alarm,[0,-.311,0])
  for(let j=0;j<7;j++){
    const a=2*Math.PI*j/7
    cage.cyl(.019,.019,.663,steel,[.229*Math.sin(a),0,.229*Math.cos(a)],undefined,5)
  }
  const wire=new Builder('indexed').cyl(.019,.018,1,rubber,undefined,undefined,6)
  return {wire:wire.geometry(),drum:drum.geometry(),cage:cage.geometry()}
}
