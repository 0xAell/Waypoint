import * as T from 'three';
import { ease, plate } from '../core/joinery';
import { dressPanel, rubbedMetal } from '../bus/cabFinish';
import { Paint, beam, half, type XYZ } from './art';
import { felt } from './tailoring';

// The stock is curled. The thumb seats at (77, −41, 16) mm while three
// separately hinged fingers support the ticket from behind the print.
export function ticketHand() {
  const palm = new Paint(), thumb = new Paint(), brass = '#af7847', gold = '#d9b677';
  const steel = '#203039', enamel = '#24515b', bronze = '#704129';
  function rivet(p: Paint, x: number, y: number, z: number, r: number) {
    // Countersunk screws with a dark insulating bush. The lip catches
    // a narrow highlight while the milled slot stays dark.
    const tilt: XYZ = [half,0,0];
    p.b.cyl(r*1.08,r*1.09,.004,steel,[x,y,z-.001],tilt,16);
    p.b.cyl(r*.92,r,.006,bronze,[x,y,z+.001],tilt,16);
    p.b.cyl(.81*r,.85*r,.0018,'#eaca8d',[x,y,z+.0047],tilt,16);
    p.b.cyl(.67*r,.72*r,.0019,'#674c37',[x,y,z+.0049],tilt,16);
    p.b.cyl(.53*r,.60*r,.0027,gold,[x,y,z+.0058],tilt,16);
    p.b.box(.89*r,.0015,.001,steel,[x,y,z+.0072],[0,0,-.45+.35*Math.cos(93*x)]);
  }
  const link = (part: Paint, from: XYZ, to: XYZ, width: number, depth: number, ink: string) => {
    const axis = new T.Vector3(...to).sub(new T.Vector3(...from));
    const center = new T.Vector3(...from).addScaledVector(axis,.5);
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(-1,0,0),axis.clone().normalize());
    const r = new T.Euler().setFromQuaternion(q);
    ease(part.b,axis.length()+width*.32,width,depth,.008,ink,center.toArray(),[r.x,r.y,r.z],2);
  };
  const b = palm.b;
  beam(b,[.232,-.177,-.042],[.147,-.079,-.028],.037,steel,1,18);
  b.cyl(.071,.071,.064,steel,[.196,-.132,-.016],[half,0,0],21);
  // Pressed plate and inset lacquer share a level seat. No part of
  // the wrist spindle should show through the top of the hand.
  const face: XYZ = [0,0,.84];
  plate(b,.151,.136,.068,.04,brass,[.155,-.079,-.024],face,.009);
  plate(b,.146,.131,.006,.036,'#e1bd7e',[.155,-.079,.009],face);
  plate(b,.141,.126,.014,.033,enamel,[.155,-.079,.011],face,.004);
  for (let k = 0; k < 4; k++) {
    const x = .163 + k * .0065, y = -.12 + k * .0059;
    b.box(.024,.0024,.0016,steel,[x,y,.0185],[0,0,-.83]);
    b.box(.023,.0009,.0017,'#57807f',[x+.0013,y+.0013,.0186],[0,0,-.83]);
  }
  for (const [dx,dy] of [[.121,-.024],[.206,-.091],[.113,-.098]]) rivet(palm,dx,dy,.021,.009);
  for (let i=-1;i<=1;i++) {
    const x=.085-.012*i, y=-.042+i*.036;
    link(palm,[x+.046,y-.03,-.026],[x,y,-.019],.034,.039,brass);
    b.cyl(.018,.018,.036,steel,[x,y,-.017],[half,0,0],15);
    link(palm,[x,y,-.013],[x-.038,y+.011,-.008-.0016*i],.033,.032,gold);
    rivet(palm,x,y,i>0 ? -.001 : .002,.0085);
  }
  // Two rubber inserts meet at the local tangent of the curled ticket.
  ease(b,.031,.022,.016,.005,steel,[.077,-.041,.008],[-.333,0,0],3);
  ease(thumb.b,.026,.018,.012,.005,steel,[.078,-.041,.0231],[-.377,0,0],3);
  // Brass thumb with a petrol knuckle.
  link(thumb,[.17,-.093,.043],[.114,-.057,.045],.044,.037,brass);
  link(thumb,[.113,-.055,.044],[.071,-.04,.039],.031,.031,gold);
  // A dark insert in the moving link makes its bent silhouette readable
  // against the warm ticket. Both hinge faces rotate with the thumb.
  link(thumb,[.154,-.082,.061],[.13,-.067,.062],.013,.005,bronze);
  link(thumb,[.149,-.079,.063],[.131,-.068,.063],.006,.004,gold);
  thumb.b.cyl(.024,.024,.042,steel,[.116,-.059,.043],[half,0,0],20);
  thumb.b.cyl(.022,.023,.006,brass,[.116,-.059,.063],[half,0,0],20);
  thumb.b.cyl(.019,.020,.006,enamel,[.116,-.059,.064],[half,0,0],20);
  rivet(thumb,.116,-.059,.068,.013);
  rivet(thumb,.164,-.091,.063,.016);
  function finish(part: Paint) {
    const group = felt(part);
    const mesh = group.children[0] as T.Mesh;
    dressPanel(mesh.geometry, 'brushed');
    mesh.material = rubbedMetal();
    return group;
  }
  return { palm: finish(palm), digit: finish(thumb) };
}
