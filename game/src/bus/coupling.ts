import type { Builder } from '../core/builder';
import { rackAboveRug, rackOffset } from './aisle-fit';

const bronze='#78452c', dark='#261b1c', brass='#bd8e53', bright='#e8c07f';
const along:[number,number,number]=[Math.PI/2,0,0];

// Make the near and far halves of one split sleeve in their respective
// coordinate spaces. All dimensions are from the shoulder of the joint.
export function rackSocket(b:Builder, x:number, floor:number, z:number, side:number, facing:number) {
  const pole=x+side*rackOffset, y=floor+rackAboveRug;
  const ring=(at:number, width:number, r:number, ink:string) =>
    b.cyl(r,r,width,ink,[pole,y,z+facing*at],along,14);
  ring(.05,.104,.0225,bronze);
  ring(.016,.036,.027,'#744633');
  ring(.016,.026,.028,brass);
  ring(.028,.004,.029,bright);
  ring(.055,.039,.025,'#491f1b');
  for(const at of [.039,.047,.055,.063,.071])ring(at,.003,.026,'#743824');
  ring(.084,.018,.028,brass);
  ring(.09,.004,.029,bright);
  ring(.097,.006,.023,dark);
  b.box(.038,.081,.026,dark,[pole,y+.056,z+facing*.016]);
  b.box(.027,.076,.029,brass,[pole,y+.061,z+facing*.016]);
  b.box(.064,.014,.044,bronze,[pole,y+.045,z+facing*.026]);
  b.box(.058,.009,.047,bright,[pole,y+.044,z+facing*.026]);
  // Recess the secondary bar in the front face of the beam.
  if(facing>0){
    const a=x+side*.428, h=floor+2.136;
    for(const [offset,r,col] of [[.107,.037,dark],[.117,.03,brass],[.127,.024,bronze],[.133,.021,bright]] as const){
      b.cyl(r,r,.011,col,[a,h,z+offset],along,16);
    }
  }
}
