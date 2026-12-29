import * as T from 'three';
import { ease, plate } from '../core/joinery';
import { Paint, beam, curve, half } from './art';
import { felt } from './tailoring';
import { dressPanel, rubbedMetal } from '../bus/cabFinish';

const body = '#1a4c56', petrol = '#143b45', blue = '#226471', shadow = '#101e29';
const brass = '#bd8c51', edge = '#f0c98b', bronze = '#70422b';

// Pressed enamel around a smoked-glass window. The outer brass lip,
// recessed dial and the little paper outlet are separate in profile.
export function courierHead() {
  const p = new Paint(), { b } = p;
  ease(b,.634,.476,.447,.122,body,[0,.006,.012],undefined,5);
  plate(b,.638,.459,.107,.125,petrol,[0,.006,-.056],undefined,.012);
  plate(b,.638,.456,.012,.126,brass,[0,.006,-.012]);
  plate(b,.613,.438,.118,.119,blue,[0,.006,-.141],undefined,.012);
  plate(b,.593,.416,.058,.11,bronze,[0,.006,-.192],undefined,.009);
  plate(b,.581,.407,.042,.105,brass,[0,.006,-.208],undefined,.008);
  plate(b,.565,.39,.026,.098,edge,[0,.006,-.222],undefined,.004);
  plate(b,.549,.374,.027,.093,petrol,[0,.006,-.224],undefined,.004);
  plate(b,.528,.353,.018,.086,'#071b26',[0,.006,-.232],undefined,.004);
  // Soft, enamel-painted reflection above the eye line.
  curve(b,[[-.238,.102,-.242],[-.221,.136,-.242],[-.199,.149,-.242],[-.152,.153,-.242],
    [.101,.153,-.242],[.184,.149,-.242]],.004,'#1c3d49',18);
  for (const d of [-1,1]) {
    for (const h of [-.102,.112]) {
      b.ball(.0085, bronze,[d*.277,h,-.232],[1,1,.45],7);
      b.ball(.0062, edge,[d*.277,h,-.235],[1,1,.54],7);
      b.box(.007,.0018,.002,bronze,[d*.277,h,-.238],[0,0,d*.54]);
    }
    // Louvres and a small serial tab on both sides of the case.
    for(let i=0;i<4;i++){
      ease(b,.014,.017,.098,.006,shadow,[d*.316,.067-i*.041,.058]);
      b.box(.014,.004,.082,blue,[d*.317,.056-i*.041,.058]);
    }
    b.cyl(.016,.017,.014,brass,[d*.307,-.122,-.042],[0,0,half],12);
    b.ball(.009,edge,[d*.314,-.122,-.042],1,8);
    for (let i=0; i<3; i++) b.ball(.0074,'#f58e38',[d*(.169+i*.022),-.055+.004*i,-.243],[1.12,.54,.38],7,1.14);
  }
  // A strip of warm card just visible inside a shallow, smiling slot.
  const smile = (z: number,r:number,tone:string) => curve(b,[[-.076,-.082,z],[-.053,-.096,z],
    [0,-.103,z],[.053,-.096,z],[.076,-.082,z]],r,tone,18);
  smile(-.242,.015,bronze);
  smile(-.246,.012,'#271b1c');
  smile(-.252,.0085,'#fff0bc');
  for(const d of [-1,1]) b.ball(.008,'#ffe7ac',[d*.076,-.082,-.252],1,7);

  // From the aisle, see a service plate and brass winding key. Nothing
  // extends farther aft than the brim of the conductor's cap.
  plate(b,.432,.293,.029,.064,petrol,[0,.005,.233],undefined,.006);
  plate(b,.415,.277,.014,.055,brass,[0,.005,.249]);
  plate(b,.398,.259,.013,.049,body,[0,.005,.254]);
  for(const d of [-1,1]) {
    for(const j of [-1,1]) {
      const y = j*.097+.005;
      b.cyl(.013,.013,.004,petrol,[d*.173,y,.262],[half,0,0],12);
      b.cyl(.009,.0105,.003,edge,[d*.173,y,.265],[half,0,0],12);
      b.box(.013,.0022,.0015,bronze,[d*.173,y,.2665],[0,0,d*.54+j*.28]);
    }
    for(let j=0;j<4;j++) {
      b.box(.054,.012,.007,shadow,[d*.14,.05-.03*j,.262]);
      b.box(.055,.004,.007,'#38707a',[d*.14,.043-.03*j,.263],[-.31,0,0]);
    }
  }
  b.cyl(.088,.088,.017,bronze,[0,.006,.267],[half,0,0],32);
  b.cyl(.079,.079,.018,brass,[0,.006,.271],[half,0,0],32);
  b.cyl(.062,.062,.018,shadow,[0,.006,.273],[half,0,0],32);
  // A fixed knurled bezel and witness marks let the spring key turn
  // against the plate. Keep them behind the key's complete swept circle.
  for (let i=0; i<24; i++) {
    const a = i*Math.PI/12;
    const major = i%6 === 0;
    b.box(major ? .005 : .0026, major ? .012 : .006,.0018,
      major ? edge : '#61422e',[.070*Math.sin(a),.006+.070*Math.cos(a),.2802],[0,0,-a]);
  }
  b.cyl(.042,.045,.004,'#3a3934',[0,.006,.283],[half,0,0],24);
  b.cyl(.035,.04,.004,brass,[0,.006,.286],[half,0,0],24);
  b.cyl(.023,.024,.042,bronze,[0,.006,.291],[half,0,0],16);
  return felt(p);
}

export function windingKey() {
  const p = new Paint(), { b } = p;
  b.cyl(.026,.026,.036,brass,[0,0,-.005],[half,0,0],16);
  b.ball(.014,edge,[0,0,.014],[1,1,.5],12);
  for (const d of [-1, 1]) {
    b.torus(.032,.01,brass,[d*.05,0,0]);
    b.torus(.032,.003,edge,[d*.05,0,.009]);
    beam(b,[d*.008,0,0],[d*.023,0,0],.014,brass);
  }
  const key = felt(p);
  const metal = key.children[0] as T.Mesh;
  dressPanel(metal.geometry, 'brushed');
  metal.material = rubbedMetal();
  key.position.set(0,.006,.313);
  return key;
}

// Both lamps are on one little carriage. The shutters narrow to a warm
// dash at the end of each blink; the fixed glass never changes shape.
export function lamps() {
  const p = new Paint(), { l } = p;
  for (const d of [-1,1]) {
    const x = d*.113;
    // Leave a broad amber rim visible when the lamps are a few pixels tall.
    plate(l,.096,.135,.008,.043,'#8e411a',[x,0,-.245]);
    plate(l,.086,.125,.009,.039,'#f39830',[x,0,-.25]);
    plate(l,.071,.114,.009,.033,'#ffcc62',[x,0,-.255]);
    plate(l,.053,.102,.009,.026,'#ffebac',[x,0,-.26]);
    l.ball(.0116,'#fffde9',[x+.012,.031,-.266],[.79,1.19,.38],10,1.27);
  }
  const eyes = p.finish();
  eyes.name = 'Pip · carriage lamps';
  return eyes;
}

// A pair of pressed-metal lifting planes. Stow them inside the jacket
// when standing, and give the satchel and scarf a completely clear path.
function liftingPlane(d: number) {
  const p = new Paint(), { b } = p;
  const plan = (offset: number, ink: string, thickness: number, z: number) => {
    const shape = new T.Shape();
    shape.moveTo(0, -.095 + offset);
    shape.lineTo(d*.32, -.027 + offset);
    shape.lineTo(d*(.46-offset), .063+offset);
    shape.lineTo(d*(.46-offset), .108-offset);
    shape.lineTo(0,.079-offset);
    shape.closePath();
    b.add(new T.ExtrudeGeometry(shape, {depth:thickness, bevelEnabled:false}), ink, [0,0,z]);
  };
  plan(0,brass,.024,0);
  plan(.01,petrol,.029,-.002);
  plan(.017,body,.032,-.004);
  for (const s of [-1,1]) {
    const z=.012+s*.017;
    for (let i=0;i<2;i++) b.box(.013,.092-i*.012,.004,edge,[d*(.332+.025*i),.037+i*.004,z],[0,0,-d*.22]);
    for (let i=1;i<=4;i++) b.ball(.005,brass,[d*i*.066,.054+i*.004,z],1,6);
  }
  b.cyl(.03,.03,.069,bronze,[0,0,.011],[half,0,0],12);
  const fin = felt(p);
  fin.position.set(d*.203,.45,.128);
  return fin;
}
export class Glider {
  readonly planes = [liftingPlane(-1), liftingPlane(1)];
  deploy(amount: number, bank = 0) {
    for (let i = 0; i < 2; i++) {
      const d = i ? 1 : -1, fin = this.planes[i];
      fin.visible = amount > .075;
      if (!fin.visible) continue;
      fin.rotation.set(-.44 + d*bank*.34, d*.23, d*(1.19*amount-1.04));
      fin.scale.x=amount;
    }
  }
}
