import * as T from 'three';
import type { Builder } from '../core/builder';
import { ease } from '../core/joinery';
import { tailor } from '../inside/tailoring';

/** Pip curls three brass finger segments around the steering wheel. Radial sections
 * follow the rim even when the hand rides over a spoke in a tight turn. */
const curl = [
  [-.19, .054, .055, .001], [.04, .032, .066, .016],
  [.35, .023, .068, .021], [.64, .019, .067, .022],
  [.93, .0187, .064, .022], [1.23, .0187, .062, .022],
  [1.56, .0187, .06, .021], [1.89, .0187, .056, .021],
  [2.17, .019, .052, .019], [2.42, .02, .048, .017],
  [2.61, .022, .043, .015], [2.75, .026, .038, .01],
  [2.815, .031, .033, .002],
] as const;

function digit(b: Builder, d: number, i: number, rim: number) {
  const pos: number[] = [], index: number[] = [];
  const sides = 10;
  const tip = 1 - Math.abs(i);
  for (let k = 0; k < curl.length; k++) {
    const [a, inside, outside, width] = curl[k];
    const t = k / (curl.length - 1);
    const bend = a - (1 - tip) * .14 * t * t;
    for (let j = 0; j < sides; j++) {
      const angle = j * Math.PI * 2 / sides;
      const r = inside + .5 * (outside + tip * .002 - inside) * (1 + Math.cos(angle));
      const radius = rim + r * Math.cos(bend);
      const y = i * (.033 + .002 * t) + .005 * t + width * Math.sin(angle);
      pos.push(d * (Math.sqrt(radius * radius - y * y) - rim), y, r * Math.sin(bend));
      if (!k) continue;
      const h = k * sides + j, next = k * sides + (j + 1) % sides;
      if (d > 0) index.push(h - sides, next - sides, h, h, next - sides, next);
      else index.push(h - sides, h, next - sides, h, next, next - sides);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  b.add(g, i > 0 ? '#b18a55' : i < 0 ? '#94653d' : '#be995e');
  // The kerf on either side of the plate follows the curved knuckle.
  // Only the outside of a segment is embossed. Contact on the inside
  // still follows the exact steering radius, including over the spokes.
  function joint(row: number, from: number, to: number, ink: string) {
    const skin: number[] = [], strip: number[] = [];
    for (const t of [from, to]) {
      for (let j = -3; j <= 3; j++) {
        const v = (row*sides + (sides+j)%sides)*3;
        const a = (1-t)*curl[row][0] + t*curl[row+1][0];
        const shift = sides*3;
        skin.push(pos[v]*(1-t) + pos[v+shift]*t + d*.0006*Math.cos(a),
          pos[v+1]*(1-t) + pos[v+shift+1]*t,
          pos[v+2]*(1-t) + pos[v+shift+2]*t + .0006*Math.sin(a));
      }
    }
    for (let j=0;j<6;j++) {
      if (d>0) strip.push(j,j+1,j+7,j+7,j+1,j+8);
      else strip.push(j,j+7,j+1,j+7,j+8,j+1);
    }
    const part = new T.BufferGeometry();
    part.setAttribute('position', new T.Float32BufferAttribute(skin,3));
    part.setIndex(strip);
    b.add(part,ink);
  }
  joint(4,.15,.32,'#513828');
  joint(4,.32,.42,'#d3b178');
  joint(7,.28,.46,'#674931');
}

/** The thumb below the wheel doubles as the horn contact. Its low
 * point is measured by the driver's reach solver when the arm is built. */
export function foldedHand(b: Builder, d: number, rim: number) {
  ease(b,.061,.11,.049,.018,'#233236',[d*.064,-.005,.042],undefined,2);
  ease(b,.055,.102,.019,.009,'#2b5557',[d*.064,-.005,.067]);
  b.box(.004,.076,.001,'#986c44',[d*.081,-.005,.0763]);
  for(let i=-1;i<=1;i++) {
    digit(b,d,i,rim);
    const y = i*.034;
    b.cyl(.017,.017,.034,'#1a272b',[d*.045,y,.059],undefined,14);
    ease(b,.054,.028,.018,.008,'#a67243',[d*.043,y,.072]);
    b.cyl(.009,.0095,.003,'#503327',[d*.046,y,.0818],[Math.PI/2,0,0],14);
    b.cyl(.007,.0075,.003,'#d0ad76',[d*.046,y,.084],[Math.PI/2,0,0],14);
    b.box(.009,.0016,.001,'#3a2820',[d*.046,y,.0857],[0,0,d*.55+i*.41]);
  }
  ease(b,.036,.038,.064,.011,'#0e3641',[d*.065,-.021,.008],[0,d*.22,0],2);
  ease(b,.036,.034,.047,.01,'#a67743',[d*.053,-.032,-.011],[0,d*.67,0],2);
  b.ball(.014,'#332728',[d*.041,-.03,-.029],[1.1,1,.72],10);
}

export function forearmShell(b: Builder, d: number) {
  tailor(b, [
    [-.031,.036,.037], [0,.056,.06], [.052,.065,.068],
    [.12,.063,.061], [.186,.049,.048], [.232,.042,.039], [.25,.02,.02],
  ], '#203b42', undefined, undefined, 20);
  // A repair binding, piping and turned ferrules. Keep the original
  // taper, so neither forearm can catch the moulding as a hand lifts.
  tailor(b,[[.042,.066,.069],[.073,.067,.068],[.108,.066,.065]],'#57322d',undefined,undefined,20);
  for(const [y,r,h,c] of [[.023,.066,.008,'#8c6842'],[.039,.069,.007,'#bd9964'],
    [.05,.069,.002,'#aa7251'],[.102,.067,.002,'#ab8058'],[.11,.067,.005,'#6e5138'],
    [.121,.064,.008,'#ae8355'],[.164,.056,.006,'#896949'],[.185,.051,.006,'#92663e'],
    [.216,.047,.008,'#bea271']] as const)
    b.cyl(r,r,h,c,[0,y,0],undefined,20);
  b.cyl(.027,.027,.021,'#af8855',[d*.065,.079,0],[0,0,Math.PI/2],16);
  b.cyl(.021,.022,.022,'#432d25',[d*.066,.079,0],[0,0,Math.PI/2],16);
  b.cyl(.014,.014,.022,'#bca777',[d*.0665,.079,0],[0,0,Math.PI/2],16);
  b.box(.001,.002,.017,'#332523',[d*.0777,.079,0],[d*.68,0,0]);
}
