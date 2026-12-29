import * as T from 'three';
import { ease, plate } from '../core/joinery';
import { curve, Paint, half } from './art';
import { collar } from './knit';
import { sling } from './sling';
import { plume } from './pinions';
import { felt, tailor } from './tailoring';
import { dressPanel, gloveLeather } from '../bus/cabFinish';

const cloth = '#1d4653',
  ocean = '#2c6069',
  binding = '#102735',
  leather = '#66312a',
  sole = '#412429',
  oak = '#975034',
  enamel = '#184351',
  brass = '#bb8b4d',
  gold = '#eac07c',
  vermilion = '#d3352e',
  rust = '#ab2729';

function coatFrame(driving: boolean) {
  const p = new Paint(),
    { b } = p;
  // A pear-shaped double-breasted coat with two piping seams and a dropped hem.
  b.ball(0.24, binding, [0, 0.309, 0.013], [0.988, 0.688, 0.91], 22);
  b.ball(0.225, enamel, [0, 0.771, 0], [0.746, 0.768, 0.726], 16);
  tailor(
    b,
    [
      [0.225, 0.134, 0.127],
      [0.244, 0.244, 0.225],
      [0.271, 0.279, 0.248],
      [0.323, 0.28, 0.25],
      [0.444, 0.289, 0.261],
      [0.57, 0.276, 0.25],
      [0.651, 0.265, 0.22],
      [0.726, 0.174, 0.173],
    ],
    cloth,
    undefined,
    undefined,
    36,
  );
  tailor(
    b,
    [
      [0.251, 0.268, 0.242],
      [0.26, 0.28, 0.25],
      [0.281, 0.282, 0.252],
      [0.291, 0.281, 0.252],
    ],
    binding,
  );
  tailor(
    b,
    [
      [0.29, 0.282, 0.252],
      [0.296, 0.284, 0.253],
      [0.3, 0.281, 0.252],
    ],
    brass,
  );
  b.ball(0.157, '#143545', [0, 0.569, -0.154], [0.914, 0.868, 0.727], 15);
  for (const d of [-1, 1]) {
    // The front halves overlap on a slant below a pair of turned lapels.
    plume(
      b,
      [d * 0.147, 0.677, -0.19],
      [d * 0.026, 0.362, -0.26],
      [1, 0, 0],
      0.097,
      0.02,
      '#1a505f',
      0.025,
      0.14 * d,
      9,
    );
    plume(b, [d * 0.189, 0.675, -0.184], [d * 0.029, 0.435, -0.274], [1, 0, 0], 0.062, 0.02, ocean, 0.027, 0.24 * d, 9);
    curve(
      b,
      [
        [d * 0.144, 0.657, -0.234],
        [d * 0.108, 0.567, -0.266],
        [d * 0.038, 0.464, -0.282],
      ],
      0.0047,
      '#cf9343',
      9,
    );
    for (let i = 0; i < 3; i++) {
      const y = 0.338 + i * 0.087;
      b.ball(0.02, binding, [d * 0.084, y - 0.003, -0.245], [1, 1, 0.827], 9);
      b.ball(0.017, brass, [d * 0.084, y, -0.253], [1, 1, 0.77], 10);
      b.ball(0.008, gold, [d * 0.084 - 0.003, y + 0.003, -0.262], [1, 1, 0.6], 7);
    }
    curve(
      b,
      [
        [d * 0.23, 0.519, -0.146],
        [d * 0.201, 0.4, -0.189],
        [d * 0.181, 0.315, -0.191],
      ],
      0.006,
      ocean,
      8,
    );
    // Tailored shoulder tabs.
    ease(b, 0.122, 0.029, 0.084, 0.013, binding, [d * 0.232, 0.674, 0.006], [0, 0, -d * 0.26]);
    b.ball(0.017, brass, [d * 0.206, 0.693, -0.002], 1, 9);
  }
  if (!driving) {
    sling(b);
    ease(b, 0.083, 0.06, 0.024, 0.004, brass, [0.017, 0.451, -0.301], [0, 0.054, -0.683]);
    ease(b, 0.055, 0.035, 0.024, 0.004, leather, [0.017, 0.451, -0.307], [0, 0.054, -0.683]);
    b.box(0.013, 0.045, 0.01, gold, [0.017, 0.451, -0.319], [0, 0.054, -0.683]);
  }
  if (!driving) b.ball(0.085, rust, [-0.173, 0.673, 0.238], [1.01, 0.816, 0.986], 13);
  const group = felt(p);
  group.add(collar());
  return group;
}
let dress: T.Group | undefined, drive: T.Group | undefined;
export function coat(seated = false) {
  return (seated ? (drive ??= coatFrame(true)) : (dress ??= coatFrame(false))).clone();
}

// Work boots with tread blocks that straddle the ribs of the pedals.
export function sock(d: number) {
  const p = new Paint(), { b } = p;
  ease(b,.169,.035,.251,.015,'#241f24',[0,.023,-.05],undefined,2);
  ease(b,.168,.012,.248,.005,'#ad6541',[0,.04,-.05]);
  for (const z of [-.138,-.1,-.061,-.022,.019,.054])
    for(const i of [-1,0,1]) b.box(.041,.007,.021,'#1a2029',[i*.048,.0065,z]);
  ease(b,.154,.099,.233,.044,'#723c30',[0,.079,-.048],undefined,2);
  ease(b,.161,.073,.106,.032,'#39282a',[0,.071,-.12],undefined,2);
  b.cyl(.068,.072,.081,leather,[0,.114,.006],undefined,14);
  b.cyl(.071,.071,.018,brass,[0,.143,.006],undefined,14);
  for(const z of [-.073,-.053]) {
    b.box(.081,.008,.009,gold,[0,.128,z]);
    for(const side of [-1,1]) b.ball(.008,brass,[side*.04,.127,z],1,7);
  }
  b.box(.009,.03,.044,brass,[d*.076,.086,.018]);
  b.box(.009,.014,.027,sole,[d*.079,.086,.018]);
  return felt(p);
}

/** Hinge pivots match the saddle and newspaper throw. Three articulated
 * digits close around the rail, with a short thumb on the far side. */
export function clockArm(d: number) {
  const p = new Paint(), { b } = p;
  b.ball(.108,cloth,[d*.036,-.034,0],[.89,1,1.07],18);
  b.cyl(.091,.079,.088,enamel,[d*.03,-.079,0],undefined,18);
  for(const [y,r,ink] of [[-.066,.095,binding],[-.078,.092,brass],[-.103,.087,gold]] as const)
    b.cyl(r,r,.009,ink,[d*.03,y,0],undefined,18);
  b.cyl(.059,.059,.125,binding,[d*.033,-.133,.003],[0,0,half],14);
  b.cyl(.046,.046,.014,brass,[d*.094,-.133,.003],[0,0,half],14);
  b.cyl(.024,.024,.016,oak,[d*.097,-.133,.003],[0,0,half],12);
  b.box(.018,.008,.027,gold,[d*.099,-.133,.003]);
  const cuff = felt(p);
  const hand = new Paint(), arm = hand.b;
  arm.cyl(.036,.036,.164,brass,[0,-.078,.021],[-.24,0,0],16);
  for (let i=0;i<3;i++) arm.cyl(.042,.042,.012,binding,[0,-.049-i*.023,.012+i*.005],[-.24,0,0],16);
  arm.cyl(.057,.068,.078,cloth,[0,-.14,.034],[-.24,0,0],18);
  arm.cyl(.069,.069,.012,brass,[0,-.176,.044],[-.24,0,0],18);
  arm.cyl(.046,.046,.028,binding,[0,-.19,.047],[-.24,0,0],16);
  ease(arm,.101,.093,.124,.025,enamel,[d*.014,-.233,.064],[-.17,0,0],2);
  ease(arm,.022,.056,.089,.009,brass,[d*.058,-.231,.062],[-.17,0,0]);
  for (let i=-1;i<=1;i++) {
    const z=.068+i*.044, h=-.289+.006*Math.abs(i);
    arm.cyl(.019,.019,.042,binding,[d*.024,h+.014,z],[half,0,0],10);
    ease(arm,.039,.046,.037,.012,brass,[d*.022,h-.006,z],[0,0,-d*.16]);
    arm.cyl(.014,.014,.039,sole,[d*.016,h-.028,z],[half,0,0],10);
    ease(arm,.046,.03,.035,.011,gold,[-d*.002,h-.033,z],[0,0,d*.29]);
  }
  ease(arm,.063,.036,.04,.011,brass,[-d*.026,-.229,.005],[.15,0,d*.38]);
  ease(arm,.025,.04,.036,.008,gold,[-d*.054,-.252,.009]);
  const wrist = felt(hand);
  wrist.position.set(d*.031,-.133,.003);
  cuff.add(wrist);
  return { cuff, wrist };
}

export function satchel() {
  const p = new Paint(),
    { b } = p;
  plate(b, 0.273, 0.211, 0.119, 0.035, sole, [0, 0, 0]);
  plate(b, 0.274, 0.208, 0.102, 0.022, oak, [0, 0, 0.001]);
  for (const d of [-1, 1]) {
    plate(b, 0.262, 0.191, 0.014, 0.027, leather, [0, 0, 0.056 * d]);
    plate(b, 0.256, 0.184, 0.014, 0.027, '#87412d', [0, 0.002, 0.058 * d]);
    b.ball(0.012, brass, [d * 0.138, -0.006, -0.001], 1, 8);
  }
  // A map, a letter with a postage label, and the edges of two document wallets.
  for (let j = 0; j < 3; j++)
    ease(
      b,
      0.194,
      0.101,
      0.008,
      0.003,
      ['#ddc281', '#fbdfa5', '#fff1cf'][j],
      [j * 0.007, 0.104 - 0.01 * j, 0.017 * j - 0.02],
      [-0.083, 0, -0.106 + j * 0.159],
    );
  b.box(0.03, 0.026, 0.003, '#487f6a', [0.078, 0.135, 0.016], [0, 0, 0.202]);
  plate(b, 0.282, 0.119, 0.023, 0.022, '#733122', [0, 0.044, 0.062]);
  plate(b, 0.28, 0.108, 0.026, 0.023, '#a35935', [0, 0.05, 0.065]);
  for (let i = 0; i < 18; i++) {
    const x = -0.112 + i * 0.013;
    b.box(0.008, 0.0029, 0.003, '#d3a371', [x, 0.006, 0.079]);
  }
  for (const s of [-1, 1]) {
    b.ball(0.009, brass, [s * 0.116, 0.024, 0.079], 1, 8);
    b.box(0.007, 0.054, 0.016, brass, [s * 0.026, -0.019, 0.093]);
    b.box(0.059, 0.008, 0.019, gold, [0, -0.019 + s * 0.025, 0.094]);
  }
  plate(b, 0.043, 0.128, 0.013, 0.013, leather, [0, 0.004, 0.084]);
  // Two unused punched holes, a keeper and the pin in the third.
  b.box(.046,.009,.008,sole,[0,.029,.092]);
  for (const y of [.012,-.038]) b.cyl(.003,.003,.003,'#2e2020',[0,y,.09],[half,0,0],8);
  b.ball(0.009, gold, [0, -0.019, 0.092], 1, 8);
  // Casing around a rolled copy of the departure sheet.
  b.cyl(0.028, 0.028, 0.221, '#f6deb0', [-0.028, 0.112, 0.046], [0, 0, half], 18);
  for (const d of [-1, 1]) {
    b.cyl(0.03, 0.03, 0.012, oak, [-0.027 + d * 0.073, 0.112, 0.046], [0, 0, half], 14);
    b.cyl(0.019, 0.019, 0.004, leather, [-0.028 + d * 0.11, 0.112, 0.046], [0, 0, half], 12);
  }
  const insignia = new Paint();
  for (const d of [-1, 1])
    for (let i = 0; i < 3; i++) {
      plume(
        insignia.b,
        [d * 0.033, 0.063 - i * 0.017, 0.086],
        [d * (0.13 - i * 0.027), 0.09 - i * 0.021, 0.083],
        [0, 1, 0],
        0.011,
        0.004,
        i === 0 ? '#ffe39b' : gold,
        0.001,
        0.025,
        5,
      );
    }
  const badge = felt(insignia),
    pack = felt(p);
  const cover = pack.children[0] as T.Mesh;
  dressPanel(cover.geometry, 'hide');
  cover.material = gloveLeather();
  pack.add(badge);
  return { pack, badge };
}
export function muffler() {
  const top = new Paint(),
    end = new Paint();
  for (const part of [top, end]) {
    ease(part.b, 0.137, 0.033, 0.17, 0.014, part === top ? rust : vermilion, [0, 0, 0.08]);
    for (const s of [-1, 1])
      curve(
        part.b,
        [
          [s * 0.062, -0.014, 0],
          [s * 0.063, -0.013, 0.085],
          [s * 0.062, -0.014, 0.161],
        ],
        0.004,
        rust,
        4,
      );
  }
  for (const z of [0.095, 0.134]) ease(end.b, 0.139, 0.035, 0.015, 0.006, gold, [0, 0, z]);
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 0.0166;
    curve(
      end.b,
      [
        [x, 0.003, 0.159],
        [x - 0.003, 0.002, 0.191],
        [x + Math.sin(i * 57) * 0.006, -0.014, 0.227 + 0.009 * Math.sin(4 * i)],
      ],
      0.0069,
      i % 2 ? vermilion : rust,
      4,
    );
  }
  const root = felt(top),
    tip = felt(end);
  tip.position.z = 0.158;
  root.add(tip);
  return { root, tip };
}
