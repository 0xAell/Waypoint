import * as T from 'three';
import { ease, plate } from '../core/joinery';
import { beam, curve, Paint, half, PI, sign } from '../inside/art';
import { finderX, finderM } from './floorplan';

const ebon='#201b21', leather='#5b251a', enamel='#194943', mint='#31635a', ink='#12252a';
const lip='#edbf6e', rim='#b77c3c', recess='#714228', lining='#090d15';
const lathe:[number,number,number]=[half,0,0];
export const glassHeight=1.544;
export const instrument='East lookout · long glass';

function pedestal() {
  const p=new Paint(),b=p.b;
  const ring=(y:number,r:number,h:number,c:string)=>b.cyl(r,r,h,c,[0,y,0],undefined,28);
  b.lathe([[.311,0],[.312,.027],[.297,.039],[.289,.041],[.287,.081],[.256,.089],[.22,.147],
    [.155,.206],[.142,.252],[.123,.341],[.078,1.061],[.102,1.148],[.122,1.197]],enamel,undefined,undefined,32);
  for(const [h,r,c,t] of [[.041,.308,recess,.022],[.067,.297,lip,.012],[.086,.289,ebon,.013],
    [.212,.163,rim,.032],[.247,.146,ink,.015],[.266,.144,lip,.017],[.308,.139,rim,.042],
    [.361,.124,lip,.011],[1.062,.09,lip,.017],[1.143,.118,rim,.024],[1.181,.131,ink,.049]] as const)ring(h,r,t,c);
  for(let i=0;i<16;i++){
    const a=i*PI/8,c=Math.cos(a),s=Math.sin(a);
    beam(b,[c*.119,.375,s*.119],[c*.079,1.057,s*.079],.008,i%2?ink:mint);
    b.cyl(.017,.02,.022,rim,[c*.248,.118,s*.248],undefined,6);
  }
  ring(1.202,.166,.045,rim);ring(1.233,.15,.019,lip);
  ring(1.253,.137,.019,ebon);
  // The little coin box is capped. No fare is due on this trip.
  plate(b,.248,.353,.12,.038,ink,[-.124,.864,0],[0,-half,0]);
  plate(b,.22,.325,.041,.029,rim,[-.182,.864,0],[0,-half,0]);
  plate(b,.206,.314,.032,.023,enamel,[-.192,.864,0],[0,-half,0]);
  for(const y of [.731,.993])for(const z of [-.081,.081])
    b.cyl(.007,.006,.009,lip,[-.211,y,z],[0,0,half],8);
  ease(b,.024,.024,.129,.008,lip,[-.216,.918,0]);
  b.box(.01,.007,.092,lining,[-.229,.919,0]);
  sign(p.group,{text:'FREE',w:.151,h:.062,pos:[-.21,.848,0],rot:[0,-half,0],fg:'#ffdc9f',bg:enamel,light:1.17});
  sign(p.group,{text:'EAST  •  13',w:.139,h:.029,pos:[-.21,.776,0],rot:[0,-half,0],fg:'#f0ae74',bg:ink,light:1.05});
  const base=p.finish();base.name=instrument;
  base.position.set(finderX,0,-finderM);
  return base;
}

function forks() {
  const p=new Paint(),b=p.b;
  b.cyl(.154,.147,.053,ink,[0,-.26,0],undefined,28);
  b.cyl(.157,.15,.011,rim,[0,-.274,0],undefined,28);
  ease(b,.522,.067,.14,.028,enamel,[0,-.236,0]);
  for(const s of [-1,1]){
    const x=.24*s;
    ease(b,.053,.29,.138,.024,enamel,[x,-.106,0]);
    b.cyl(.094,.094,.05,ink,[x,.002,0],[0,0,half],24);
    for(const [dx,r,c] of [[.264,.091,rim],[.277,.077,mint],[.29,.052,recess],[.298,.043,lip]] as const)
      b.cyl(r,r,.019,c,[dx*s,0,0],[0,0,half],18);
    b.cyl(.043,.046,.072,rim,[s*.201,0,0],[0,0,half],10);
    ease(b,.029,.173,.019,.008,lip,[x,-.144,.066]);
    for(let i=0;i<6;i++){
      const a=i*PI/3;
      b.ball(.009,lip,[s*.291,.063*Math.sin(a),.063*Math.cos(a)],1,6);
    }
  }
  const root=p.finish();
  root.name='Azimuth';
  root.rotation.y=-half;
  root.position.y=glassHeight;
  return root;
}

// The aperture goes all the way through. A metal disc on either end
// would block the moving sky when the eye comes up behind the cup.
function tube() {
  const p=new Paint(),b=p.b;
  const band=(z:number,r:number,h:number,t:number,c:string)=>{
    b.lathe([[r-t,z-h/2],[r,z-h/2],[r,z+h/2],[r-t,z+h/2],[r-t,z-h/2]],c,undefined,lathe,56);
  };
  b.lathe([[.182,-.231],[.189,-.193],[.181,-.156],[.151,.126],[.144,.16],
    [.112,.184],[.113,.248],[.102,.26]],enamel,undefined,lathe,56);
  b.lathe([[.102,.26],[.094,.26],[.089,.236],[.09,.179],[.142,.117],
    [.164,-.172],[.167,-.231],[.182,-.231]],lining,undefined,lathe,72);
  for(const [z,r,h,t,c] of [[-.228,.195,.024,.034,rim],[-.208,.196,.01,.019,lip],
    [-.171,.194,.013,.019,recess],[-.146,.188,.022,.011,lip],[-.108,.182,.013,.017,rim],
    [-.038,.181,.056,.02,ink],[.006,.173,.019,.013,lip],[.066,.165,.014,.011,rim],
    [.102,.164,.038,.011,rim],[.124,.152,.011,.014,lip],[.177,.135,.028,.025,lip],
    [.192,.126,.022,.014,ebon],[.231,.122,.039,.012,recess],[.256,.124,.027,.026,ebon]] as const)
    band(z,r,h,t,c);
  b.add(new T.TorusGeometry(.105,.021,10,64),ebon,[0,0,.271]);
  b.add(new T.TorusGeometry(.095,.006,8,64),leather,[0,0,.277]);
  for(let j=0;j<32;j++){
    const angle=j*PI/16;
    b.box(j%4===0?.008:.003,.003,.02,ebon,
      [.164*Math.sin(angle),.164*Math.cos(angle),.106],[0,0,-angle]);
  }
  for(const d of [-1,1]){
    const x=d*.223;
    curve(b,[[.139*d,.036,.119],[.193*d,.039,.138],[x,.112,.161],[x,.107,.252],[x,.071,.26]],.015,rim,18);
    curve(b,[[.138*d,-.061,.112],[.173*d,-.067,.152],[x,-.119,.211],[x,-.114,.259],[x,-.065,.26]],.015,rim,18);
    b.cyl(.026,.028,.166,leather,[x,0,.259],undefined,12);
    for(let i=-4;i<=4;i++){
      b.cyl(.027,.028,.005,i%4?recess:lip,[x,i*.019,.259],undefined,12);
    }
    b.ball(.029,lip,[x,.089,.26],[1,.52,1],10);
    b.ball(.029,rim,[x,-.088,.26],[1,.48,1],10);
  }
  const root=p.finish();
  root.name='Elevation';
  return root;
}

export function longGlass() {
  const mount=pedestal(),axis=forks();
  axis.add(tube());
  mount.add(axis);
  return mount;
}
