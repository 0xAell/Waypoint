import * as T from 'three';
import { Rng } from '../core/math';
import { rackSocket } from '../bus/coupling';
import { Paint, sign, halo } from '../inside/art';
import { gallery } from '../inside/arcade';
import { aisleX, bendStart, harbourEnd } from '../inside/layout';
import { sundries } from '../inside/pantry';
import { panelling, stand } from './joinery';
import { carriageWorks } from './works';
import { landing } from './landing';
import { arcadeX, depth } from './entrance';

// Ribbed opal glass in a low-lit enamel shoe. The flutes wrap the
// corner so the joint has a readable thickness even from directly below.
function lantern(p:Paint,x:number,z:number,dir:number) {
  const b=p.b, enamel='#122c2f', patina='#815237', rim='#dfb771', bronze='#ac7845';
  const band=(w:number,h:number,d:number,y:number,col:string,recess=0) =>
    b.box(w,h,d,col,[x+dir*recess,y,z]);
  band(.066,2.127,.121,1.059,'#2e1b1b',.009);
  band(.056,2.119,.105,1.061,enamel,-.001);
  for(const s of [-1,1]){
    b.box(.009,2.114,.009,bronze,[x-dir*.03,1.058,z+s*.047]);
    b.box(.003,1.863,.014,patina,[x-dir*.03,1.006,z+s*.026]);
  }
  for(const y of [.125,.212,1.315,1.827,1.929]) {
    band(.089,.03,.128, y,patina);
    band(.092,.014,.13, y,rim);
  }
  const axis=x-dir*.053, y=1.582;
  b.cyl(.044,.044,.435,enamel,[axis,y,z],undefined,12);
  p.l.cyl(.041,.041,.329,'#f3ba74',[axis-dir*.011,y,z],undefined,14);
  for(const q of [-2,-1,0,1,2]){
    const angle=q*.605;
    p.l.cyl(.008,.008,.308,q===0?'#ffebc7':'#ffdc98',
      [axis-dir*(.01+.039*Math.cos(angle)),y,z+.039*Math.sin(angle)],undefined,6);
  }
  for(const s of [-1,1]){
    for(const [radius,h,dis,col] of [[.052,.012,.16,rim],[.05,.012,.171,bronze],
      [.054,.049,.201,enamel],[.056,.011,.221,bronze],[.05,.006,.227,rim]] as const)
      b.cyl(radius,radius,h,col,[axis-dir*.005,y+s*dis,z],undefined,12);
    b.cyl(.009,.009,.013,rim,[axis-dir*.059,y+s*.197,z],[0,0,Math.PI/2],9);
  }
  halo(p.group,[axis-dir*.067,y,z],.53,'#ffc57b',.16);
}

// A real seven-metre continuation of the saloon. The fittings and ceiling
// follow exactly the same curved section as the market's lending counter.
export function buildBend() {
  const p = new Paint();
  gallery(p);
  sundries(p, new Rng(43837), true);
  stand(p);
  panelling(p);
  carriageWorks(p);
  const b = p.b;
  const x = aisleX(bendStart);
  const gold = '#c49655', dark = '#352224', wood = '#663627';
  // A solid rebate all around the old coach body. The first rail,
  // floor and crown run beyond the last rib into the body reveal.
  for (const dir of [-1, 1]) {
    rackSocket(b,x,0,bendStart,dir,-1);
    lantern(p,x+dir*1.073,bendStart-.063,dir);
    const edge = x + dir * 1.249;
    b.box(.33, 2.45, .12, dark, [edge, 1.202, bendStart - .044]);
    b.box(.288, 2.37, .132, wood, [edge, 1.168, bendStart - .058]);
    for (const off of [-.107, .107]) b.box(.012, 2.274, .138, gold, [edge + off, 1.139, bendStart - .059]);
    // Extend the sill into the recessed left well.
    if (dir < 0) b.box(.693, .06, 1.77, dark, [x - 1.75, -.031, bendStart - 1.084]);
  }
  b.box(2.87, .38, .126, wood, [x, 2.312, bendStart - .044]);
  b.box(2.37, .028, .143, gold, [x, 2.13, bendStart - .048]);
  // A backed fascia and a matching line of fine brass reveal the edge of
  // the covered deck without placing any sign in the player's eye line.
  const end = landing();
  end.position.z = harbourEnd;
  p.group.add(end);
  b.box(2.85, .778, .074, dark, [0, 2.641, harbourEnd + .036]);
  b.box(2.78, .462, .08, wood, [0, 2.493, harbourEnd + .049]);
  b.box(2.65, .017, .09, gold, [0, 2.28, harbourEnd + .063]);
  sign(p.group, {
    text: 'LANTERN  ARCADE', w: 1.32, h: .213, pos: [0, 2.459, harbourEnd + .093],
    bg: '#162e32', fg: '#f6deaf', light: 1.144,
  });
  const group = p.finish();
  group.name = 'The Long Aisle · record alcove, night teas & lending desk';
  group.position.set(arcadeX, 0, -depth);
  const carriage = new T.Group();
  carriage.add(group);
  return carriage;
}
