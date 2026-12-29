import * as T from 'three';
import { Builder } from '../core/builder';
import { dressPanel, gloveLeather } from '../bus/cabFinish';
import { smooth } from '../core/math';
import { ticketHand } from './firstFare';
import { type XYZ, Paint, PI, brass } from './art';

// Curved trim for lapels and cast badges. The central ridge bows
// slightly forward to catch a highlight as the coat turns.
export function plume(
  b: Builder,
  from: XYZ,
  to: XYZ,
  across: XYZ,
  width: number,
  depth: number,
  color: string,
  bend = 0,
  twist = 0,
  steps = 8,
) {
  const root = new T.Vector3(...from),
    end = new T.Vector3(...to),
    axis = end.clone().sub(root);
  const n = axis.clone().normalize();
  const x = new T.Vector3(...across);
  x.addScaledVector(n, -n.dot(x)).normalize();
  const z = x.clone().cross(n).normalize();
  const pos: number[] = [],
    idx: number[] = [];
  const ring = 8;
  const p = new T.Vector3();
  for (let j = 0; j <= steps; j++) {
    const t = j / steps;
    const sw = Math.pow(Math.max(0.0005, Math.sin(PI * t)), 0.44);
    const w = (0.58 + 0.71 * t) * sw;
    for (let i = 0; i < ring; i++) {
      const a = (i * 2 * PI) / ring;
      const u = width * w * Math.cos(a);
      const v = depth * sw * Math.sin(a) - (u * u * 0.22) / width + u * t * twist;
      p.copy(root)
        .addScaledVector(axis, t)
        .addScaledVector(x, u)
        .addScaledVector(z, v + bend * 4 * t * (1 - t));
      pos.push(p.x, p.y, p.z);
      const h = j * ring + i,
        k = j * ring + ((i + 1) % ring);
      if (j < steps) idx.push(h, k, k + ring, h, k + ring, h + ring);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  b.add(g, color);
}

// Seen looking down over Pip's right hand during the first paper handoff.
// Dimensions are relative to the actual paper, in the plane of the ticket.
export function receivingHand(slip: T.Mesh) {
  const palm = new Paint(),
    b = palm.b;
  b.ball(0.071, '#27383d', [0.177, -0.09, -0.052], [1.32, 1.05, 0.51]);
  const wrist = new T.Vector3(0.225, -0.17, -0.031);
  const axis = new T.Vector3(1.05, -1, -0.27).normalize();
  const rot = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis));
  const orient: XYZ = [rot.x, rot.y, rot.z];
  // A lined sleeve with a turned-up leather cuff. The double run of
  // saddle stitch follows the curve, even on the side away from camera.
  b.lathe([[.088,-.012],[.097,.018],[.106,.078],[.101,.09],[.105,.108],[.099,.17],[.108,.419]],
    '#233c42',wrist.toArray(),orient,24);
  const at = (length: number) => wrist.clone().addScaledVector(axis,length).toArray();
  b.cyl(.113,.105,.084,'#192932',at(.029),orient,30);
  b.cyl(.114,.11,.05,'#553028',at(.035),orient,30);
  for (const [w,r,h,c] of [
    [.004,.109,.008,'#945f3c'], [.006,.11,.003,'#dab274'],
    [.062,.115,.005,'#724332'], [.064,.115,.002,'#c69b64'],
  ] as const) b.cyl(r,r,h,c,at(w),orient,30);
  const outward = new T.Vector3(0,0,1).projectOnPlane(axis).normalize();
  const side = new T.Vector3().crossVectors(axis,outward);
  const thread: number[] = [];
  for (const [w,r] of [[.016,.1117],[.052,.1146]]) {
    const point = (angle: number, offset: number) => wrist.clone().addScaledVector(axis,w+offset)
      .addScaledVector(outward,r*Math.cos(angle)).addScaledVector(side,r*Math.sin(angle)).toArray();
    for (let i = 0; i < 48; i++) {
      const a = i*PI/24, end = a+.075;
      thread.push(...point(a,0),...point(end,0),...point(end,.0017),
        ...point(a,0),...point(end,.0017),...point(a,.0017));
    }
  }
  const stitched = new T.BufferGeometry();
  stitched.setAttribute('position',new T.Float32BufferAttribute(thread,3));
  b.add(stitched,'#b99261');
  const stud = (h:number) => wrist.clone().addScaledVector(axis,.034).addScaledVector(outward,h).toArray();
  const turned = new T.Euler().setFromQuaternion(
    new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),outward));
  const head: XYZ = [turned.x, turned.y, turned.z];
  b.cyl(.016,.018,.005,'#261f20',stud(.113),head,24);
  b.cyl(.014,.015,.005,brass,stud(.116),head,24);
  b.cyl(.01,.011,.002,'#815535',stud(.119),head,20);
  const { palm: fingers, digit: thumb } = ticketHand();
  fingers.name = 'ticket-fingers';
  thumb.name = 'ticket-thumb';
  const hand = palm.finish();
  const sleeve = hand.children[0] as T.Mesh;
  sleeve.material = gloveLeather();
  dressPanel(sleeve.geometry, 'hide');
  hand.add(fingers, thumb);
  hand.name = 'receiving-hand';
  slip.add(hand);
  return (u: number) => {
    const reach = smooth(0.497, 0.607, u);
    hand.visible = u > 0.497 && u < 0.918;
    const away = 1 - reach;
    hand.position.set(0.234 * away, -0.312 * away, -0.164 * away - 0.23 * smooth(0.856, 0.916, u));
    hand.rotation.z = -0.34 * away;
    thumb.rotation.x = -0.38 * (1 - smooth(0.573, 0.626, u));
    thumb.position.z = 0.014 * (1 - smooth(0.551, 0.613, u));
  };
}
