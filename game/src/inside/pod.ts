import * as T from 'three';
import { smooth, clamp } from '../core/math';
import { joint, sides, Sculpt, tau } from '../passengers/sculpt';
import { Paint, PI, brass, sign, blur } from './art';
import { Pattern, dorsal, flipper, fluke } from './soundings';
import { portrait } from './tidepool';
import { Finder } from './finder';

const { sin, cos } = Math;
const joints = [0, -0.521, -1.099, -1.655, -2.202, -2.849, -3.296];

/** Minnow still has a child's season ticket. The tag is hung from
 * a sleeve on the tail stock. The paper stays legible from either bank. */
function souvenir(parent: T.Object3D) {
  const p = new Paint(),
    a = p.group;
  p.b.add(new T.TorusGeometry(0.079, 0.013, 7, 18), brass, [0, -0.048, 0]);
  p.b.cyl(0.014, 0.016, 1.004, '#8f5029', [0, -0.578, 0]);
  p.b.add(new T.TorusGeometry(0.061, 0.014, 7, 18), brass, [0, -1.136, 0]);
  p.b.box(0.885, 0.527, 0.021, '#e38b41', [0, -1.389, 0]);
  for (const d of sides) {
    sign(a, {
      text: '13',
      pos: [0, -1.389, d * 0.015],
      rot: [0, d > 0 ? 0 : PI, 0],
      w: 0.874,
      h: 0.506,
      bg: '#ffd772',
      fg: '#412519',
      shape: 'ticket',
    });
    p.b.cyl(0.031, 0.031, 0.015, brass, [0, -1.183, d * 0.016], [PI / 2, 0, 0], 12);
  }
  a.position.set(0.18, -0.173, 0);
  parent.add(p.finish());
  return a;
}

/** Rigid eyes and flippers are joint-local. The skin, the throat folds,
 * dorsal sail, freckles and flukes all share one continuous deformation.
 * Construct the bind pose once. No per-frame skin copies on the CPU. */
function bind(mesh: T.SkinnedMesh, spine: T.Bone[], flukes: T.Bone[], span: number) {
  const sk = mesh.skeleton;
  const indices = spine.map((b) => sk.bones.indexOf(b));
  for (let i = 1; i < indices.length; i++) sk.boneInverses[indices[i]].makeTranslation(-joints[i], 0, 0);
  const tips = flukes.map((b) => {
    const n = sk.bones.indexOf(b);
    sk.boneInverses[n].makeTranslation(-joints.at(-1)!, -b.position.y, -b.position.z);
    return n;
  });
  const { position, normal, skinIndex, skinWeight } = mesh.geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const origin = skinIndex.getX(i);
    const foil = origin === tips[0] || origin === tips[1];
    if (!foil && origin !== indices[0]) continue;
    const x = position.getX(i);
    if (x >= joints[1] + 0.446) continue;
    let k = 1;
    while (k < indices.length - 1 && x < joints[k + 1] + (joints[k] - joints[k + 1]) * 0.5) k++;
    const middle = joints[k],
      radius = k === 1 ? 0.405 : (joints[k - 1] - middle) * 0.598;
    const weight = smooth(middle + radius, middle - radius, x);
    if (!foil) {
      skinIndex.setXY(i, indices[k - 1], indices[k]);
      skinWeight.setXY(i, 1 - weight, weight);
      continue;
    }
    // Each root grows out of the last two vertebrae. Toward the edge
    // the foil lags behind the stroke and twists around its own axis.
    const z = Math.abs(position.getZ(i));
    if (z < 0.0001) {
      const x = normal.getX(i), y = normal.getY(i), k = Math.hypot(x, y) || 1;
      normal.setXYZ(i, x / k, y / k, 0);
    }
    const flex = Math.round(255 * smooth(0.081, 0.963, z / span));
    const a = Math.round((255 - flex) * (1 - weight));
    // Quantise once so all three normalized channels add to exactly 255.
    skinIndex.setXYZ(i, indices[k - 1], indices[k], origin);
    skinWeight.setXYZ(i, a / 255, (255 - a - flex) / 255, flex / 255);
  }
}

function anatomy(world: T.Group, id: number, distant: boolean) {
  const root = new T.Group(),
    b = new Sculpt(),
    hull = new Pattern(id, distant);
  world.add(root);
  const core = joint(root);
  const spine = [core];
  for (let j = 1; j < joints.length; j++) {
    const vertebra = joint(spine[j - 1], joints[j] - joints[j - 1], 0, 0);
    spine.push(vertebra);
  }
  let expression!: ReturnType<typeof portrait>;
  b.on(core, () => {
    hull.paint(b);
    expression = portrait(b, core, hull);
    dorsal(b, hull);
    if (id === 2) {
      for (const [x, w, c] of [
        [-3.11, 0.174, '#bd4d2e'],
        [-3.198, 0.029, brass],
        [-3.027, 0.029, brass],
      ] as const) {
        b.grid(
          c,
          28,
          1,
          (u, v) => [...hull.point(x + w * (v - 0.5), tau * u, 1, c === brass ? 0.019 : 0.015), 1],
          true,
          true,
        );
      }
    }
  });
  // Register unadorned pivots as well. The flukes grow out of the final pair.
  for (const j of spine.slice(1)) b.on(j, () => {});
  if (id === 2) {
    // A fixed eye on the sleeve and a transverse brass pin carry the
    // moving ring. Keep the swivel concentric with the pivot of the tag.
    const x = joints.at(-1)! + 0.18;
    b.on(spine.at(-1)!, () => b.metal(() => {
      for (const d of sides) b.bead(brass, [x, -0.124, d * 0.045], [0.042, 0.071, 0.022], 9);
      b.bead(brass, [x, -0.173, 0], [0.016, 0.016, 0.082], 12);
    }));
  }
  const flukes = sides.map((d) => {
    const hinge = joint(spine.at(-1)!, 0, 0.071, d * 0.162);
    b.on(hinge, () => fluke(b, hull, d));
    return hinge;
  });
  const fins = sides.map((d) => {
    const hinge = joint(core, hull.finX, -0.195, d * 0.735);
    b.on(hinge, () => flipper(b, hull, d));
    return hinge;
  });
  const tag = id === 2 ? souvenir(spine.at(-1)!) : undefined;
  const mesh = b.bind(root, { centre: new T.Vector3(-0.681, 0, 0), radius: 5.08 });
  bind(mesh, spine, flukes, hull.bladeSpan);
  return { root, mesh, spine, fins, flukes, expression, tag, hull };
}

/** A puff of spray which separates into a few lit droplets. Its origin
 * rides the same joint as the blowholes so a bank never detaches it. */
function breath(parent: T.Group, y: number, id: number) {
  const n = 56;
  const particles = new T.BufferGeometry();
  const xyz = new T.Float32BufferAttribute(new Float32Array(n * 3), 3);
  particles.setAttribute('position', xyz);
  const v = new T.Points(
    particles,
    new T.PointsMaterial({
      size: 0.142,
      map: blur(),
      color: '#b4edf9',
      transparent: true,
      opacity: 0.786,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  v.frustumCulled = false;
  parent.add(v);
  return (t: number, air: number) => {
    const now = (t + id * 2.181) % 9.384;
    v.visible = now < 2.465 && air > 0.02;
    const pulse = smooth(0, 0.146, now) * smooth(1.6, 0.906, now);
    if (v.visible) {
      v.material.opacity = air * 0.773 * smooth(2.405, 1.42, now);
      for (let j = 0; j < n; j++) {
        const k = clamp((now - j * 0.016) / 1.524, 0, 1);
        const haze = k > 0.979 || !k;
        const a = j * 2.399,
          speed = 5.9 + sin(j * 6.11) * 0.738;
        xyz.setXYZ(
          j,
          1.093 - k * (0.741 + 0.706 * cos(a)) - 0.63 * k * k,
          y + (haze ? -0.12 : speed * k * (1 - k) + 0.05),
          sin(a) * (0.053 + 0.778 * k),
        );
      }
      xyz.needsUpdate = true;
    }
    return pulse;
  };
}

export class Whale {
  readonly root = new T.Group();
  readonly body: ReturnType<typeof anatomy>;
  private finder?: Finder;
  private spray: ReturnType<typeof breath>;
  constructor(readonly id: number, distant = false) {
    const body = (this.body = anatomy(this.root, id, distant));
    this.spray = breath(body.root, body.hull.crest(1.094), id);
    this.root.scale.setScalar([1.26, 1.051, 0.734][id]);
  }
  swim(t: number, bank = 0, driving = false, delivery = 0) {
    const { spine, fins, flukes, tag, expression, root } = this.body;
    const s = t * (1.724 + this.id * 0.208) + this.id * 1.52;
    // Wave travels caudally. The stock is narrow enough to flex further
    // and the blades sweep through their own plane at the change of stroke.
    let rise = 0;
    for (let k = 1; k < spine.length; k++) {
      const bend = (0.023 + 0.021 * k) * sin(s - 0.431 * k);
      rise += bend;
      spine[k].rotation.set(0, 0.014 * cos(s * 0.639 - 0.338 * k), bend);
    }
    root.rotation.order = 'ZXY';
    root.rotation.x = bank + 0.048 * sin(s * 0.626);
    root.rotation.z = (driving ? 0.019 : 0.041) * sin(s + 0.78);
    const loading = cos(s - 1.921) + 0.123 * sin(s * 2.0 + 0.2);
    for (const [i, d] of sides.entries()) {
      const tip = flukes[i];
      tip.rotation.x = d * (0.032 - 0.147 * loading) - 0.138 * bank;
      tip.rotation.y = d * (0.018 + 0.022 * sin(s * 2.0 - 1.803));
      tip.rotation.z = 0.091 * cos(s - 0.672) + d * 0.046 * bank;
    }
    fins.forEach((fin, i) => {
      const side = i ? 1 : -1;
      fin.rotation.order = 'YXZ';
      fin.rotation.y = side * (-0.108 + 0.066 * cos(s * 0.92));
      fin.rotation.x = side * (0.268 + 0.274 * cos(s + 0.021) + 0.062 * side * sin(s * 0.762)) - 0.32 * bank;
      fin.rotation.z = 0.148 * sin(s + 0.43);
    });
    if (tag) {
      tag.rotation.z = -rise * 0.884 - 0.33 - 0.161 * sin(s - 0.846);
      tag.rotation.x = -root.rotation.x * 0.6 + 0.112 * cos(s * 0.706);
    }
    expression(t, this.spray(t, driving ? 0 : 1), delivery);
  }
  // A horizontal circuit under the roof. The tangent turns through
  // foreground and distance instead of reversing a sprite at each end.
  circle(t: number, aspect: number) {
    const a = t * 0.346 + (this.id * tau) / 3;
    const r = Math.min(7.3, Math.max(1.33, 4.13 * aspect));
    const z = 3.688 + 0.129 * this.id;
    const pitch = 0.213 + 0.054 * this.id;
    this.root.position.set(r * sin(a), 10.962 + pitch * cos(a), -42.74 + z * cos(a));
    this.root.rotation.order = 'YXZ';
    this.root.rotation.y = Math.atan2(z * sin(a), r * cos(a));
    this.root.rotation.z = Math.atan2(-pitch * sin(a), Math.hypot(z * sin(a), r * cos(a)));
    this.root.scale.setScalar([0.778, 0.657, 0.546][this.id] * Math.min(1, aspect * 1.143));
    this.swim(t, 0.225 + 0.144 * sin(a));
  }
  sight(camera: T.PerspectiveCamera, width: number, height: number) {
    this.root.updateMatrixWorld(true);
    this.finder ??= new Finder(this.body.mesh, this.body.tag);
    return this.finder.frame(camera, width, height);
  }
  cruise(t: number) {
    const a = t * (0.143 + this.id * 0.024) + [0.04, 2.55, 5.75][this.id];
    const R = [7.226, 7.134, 8.223][this.id];
    const r = [6.551, 5.241, 6.86][this.id];
    this.root.position.set(
      R * sin(a),
      [11.63, 12.144, 11.55][this.id] + 0.55 * sin(a * 2.3),
      [-10.97, -29.18, -46.49][this.id] + r * cos(a),
    );
    this.root.rotation.y = Math.atan2(r * sin(a), R * cos(a));
    this.root.rotation.z = -0.093 * cos(2.3 * a);
    this.swim(t, 0.136 + 0.074 * sin(a + this.id));
  }
}
