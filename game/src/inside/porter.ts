import * as T from 'three';
import { damp, smooth } from '../core/math';
import { curve, Paint, PI, sign } from './art';
import { courierHead, lamps, windingKey } from './courier';
import { felt, tailor } from './tailoring';

const dark = '#50282a',
  thread = '#f7c682',
  braid = '#d89f4c',
  down = '#fff0c5',
  feltBlue = '#12334b';

function crown(post: boolean) {
  const p = new Paint(),
    { b } = p;
  const cloth = post ? '#a32939' : feltBlue,
    band = post ? '#692135' : '#102735',
    rim = post ? '#e65a42' : '#247177';

  // Peaked railway cap, pinched at the sides with a raised front.
  tailor(
    b,
    [
      [0.204, 0.183, 0.18],
      [0.209, 0.225, 0.219, 0, -0.003],
      [0.222, 0.244, 0.234],
      [0.273, 0.254, 0.25, 0, -0.011],
      [0.294, 0.261, 0.255, -0.01, -0.016],
      [0.358, 0.318, 0.302, -0.025, -0.047],
      [0.374, 0.319, 0.302, -0.026, -0.047],
      [0.39, 0.301, 0.283, -0.025, -0.046],
      [0.398, 0.234, 0.207, -0.018, -0.036],
      [0.4, 0.161, 0.136, -0.01, -0.02],
      [0.407, 0.001, 0.001],
    ],
    cloth,
    undefined,
    undefined,
    42,
  );
  tailor(
    b,
    [
      [0.219, 0.247, 0.241],
      [0.227, 0.251, 0.246],
      [0.277, 0.256, 0.254, 0, -0.011],
      [0.295, 0.264, 0.259, -0.011, -0.018],
    ],
    band,
  );
  tailor(
    b,
    [
      [0.348, 0.314, 0.301, -0.025, -0.045],
      [0.356, 0.321, 0.305, -0.025, -0.047],
      [0.367, 0.32, 0.305, -0.026, -0.047],
    ],
    rim,
    undefined,
    undefined,
    42,
  );
  tailor(
    b,
    [
      [0.367, 0.32, 0.305, -0.026, -0.047],
      [0.372, 0.323, 0.307, -0.026, -0.047],
      [0.378, 0.319, 0.302, -0.026, -0.047],
    ],
    braid,
    undefined,
    undefined,
    42,
  );
  // Stitched crown panels and a cloth button in the middle.
  for (let j = 0; j < 6; j++) {
    const a = ((j + 0.5) * PI) / 3,
      x = Math.sin(a),
      z = Math.cos(a);
    curve(
      b,
      [
        [0.016 * x, 0.407, 0.016 * z],
        [0.164 * x, 0.401 - 0.02 * z, 0.136 * z - 0.01],
        [0.233 * x, 0.398 - 0.036 * z, 0.207 * z - 0.018],
        [0.302 * x, 0.39 - 0.046 * z, 0.283 * z - 0.025],
        [0.318 * x, 0.377 - 0.047 * z, 0.302 * z - 0.026],
      ],
      0.0029,
      rim,
      8,
    );
  }
  b.ball(0.03, band, [0, 0.406, 0], [1, 0.44, 1], 12);
  b.ball(0.016, braid, [0, 0.417, 0], [1, 0.3, 1], 11);
  // The peak sweeps over the forehead only. A slight droop at the ends.
  b.ball(0.237, '#1a151e', [0, 0.221, -0.166], [1, 0.06, 0.877], 22);
  b.ball(0.234, '#2d2930', [0, 0.228, -0.164], [1, 0.064, 0.875], 22);
  curve(
    b,
    [
      [-0.228, 0.221, -0.197],
      [-0.156, 0.221, -0.321],
      [0, 0.221, -0.373],
      [0.156, 0.221, -0.321],
      [0.228, 0.221, -0.197],
    ],
    0.0045,
    braid,
    26,
  );
  curve(
    b,
    [
      [-0.228, 0.266, -0.105],
      [-0.166, 0.248, -0.2],
      [0, 0.253, -0.26],
      [0.166, 0.248, -0.2],
      [0.228, 0.266, -0.105],
    ],
    0.0087,
    braid,
  );
  for (const s of [-1, 1]) {
    b.ball(0.021, braid, [s * 0.232, 0.262, -0.11], [0.81, 1, 1], 9);
    b.ball(0.012, thread, [s * 0.239, 0.268, -0.119], 1, 8);
    // Pressed brass chevrons on the post horn badge.
    for (let i = 0; i < 3; i++) {
      const y = .349 - .017*i;
      curve(b, [[s*.050, y, -.313+i*.008], [s*.079, y+.008, -.31+i*.008],
        [s*(.121-.012*i),y+.022,-.29+i*.008]],.0054, i === 0 ? thread : braid, 5);
    }
    // Two eyelets above a leather adjuster.
    for (let i = 0; i < 2; i++) {
      const a = s * (1.1 + 0.19 * i);
      b.ball(0.012, braid, [0.288 * Math.sin(a), 0.314 - 0.03 * Math.cos(a), 0.277 * Math.cos(a) - 0.015], 1, 8);
      b.ball(0.009, band, [0.293 * Math.sin(a), 0.314 - 0.03 * Math.cos(a), 0.281 * Math.cos(a) - 0.015], 1, 8);
    }
    curve(
      b,
      [
        [s * 0.196, 0.229, 0.16],
        [s * 0.118, 0.227, 0.224],
        [s * 0.028, 0.23, 0.253],
      ],
      0.01,
      '#95533a',
      9,
    );
  }
  b.ball(0.064, braid, [0, 0.337, -0.304], [1, 1, 0.38], 20);
  b.ball(0.052, post ? '#942d31' : '#173b46', [0, 0.337, -0.313], [1, 1, 0.393], 18);
  b.ball(0.037, thread, [0, 0.336, -0.322], [1, 1, 0.39], 14);
  // A tiny clock between the two swept brass bars.
  for (let k=0;k<12;k++) {
    const a=k*PI/6;
    b.box(.003,.006,.003,dark,[.03*Math.sin(a),.337+.03*Math.cos(a),-.334],[0,0,-a]);
  }
  b.box(.005,.025,.005,dark,[-.008,.345,-.339],[0,0,.81]);
  b.box(.005,.022,.005,dark,[.007,.343,-.339],[0,0,-.88]);
  b.ball(.005,'#b42e23',[0,.336,-.344],1,7);
  for (const s of [-1, 1]) {
    b.box(0.009, 0.049, 0.016, braid, [s * 0.026, 0.246, 0.25]);
    b.box(0.061, 0.008, 0.019, thread, [0, 0.246 + s * 0.021, 0.25]);
  }
  if (post) {
    b.box(0.147, 0.083, 0.012, down, [0, 0.299, 0.26], [-0.22, 0, 0]);
    for (const s of [-1, 1]) b.box(0.082, 0.008, 0.01, dark, [s * 0.035, 0.318, 0.267], [-0.22, 0, s * 0.52]);
    b.ball(0.016, '#bb3626', [0, 0.301, 0.271], [1, 1, 0.47], 9);
  }
  return felt(p);
}

// The night editor slips his spare pencil and a compositor’s pass into
// Pip’s cap band. The clip fits either uniform.
function reporter() {
  const p = new Paint(),
    { b } = p;
  const ox = -0.021;
  b.box(0.041, 0.053, 0.007, '#623525', [0, 0.258, 0.253]);
  b.box(0.029, 0.057, 0.009, braid, [0, 0.267, 0.255]);
  b.box(0.013, 0.079, 0.011, braid, [0, 0.308, 0.282], [0.657, 0, 0]);
  b.ball(0.012, thread, [0, 0.26, 0.261], 1, 10);
  b.box(0.173, 0.115, 0.006, '#efcd8b', [ox, 0.386, 0.329], [0, 0, 0.185]);
  b.box(0.168, 0.106, 0.002, down, [ox, 0.386, 0.333], [0, 0, 0.185]);
  b.box(0.168, 0.106, 0.002, down, [ox, 0.386, 0.325], [0, 0, 0.185]);
  for (const s of [-1, 1]) {
    const y = 0.386 + s * 0.043;
    b.box(0.147, 0.004, 0.013, '#822923', [ox - s * 0.008, y, 0.329], [0, 0, 0.185]);
  }
  const nib = new Paint();
  nib.b.cyl(0.0095, 0.0095, 0.202, '#ee9426', [0, 0.104, 0], undefined, 6);
  nib.b.cyl(0.0097, 0.0097, 0.017, '#f4ca7f', [0, 0.213, 0], undefined, 10);
  nib.b.cyl(0.0091, 0.0091, 0.015, '#d75246', [0, 0.228, 0], undefined, 8);
  nib.b.ball(0.009, '#d75246', [0, 0.235, 0], [1, 0.36, 1], 9);
  const rod = nib.finish();
  rod.position.set(-0.015, 0.26, 0.259);
  rod.rotation.set(0.25, 0, 0.526);
  const group = p.finish();
  group.add(rod);
  for (const s of [-1, 1]) {
    const label = sign(group, {
      text: 'PRESS',
      w: 0.151,
      h: 0.074,
      pos: [ox, 0.386, 0.329 + s * 0.0069],
      bg: down,
      fg: '#832a24',
      light: 1.07,
    });
    label.rotation.order = 'ZYX';
    label.rotation.set(0, s === 1 ? 0 : PI, 0.185);
  }
  group.rotation.y = PI - 0.919;
  return group;
}
function makeFace() {
  const shell = courierHead(),
    eyes = lamps(),
    hat = crown(false),
    mail = crown(true),
    press = reporter(),
    key = windingKey();
  return { shell, eyes, hat, mail, press, key };
}
let pattern: ReturnType<typeof makeFace> | undefined;
/** The seated and walking poses share every piece of geometry. Direction is -Z. */
export class Porter {
  readonly root = new T.Group();
  readonly cap = new T.Group();
  private glance = new T.Vector3(0, 0, 1);
  private hat: T.Group;
  private mail: T.Group;
  private press: T.Group;
  private eyes: T.Group;
  private key: T.Group;
  private focus = 0;
  private lift = 0;
  constructor() {
    const model = (pattern ??= makeFace());
    this.root.name = 'Pip';
    this.eyes = model.eyes.clone();
    this.hat = model.hat.clone();
    this.mail = model.mail.clone();
    this.press = model.press.clone();
    this.key = model.key.clone();
    this.root.add(model.shell.clone(), this.eyes, this.cap, this.key);
    this.cap.add(this.hat, this.mail, this.press);
    this.cap.scale.set(.96,.91,.939);
    this.cap.position.set(0, .025, -.025);
    this.uniform(false);
    this.update(1, 0);
  }
  uniform(mail: boolean, press = false) {
    this.press.visible = press;
    this.hat.visible = !mail;
    this.mail.visible = mail;
  }
  update(t: number, dt: number, attention = 0, lookUp = 0, flap = 0, reduce = false, holdEyes = false) {
    const a = reduce ? 0 : Math.sin(t * 1.69),
      hold = reduce ? 0 : smooth(0.25, 0.78, a) - smooth(0.26, 0.84, -Math.sin(t * 1.69 - 0.98));
    this.focus = damp(this.focus, attention * 0.011 + 0.006 * hold, 19, dt);
    this.lift = damp(this.lift, lookUp * 0.009 + flap * 0.008, 16, dt);
    const distance = Math.min(Math.abs((t % 8.57) - 2.43), Math.abs((t % 8.57) - 6.82), Math.abs((t % 8.57) - 7.115));
    const blink = holdEyes ? 1 : smooth(0.009, 0.096, distance);
    this.glance.set(this.focus * 9, this.lift * 8 - 0.022, blink);
    this.eyes.position.set(this.focus*1.38,.031+this.lift*1.7,0);
    this.eyes.scale.y=.083 + .917*blink;
    this.key.rotation.z=reduce ? .21 : .21 + Math.floor(t*2)*PI/18 + smooth(.87,1,(t*2)%1)*PI/18;
    this.cap.rotation.set(-0.025 - flap * 0.044, 0.014, -0.067 - this.focus * 1.85);
  }
}
