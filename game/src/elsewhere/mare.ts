import * as T from 'three'
import {Builder} from '../core/builder'
import {rod,type V} from './props'

type Cross=[number,number,number,number]
/** Elliptic sections along the back, or up the neck. Two profiles
 * describe the rising withers and the narrower muscles at the flanks. */
export function profile(sections:Cross[],vertical=false,n=12){
  const vertices:number[]=[],indices:number[]=[]
  for(const [i,[at,center,w,h]] of sections.entries())for(let j=0;j<n;j++){
    const phi=j*Math.PI*2/n
    const u=w*Math.cos(phi),v=center+h*Math.sin(phi)
    if(vertical)vertices.push(u,at,v)
    else vertices.push(u,v,at)
    if(i===0)continue
    const b=i*n+j,a=b-n,c=n*i+(j+1)%n,d=c-n
    if(vertical)indices.push(a,b,c,c,d,a)
    else indices.push(a,d,c,c,b,a)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

const skin=0xa55c36,hide=0x371d17,mane=0x2e201f,leather=0x241f1d,brass=0xd7a353
const side:V=[0,Math.PI*.5,0]
const ring=(r:number,tube:number)=>new T.TorusGeometry(r,tube,5,12)

/** A bay carriage horse in a breast collar, with a back pad and breeching.
 * Harness rings are also anchor points for the shafts and driving reins. */
export function mare(){
  const b=new Builder('indexed')
  b.add(profile([
    [-1.03,1.34,.03,.041],[-.98,1.34,.173,.25],[-.86,1.353,.282,.329],
    [-.701,1.349,.324,.377],[-.54,1.325,.321,.361],[-.34,1.31,.285,.307],
    [-.14,1.303,.295,.294],[.16,1.296,.352,.354],[.36,1.31,.361,.388],
    [.51,1.336,.342,.404],[.72,1.336,.292,.37],[.853,1.346,.236,.294],
    [.923,1.346,.124,.201],[.962,1.34,.013,.047],
  ],false,16),skin)
  b.add(profile([
    [1.22,.664,.01,.062],[1.337,.649,.207,.288],[1.533,.651,.285,.371],
    [1.66,.666,.239,.337],[1.723,.754,.224,.289],[1.823,.861,.184,.247],
    [1.947,.991,.136,.218],[2.062,1.058,.116,.17],[2.123,1.123,.09,.142],[2.19,1.126,.019,.03],
  ],true),0xa05b38)
  b.add(profile([
    [1.611,.23,.041,.023],[1.749,.489,.093,.103],[1.88,.662,.094,.119],
    [2.055,.859,.068,.12],[2.173,1.019,.06,.128],[2.221,1.119,.02,.037],
  ],true,9),mane)
  for(let i=0;i<9;i++){
    const v=i/9
    const a:V=[.016,1.733+v*.49,.445+v*.687]
    rod(b,a,[.164-v*.077,a[1]-.151,a[2]-.066],.034,mane,5)
  }
  b.add(ring(.339,.026),leather,[0,1.283,.061],undefined,[1.057,1.107,1.47])
  b.box(.36,.117,.227,0x814135,[0,1.636,.073])
  b.add(ring(.364,.047),hide,[0,1.403,.558],[.843,0,0],[1,1.37,1])
  for(const k of [-1,1]){
    const x=k*.353
    rod(b,[x,1.19,.548],[x,1.231,-.583],.031,leather,5)
    rod(b,[x,1.231,-.583],[k*.165,1.233,-.997],.034,leather,5)
    rod(b,[x,1.217,-.557],[k*.174,1.658,-.65],.021,hide,5)
    rod(b,[x,1.229,.042],[k*.11,1.704,.073],.018,hide,5)
    b.add(ring(.077,.019),brass,[x,1.198,.136],side)
    b.add(ring(.048,.013),brass,[k*.217,1.706,.096],side)
    b.add(ring(.039,.014),brass,[k*.291,1.685,.764],side)
    b.ball(.036,brass,[x,1.424,.608],1,6)
  }
  return b
}

export function muzzle(){
  const b=new Builder('indexed')
  b.add(profile([
    [.886,1.987,.061,.055],[.967,2.029,.121,.154],[1.089,2.024,.159,.182],
    [1.235,1.974,.148,.182],[1.341,1.908,.117,.16],[1.471,1.799,.091,.118],
    [1.571,1.739,.091,.085],[1.599,1.716,.046,.053],
  ]),0x9e5835)
  b.ball(.109,0x61443a,[0,1.723,1.527],[1.19,.93,1.26],9)
  b.box(.141,.014,.111,0x321e1a,[0,1.669,1.581],[.4,0,0])
  b.add(ring(.111,.017),hide,[0,1.788,1.493],[.643,0,0])
  for(const k of [-1,1]){
    b.add(profile([
      [0,1.101,.036,.03],[.069,1.124,.059,.07],
      [.187,1.16,.047,.036],[.258,1.181,.012,.01],
    ],true,7),0x8b4a34,[k*.078,2.102,0],[0,0,-.21*k])
    b.ball(.036,0x211e20,[k*.137,2.016,1.274],[.73,.991,1.13],7)
    b.ball(.011,0xcacec1,[k*.159,2.022,1.287],1,6)
    b.ball(.033,0x201915,[k*.083,1.742,1.607],[.91,1.12,.647],6)
    b.add(ring(.043,.011),brass,[k*.121,1.709,1.462],side)
    rod(b,[k*.161,2.136,1.121],[k*.122,1.723,1.454],.018,leather,5)
    b.box(.031,.166,.126,hide,[k*.176,2.01,1.161],[.21,0,0])
    b.box(.038,.031,.111,brass,[k*.18,2.064,1.169],[.21,0,0])
  }
  return b
}

export function limbs(){
  const thigh=new Builder('indexed')
  thigh.lathe([[0,-.077],[.065,0],[.117,.247],[.149,.61],[.151,.88],[.101,1.113],[0,1.23]],skin,undefined,undefined,8)
  const shin=new Builder('indexed')
  shin.lathe([[0,-.117],[.054,-.037],[.064,.181],[.079,.454],[.098,.77],[.082,1.072],[.046,1.16],[0,1.17]],0x9b5332,undefined,undefined,7)
  const ankle=new Builder('indexed')
  ankle.lathe([[0,-.063],[.061,0],[.046,.23],[.041,.67],[.057,.889],[.056,1.076],[0,1.114]],0x452b24,undefined,undefined,7)
  const shoe=new Builder('indexed')
  shoe.cyl(.068,.081,.081,0x584039,[0,.052,0],[-.241,0,0],9)
  shoe.cyl(.083,.084,.022,0x2a292b,[0,.011,.008],undefined,9)
  rod(shoe,[0,.063,0],[0,.196,-.093],.053,0xead8b6,7)
  const tail=new Builder('indexed')
  tail.add(profile([[-1.096,-.312,.053,.018],[-.946,-.231,.127,.087],[-.667,-.216,.106,.084],
    [-.385,-.156,.098,.07],[-.115,-.094,.087,.103],[.054,.023,.039,.043]],true,9),mane)
  for(const j of [-1,0,1])rod(tail,[.068*j,-.927,-.245],[.096*j,-1.134-.059*j,-.321],.032,mane,5)
  return {thigh,shin,ankle,shoe,tail}
}
