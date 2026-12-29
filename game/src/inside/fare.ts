import * as T from 'three';
import { Builder, canvasTexture } from '../core/builder';
import { dressPanel, rubbedMetal } from '../bus/cabFinish';
import { ease, plate } from '../core/joinery';
import { Rng, smooth } from '../core/math';
import { Paint, PI, half, ink, beam, type XYZ } from './art';
import { receivingHand } from './pinions';
import { counter, inHand, putAway, unroll } from './approach';

const enamelled = '#253d3e',
  milk = '#eaddc1',
  brass = '#bc934f',
  trim = '#977245',
  steel = '#92918a',
  black = '#20262c',
  red = '#922827',
  shadow = '#0d1b25';
const flat: XYZ = [0, -half, 0],
  across: XYZ = [0, 0, half];

function paper() {
  const map = canvasTexture(768, 606, (c, w, h) => {
    c.fillStyle = '#fff2ca';
    c.fillRect(0, 0, w, h);
    const rng = new Rng(122);
    c.fillStyle = '#593e2218';
    for (let n = 0; n < 8500; n++) c.fillRect(rng.next() * w, rng.next() * h, rng.next() * 3 + 0.4, 1.3);
    for (let i = 0; i < 57; i++) {
      c.beginPath();
      c.moveTo(0, 270 + i * 6);
      c.bezierCurveTo(300, 140 + i * 7, 490, 414 + i * 4, 770, 243 + i * 6);
      c.strokeStyle = '#b483552c';
      c.lineWidth = 1.25;
      c.stroke();
    }
    c.fillStyle = red;
    c.fillRect(36, 33, 225, 235);
    c.fillStyle = '#fff3d6';
    c.font = '800 220px "Barlow Condensed"';
    c.textAlign = 'center';
    c.fillText('13', 147, 222, 180);
    c.fillStyle = ink;
    c.textAlign = 'left';
    c.font = '700 108px "Barlow Condensed"';
    c.fillText('NIGHT LINE', 287, 133, 435);
    c.font = '600 62px "Barlow Condensed"';
    c.fillText('ALDERWICK   •   00.13', 292, 226, 436);
    c.fillRect(34, 293, 697, 5);
    c.fillRect(34, 304, 697, 2);
    c.font = '700 125px "Barlow Condensed"';
    c.fillText('ROW 12', 38, 440);
    c.font = '600 40px "Overpass Mono"';
    c.fillText('CENTRAL   001243', 42, 515);
    c.save();
    c.translate(600, 423);
    c.rotate(-0.139);
    c.fillStyle = red;
    c.strokeStyle = red;
    for (const r of [87, 95]) {
      c.beginPath();
      c.arc(0, 0, r, 0, 2 * PI);
      c.lineWidth = 3;
      c.stroke();
    }
    c.textAlign = 'center';
    c.font = '700 60px "Barlow Condensed"';
    c.fillText('PIP', 0, 17);
    c.font = '600 27px "Overpass Mono"';
    c.fillText('VALID', 0, -39);
    c.fillText('ONCE', 0, 57);
    c.restore();
    for (let i = 0; i < 26; i++) c.fillRect(i * 29.54, 561, 14, 3);
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 37; i++)
      for (const y of [0, 606]) {
        c.beginPath();
        c.arc(i * 21.332, y, 5, 0, 2 * PI);
        c.fill();
      }
  });
  const geo = new T.PlaneGeometry(0.157, 0.124, 24, 18);
  // A paper roll retains a slight curl on leaving the slot.
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      a = 0.062 - y;
    p.setZ(i, 0.058 * a + 1.37 * a * a);
  }
  const shade = new T.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3);
  geo.setAttribute('color', shade);
  const rest = p.array.slice();
  geo.computeVertexNormals();
  const slip = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide, alphaTest: 0.4 }),
  );
  slip.name = 'night-ticket';
  const flex = (u: number) => {
    if (u <= 0.46 || u >= 0.918) return;
    // The free corner springs up, then settles. The hand casts a soft
    // shadow on the corner it holds. Evaluate from time, including seeks.
    const grip = smooth(0.572, 0.604, u);
    const t = Math.max(0, u - 0.623);
    const bend = -0.013 * Math.sin(133 * t) * Math.exp(-18 * t) + 0.002 * Math.sin(44 * t);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i);
      const pressure = (x - 0.077) / 0.018,
        d = (y + 0.041) / 0.012;
      const a = Math.exp(-0.5 * (pressure ** 2 + d ** 2)) * grip;
      const edge = (0.5 - x / 0.157) ** 2;
      p.setZ(i, rest[3 * i + 2] + bend * edge * (1.1 + 4 * y) - 0.004 * a);
      const lip = (1 - smooth(0.517, 0.605, u)) * smooth(-0.017, 0.047, y);
      const lit = 1 - 0.7 * a - 0.35 * lip + bend * 5 * edge;
      shade.setXYZ(i, lit, lit - a * 0.073, lit - a * 0.091);
    }
    p.needsUpdate = true;
    shade.needsUpdate = true;
  };
  return { slip, flex };
}

function register() {
  return canvasTexture(784, 226, (c, w, h) => {
    // Three independent paper drums behind the punched aperture. A
    // neighbouring roller sits a hair higher, as on the real mechanism.
    const g = c.createLinearGradient(0, 0, 0, h);
    for (const [a, colour] of [
      [0,'#3d3026'],[.069,'#99754d'],[.19,'#d3b481'],[.42,'#f1dfb2'],
      [.62,'#f2e1c0'],[.82,'#e5ca91'],[.955,'#b39162'],[1,'#64452d'],
    ] as const) g.addColorStop(a, colour);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const rng = new Rng(4673);
    for (let i=0; i<1850; i++) {
      c.fillStyle = rng.chance(.43) ? '#fffaeb24' : '#5d45301c';
      c.fillRect(rng.next()*w, rng.next()*h, .4+2.3*rng.next(), .7+2*rng.next());
    }
    c.textAlign = 'center';
    c.fillStyle = ink;
    c.font = '800 117px "Barlow Condensed"';
    c.fillText('SINGLE', 190, 153, 338);
    for (const [x, side] of [[16, 1], [363, -1]]) {
      c.fillStyle = '#64472b';
      c.fillRect(x, 44, 2, 138);
      for (const y of [44, 180]) c.fillRect(x + (side > 0 ? 0 : -36), y, 37, 2);
    }
    c.font = '600 142px "Overpass Mono"';
    for (let i=0; i<3; i++) {
      const x = 448 + i * 133;
      c.fillStyle = i === 2 ? red : ink;
      c.fillText('013'[i], x, [165,161,167][i]);
      c.fillStyle = '#60392755';
      c.fillRect(x-45,191,90,2);
      c.fillRect(x-45,31,90,2);
      const shadow = c.createLinearGradient(x-77,0,x-44,0);
      shadow.addColorStop(0,'#4a302508');
      shadow.addColorStop(.2,'#5a351a5a');
      shadow.addColorStop(.35,'#322219ba');
      shadow.addColorStop(.52,'#b3986278');
      shadow.addColorStop(1,'#50372200');
      c.fillStyle = shadow;
      c.fillRect(x-77,0,33,h);
      c.fillStyle = '#372d27';
      c.fillRect(x-66,0,i ? 3 : 6,h);
      c.fillStyle = '#fff9ea80';
      c.fillRect(x-60,0,2,h);
    }
    // The upper pane catches the workshop roof light. Keep the lower
    // two thirds free so the fare class stays legible in the aisle.
    const reflection = c.createLinearGradient(0, 9, -4, 99);
    reflection.addColorStop(0, '#f5fcff11');
    reflection.addColorStop(.15, '#f5fcff48');
    reflection.addColorStop(.29, '#f5fcff15');
    reflection.addColorStop(.65, '#f5fcff05');
    reflection.addColorStop(1, '#f5fcff00');
    c.fillStyle = reflection;
    c.fillRect(0,0,w,h);
    for (let j=0; j<2; j++) {
      c.fillStyle = '#4c3926';
      c.fillRect(0,j ? h-8 : 0,w,8);
      c.fillStyle = '#c9a775';
      c.fillRect(0,j ? h-12 : 8,w,4);
    }
  });
}

/** Enamel mechanical ticket press. The side plate bolts to the cab wall.
 * The paper, plunger and folded sleeve move independently of the coach. */
export function press(p: Paint, inService = false) {
  const { x, y, z } = counter;
  const steelwork = new Builder('indexed');
  const { b, l } = p;
  // Driver partition, two hand posts, steel kick strip and rebate.
  ease(b, 0.056, 0.977, 0.938, 0.012, '#4b302f', [x + 0.083, 0.488, z - 0.028]);
  b.box(0.01, 0.521, 0.787, enamelled, [x + 0.055, 0.395, z - 0.032]);
  for (const d of [-1, 1]) {
    const u = z + d * 0.441 - 0.028;
    b.cyl(0.021, 0.021, d === -1 ? 2.313 : 1.015, brass, [x + 0.066, d === -1 ? 1.155 : 0.514, u], undefined, 12);
    b.cyl(0.036, 0.044, 0.083, black, [x + 0.066, 0.048, u]);
    for (const h of [0.135, 0.177, 0.993]) b.cyl(0.027, 0.026, 0.021, steel, [x + 0.066, h, u]);
    if (d === 1) b.ball(0.023, trim, [x + 0.066, 1.017, u]);
    for (const h of [0.21, 0.58, 0.85]) steelwork.ball(0.009, brass, [x + 0.048, h, u - d * 0.061], [0.39, 1, 1], 7);
  }
  for (const h of [0.125, 0.98]) b.box(0.071, 0.038, 0.914, black, [x + 0.069, h, z - 0.028]);
  b.box(0.013, 0.027, 0.902, brass, [x + 0.032, 0.101, z - 0.029]);
  b.box(0.04, 0.013, 0.877, trim, [x + 0.067, 1.002, z - 0.029]);
  // Keep the carry handle behind the moving plungers. The leather
  // wrap terminates at brass ferrules level with the two outer buttons.
  // The aisle press lifts out by hand. Give it four centimetres more
  // clearance than the low, permanently installed street counter.
  const railHeight = inService ? 1.387 : 1.431;
  for (const d of [-1, 1]) {
    const path = new T.CatmullRomCurve3([
      new T.Vector3(x+.077,.978,z+.23*d),
      new T.Vector3(x+.061,1.04,z+.236*d),
      new T.Vector3(x+.066,1.305,z+.234*d),
      new T.Vector3(x+.108,railHeight-.022,z+.212*d),
      new T.Vector3(x+.128,railHeight,z+.173*d),
      new T.Vector3(x+.128,railHeight,z+.126*d),
    ]);
    steelwork.add(new T.TubeGeometry(path,17,.019,10,false),steel);
    steelwork.cyl(.023,.0275,.013,black,[x+.067,1.0145,z+.234*d],undefined,12);
    steelwork.cyl(.022,.0235,.006,brass,[x+.065,1.024,z+.235*d],undefined,12);
    for (const [offset, r, tint] of [[.098,.0225,'#402025'],[.117,.023,brass],[.127,.022,black]] as const)
      steelwork.cyl(r,r,.009,tint,[x+.128,railHeight,z+d*offset],[half,0,0],16);
  }
  steelwork.cyl(.0218,.0218,.25,'#623130',[x+.128,railHeight,z],[half,0,0],18);
  for (let i=-6; i<=6; i++)
    steelwork.box(.0018,.0015,.008,'#b39673',[x+.107,railHeight+.005,z+i*.014]);
  for (const d of [-1, 1])
    for (const h of [1.04, 1.307]) {
      beam(steelwork, [x + 0.083, h, z + 0.239 * d], [x + 0.083, h, z + 0.171 * d], 0.019, trim);
    }
  // Deep casing, lip, inset and a chrome frame around a paper drum.
  plate(steelwork, 0.391, 0.437, 0.168, 0.051, enamelled, [x + 0.077, y + 0.027, z], flat, 0.012);
  plate(steelwork, 0.386, 0.428, 0.009, 0.047, trim, [x - 0.007, y + 0.026, z], flat);
  plate(steelwork, 0.373, 0.415, 0.019, 0.041, '#23504e', [x - 0.016, y + 0.026, z], flat, 0.006);
  plate(steelwork, 0.337, 0.158, 0.033, 0.024, black, [x - 0.031, y + 0.118, z], flat, 0.006);
  plate(steelwork, 0.312, 0.132, 0.015, 0.018, brass, [x - 0.05, y + 0.116, z], flat, 0.003);
  plate(steelwork, 0.29, 0.104, 0.02, 0.013, shadow, [x - 0.054, y + 0.115, z], flat);
  const drum = new T.Mesh(new T.PlaneGeometry(0.261, 0.076), new T.MeshBasicMaterial({ map: register() }));
  drum.position.set(x - 0.065, y + 0.115, z);
  drum.rotation.y = -half;
  p.group.add(drum);
  // Oil-darkened recesses and flush slotted screws.
  for (const d of [-1, 1])
    for (const h of [-0.14, 0.208]) {
      const at = z + d * .154;
      steelwork.cyl(.010,.011,.003,'#192825',[x-.0265,y+h,at],across,14);
      steelwork.cyl(.0085,.009,.003,brass,[x-.029,y+h,at],across,14);
      steelwork.cyl(.0064,.0067,.002,'#ceaf78',[x-.0305,y+h,at],across,14);
      steelwork.box(.0014,.0015,.010,shadow,[x-.0318,y+h,at],[h+.43*d,0,0]);
    }
  plate(steelwork, 0.285, 0.059, 0.028, 0.012, trim, [x - 0.033, y, z], flat);
  plate(steelwork, 0.266, 0.042, 0.039, 0.009, shadow, [x - 0.039, y, z], flat);
  steelwork.cyl(0.007, 0.007, 0.215, steel, [x - 0.062, y - 0.013, z], [half, 0, 0], 12);
  for (const d of [-1, 1]) steelwork.box(0.032, 0.01, 0.012, brass, [x - 0.06, y - 0.012, z + d * 0.114]);
  // Roller stops, lip and seven stamped louvres beneath the slot.
  for (const d of [-1, 1]) {
    steelwork.cyl(.0078,.0078,.009,black,[x-.062,y-.013,z+.092*d],[half,0,0],12);
    steelwork.cyl(.008,.008,.003,brass,[x-.062,y-.013,z+.1*d],[half,0,0],12);
    steelwork.box(.003,.003,.027,'#d2b680',[x-.0475,y+.024,z+.112*d]);
  }
  plate(steelwork,.177,.081,.004,.008,shadow,[x-.026,y-.095,z+.026],flat);
  for (let i = 0; i < 7; i++) {
    const h = y - .063 - i * .0105;
    steelwork.box(.006,.005,.166,enamelled,[x-.03,h,z+.026],[-.02,0,-.36]);
    steelwork.box(.002,.001,.165,'#627265',[x-.033,h+.0026,z+.026]);
  }
  for (const d of [-1, 1])
    steelwork.cyl(.011,.012,.004,brass,[x-.03,y-.095+d*.033,z-.131],across,14);
  steelwork.cyl(.023,.024,.009,brass,[x-.029,y-.094,z-.131],across,20);
  steelwork.cyl(0.019, 0.019, 0.012, black, [x - 0.031, y - 0.094, z - 0.131], across, 15);
  steelwork.cyl(.015,.015,.011,trim,[x-.035,y-.094,z-.131],across,20);
  l.ball(.012,'#f7b963',[x-.041,y-.094,z-.131],[.49,1,1],15,1.27);
  l.ball(.003,'#ffecc8',[x-.0466,y-.09,z-.135],[.36,.61,1],10,1.1);
  for (const d of [-1, 1]) {
    steelwork.cyl(0.034, 0.035, 0.015, brass, [x + 0.058, y + 0.056, z + d * 0.197], [half, 0, 0], 16);
    steelwork.cyl(0.028, 0.029, 0.011, black, [x + 0.058, y + 0.056, z + d * 0.208], [half, 0, 0], 16);
  }
  // Four spring keys, each with an ivory cap, one depressed with the stamp.
  const lever = new T.Group(),
    key = new Builder('indexed');
  for (let n = 0; n < 4; n++) {
    const u = z - 0.1125 + n * 0.075;
    steelwork.lathe([[.031,0],[.031,.006],[.029,.011],[.0255,.011],[.0255,0]],black,
      [x+.067,y+.241,u],undefined,18);
    steelwork.cyl(.030,.0305,.002,trim,[x+.067,y+.245,u],undefined,18);
    const k = n === 2 ? key : steelwork;
    k.cyl(0.011, 0.011, 0.025, brass, [x + 0.067, y + 0.258, u], undefined, 10);
    k.cyl(.0245,.023,.003,trim,[x+.067,y+.267,u],undefined,18);
    k.lathe([[.024,.268],[.024,.275],[.022,.28],[.019,.282],[.015,.28],[0,.28]],
      n===2 ? red : milk,[x+.067,y,u],undefined,20);
    k.cyl(.011,.013,.001,n===2 ? '#b64a38' : '#d5c8b0',[x+.067,y+.2805,u],undefined,18);
  }
  const plunger = key.mesh(rubbedMetal(),false);
  dressPanel(plunger.geometry,'brushed');
  lever.add(plunger);
  const body = steelwork.mesh(rubbedMetal(), false);
  dressPanel(body.geometry,'brushed');
  body.name = 'cab-press';
  p.group.add(body, lever);
  if (inService) return () => {};
  const { slip: ticket, flex } = paper();
  ticket.visible = false;
  p.group.add(ticket);
  const receive = receivingHand(ticket);
  return (u: number) => {
    if (u >= 0.918 || u <= 0.46) {
      ticket.visible = false;
      lever.position.y = 0;
      return;
    }
    receive(u);
    flex(u);
    const feed = 0.615 * smooth(0.46, 0.517, u) + 0.385 * smooth(0.532, 0.587, u);
    const lift = unroll(u);
    const pocket = putAway(u);
    lever.position.y = -0.019 * smooth(0.506, 0.527, u) * (1 - smooth(0.53, 0.564, u));
    ticket.visible = true;
    const turn = inHand(ticket.position, u, feed);
    ticket.rotation.set(
      -half + 0.879 * lift - 0.48 * pocket + 0.097 * smooth(0.692, 0.781, u),
      -half + turn * lift,
      -0.116 * lift + 0.149 * pocket + 0.083 * smooth(0.702, 0.79, u),
      'YXZ',
    );
  };
}
