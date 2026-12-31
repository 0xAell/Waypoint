import { Color, type Bone } from 'three';
import { joint, sides, tau, type Sculpt, type Point, type Side } from './sculpt';
import type { Human, Skin } from './portrait';

const { cos, sin, abs, sqrt, PI, min, max } = Math;
export type EyeType = Human | 'kappa' | 'wick' | 'child';
export interface Eye {
  top: Bone;
  bottom: Bone;
  gaze: Bone;
  brow: Bone;
  height: number;
  side: Side;
}

// Radius of the iris, height of the upper lid, angle at the temple, brow
// at rest. The emotional range of the performance is layered on this pose.
const cut: Record<EyeType, [number, number, number, number]> = {
  jac: [0.625, 0.491, 0.1, 0.046],
  moss: [0.614, 0.455, 0.015, -0.124],
  linnet: [0.645, 0.527, 0.024, -0.081],
  nina: [0.672, 0.58, 0.041, -0.067],
  tock: [0.587, 0.519, -0.069, -0.168],
  gus: [0.592, 0.408, -0.022, 0.077],
  yaga: [0.623, 0.487, 0.016, -0.097],
  driver: [0.596, 0.441, -0.053, -0.112],
  count: [0.556, 0.362, 0.181, 0.254],
  child: [0.666, 0.722, -0.04, -0.127],
  local: [0.609, 0.468, -0.019, -0.113],
  wick: [0.96, 0.58, 0, 0],
  kappa: [0.695, 0.646, -0.04, -0.127],
};

/** Separate the soft reflected window from the colour of the iris. The
 * limbal ring and cast shadow are part of the glass, in the same draw
 * as the skin. The glints travel behind the lids on each blink. */
function glass(b: Sculpt, type: EyeType, r: number, ink: string) {
  const wick = type === 'wick',
    young = type === 'nina',
    local = type === 'local';
  const iris = cut[type][0],
    pupil = young ? 0.592 : wick ? 0.569 : type === 'count' ? 0.488 : 0.535;
  const radius = [0, pupil * 0.81, pupil, pupil + 0.033, pupil + 0.102, 0.767, 0.876, 0.943, 1];
  // A thin amber collar around the pupil. The outside darkens to a shade
  // of the actor's own iris, particularly important for grey and blue eyes.
  const pigment = new Color(ink);
  const collar = pigment.clone().lerp(new Color('#b47b3e'), local ? 0.327 : 0.23);
  const rim = pigment.clone().multiplyScalar(0.21).lerp(new Color('#171c20'), 0.38);
  const col = ['#171922', '#101218', '#15151b', rim, collar, pigment, pigment, rim, '#18191d'];
  b.surface(
    0.061,
    0.008,
    () =>
      b.grid(
        '#1b1c28',
        local ? 26 : 44,
        radius.length - 1,
        (u, _v, _i, j) => {
          const a = u * tau,
            c = cos(a),
            t = radius[j] * iris;
          // Stay below the facet count of the commuter eye. The iris sits
          // in shadow under the upper lid, with reflected light below it.
          const fibres = 1 + 0.24 * sin(a * (local ? 9 : 15) + 0.61 * sin(3 * a)) + 0.14 * cos(7 * a);
          const tint = j === 4 || j === 5 || j === 6
            ? (0.94 - 0.51 * c) * (j === 6 ? 0.67 : 1.16) * fibres
            : 1 - 0.24 * c * t;
          return [r * t * sin(a), r * t * c, -r * (sqrt(1 - t * t) + 0.024), tint, col[j]];
        },
        true,
      ),
    wick ? 0.37 : 0.049,
  );
  // A warm window reflection, cool bounce beneath it and a little
  // highlight from its divider, all carried by the existing gaze joint.
  b.light(0.41, () => {
    if (local) {
      b.bead('#fff2d5', [-r * 0.17, r * 0.177, -r * 0.995], [r * 0.087, r * 0.062, r * 0.02], 10, -.2);
      b.bead('#ffe8bb', [-r * 0.313, r * 0.14, -r * 0.965], r * 0.031, 6);
      b.bead('#88a5b1', [r * 0.23, -r * 0.18, -r * 0.98], [r * 0.081, r * 0.015, r * 0.018], 8, .29);
      return;
    }
    b.bead('#fff7e3', [-r * 0.19, r * 0.216, -r * 0.986], [r * 0.112, r * 0.084, r * 0.031], 12);
    b.bead('#a2c0c9', [r * 0.236, -r * 0.204, -r * 0.978], [r * 0.047, r * 0.024, r * 0.022], 8);
    b.bead('#f3d6ab', [-r * 0.348, r * 0.165, -r * 0.95], r * 0.028, 6);
  });
}

/** The edge of the lid is cut on a sphere. Eyelashes are grown from
 * points on that edge, so they travel with the fold as the eye closes. */
function lids(b: Sculpt, skin: Skin, type: EyeType, r: number, d: Side, top: Bone, bottom: Bone) {
  const liner = type === 'jac' || type === 'count';
  const young = type === 'nina';
  const lined = type === 'driver' || type === 'tock' || type === 'yaga' || skin.mature;
  const peach = new Color(skin.base).lerp(new Color(skin.flush), 0.308);
  const trim = liner ? '#231828' : young ? '#562530' : skin.crease;
  const crease = new Color(skin.crease).lerp(peach, lined ? 0.47 : 0.68);
  for (const sign of sides) {
    const upper = sign > 0;
    const radius = r * (upper ? 1.099 : 1.064);
    const rim = upper ? (liner ? 0.078 : young ? 0.064 : 0.051) : 0.031;
    const angles = [0, rim * 0.46, rim, rim + 0.049, 0.25, 0.458, 0.551, 0.626, 0.923, 1.255, 1.591];
    const colours = upper
      ? [trim, trim, trim, skin.flush, peach, skin.base, crease, peach, skin.base, skin.base, skin.base]
      : [
          skin.flush,
          peach,
          peach,
          skin.base,
          skin.base,
          skin.base,
          lined ? peach : skin.base,
          skin.base,
          skin.base,
          skin.base,
          skin.base,
        ];
    const tones = upper
      ? [0.55, 0.52, 0.669, 0.919, 1.021, 0.97, 0.973, 0.988, 0.985, 0.967, 0.92]
      : [1.028, 1.061, 1.02, 0.936, 0.933, 0.963, 0.97, 0.975, 1, 1, 1];
    // A lid follows the round eye up to the fold, then blends back into
    // the cheek or brow. Aim the outer rows along that softer plane.
    const pitch = upper
      ? [-0.26, -0.247, -0.201, -0.082, 0.026, -0.015, -0.053, -0.029, 0.129, 0.323, 0.584]
      : [0.498, 0.438, 0.309, 0.234, 0.291, 0.386, 0.4, 0.426, 0.426, 0.413, 0.404];
    // A bit more arch near the nose and a tapered outer corner.
    const corner = type === 'local' ? 0.054 : 0;
    const edge = (s: number) =>
      (upper ? 0.021 : 0.019) * sqrt(max(0, 1 - s * s)) -
      ((upper ? 0.211 : 0.122) + corner) * s * s -
      (upper ? 0.067 : -0.078) * s * d;
    b.on(upper ? top : bottom, () => {
      b.surface(0.023, 0.215, () =>
        b.grid(
          skin.base,
          type === 'local' ? 19 : 26,
          angles.length - 1,
          (u, _v, _i, j) => {
            const a = (u - 0.5) * PI * 1.005;
            const x = sin(a);
            const v = angles[j] + edge(x) * (1 - angles[j] / 1.59);
            const R = radius + (j === 1 ? r * 0.022 : j === 2 ? r * 0.017 : 0);
            return [
              R * x,
              sign * R * cos(a) * sin(v),
              -R * cos(a) * cos(v),
              tones[j] * (1 - (upper ? 0.156 : 0.089) * x * x),
              colours[j],
              [x * 0.179 + d * 0.038, pitch[j], -1],
            ];
          },
          false,
          !upper,
        ),
      );
      if (upper && (liner || young || type === 'local' && (skin.brow ?? 1) < .008))
        for (let i = 0; i < (liner ? 3 : 2); i++) {
          const s = d * (0.578 + 0.094 * i);
          const h = radius * sqrt(1 - s * s);
          const x = radius * s,
            a = edge(s) + rim * 0.56,
            y = h * sin(a),
            z = -h * cos(a);
          const n = (liner ? 0.681 : 0.413) * (1.012 - 0.079 * i);
          b.stroke(
            trim,
            [
              [x, y, z + r * 0.036, r * 0.039],
              [x + d * 0.189 * r * n, y + r * n * 0.044, z - r * n * 0.211, r * 0.031],
              [x + d * (0.416 + 0.102 * i) * r * n, y + r * n * (0.215 - 0.074 * i), z - r * n * 0.315, r * 0.005],
            ],
            4,
            5,
          );
        }
    });
  }
}

function eyebrow(b: Sculpt, skin: Skin, type: EyeType, d: Side, r: number) {
  const full = type === 'gus' || type === 'driver' || type === 'tock';
  const white = type === 'moss' || type === 'tock' || type === 'driver' || type === 'yaga';
  const w = r * (full ? 1.159 : 1.09),
    thick = skin.brow ?? (full ? 0.013 : type === 'nina' ? 0.0072 : 0.0082);
  const core = skin.hair;
  const lower = new Color(core).lerp(new Color(skin.crease), white ? 0.728 : 0.212).multiplyScalar(0.674);
  const light = new Color(core).lerp(new Color(white ? '#fff3dc' : '#be8153'), white ? 0.36 : 0.067);
  const combed = new Color();
  const root = new Color(core);
  const span = type === 'local' ? 13 : 19;
  const path = (t: number): Point => [
    d * w * (2 * t - 1),
    -0.005 + 0.015 * sin(PI * (0.077 + 0.95 * t)) + 0.003 * sin(PI * 2 * (t - 0.38)),
    -0.024 - 0.01 * sin(t * PI) + 0.026 * t ** 2,
  ];
  b.surface(0.021, 0.66, () =>
    b.grid(
      core,
      span,
      6,
      (u, v, _i, j) => {
        const [x, y, z] = path(u);
        const a = (v - 0.5) * PI * 1.172;
        const R = (0.06 + 0.958 * max(0, sin(u ** 0.87 * PI)) ** 0.657) * thick;
        const grain = sin(tau * u * 5 - 1.6 * v + d * 0.31);
        const tip = j === 5 ? 0.62 + 0.31 * grain : j === 4 ? 0.21 + 0.12 * grain : 0;
        combed.copy(j < 2 ? lower : root).lerp(light, tip);
        return [x, y + R * sin(a), z - 1.03 * R * cos(a), 0.96 + 0.06 * grain, combed];
      },
      false,
      d < 0,
    ),
  );
  if (type === 'local' && !skin.detail) return;
  // Short tufts turn at the ridge instead of ending in a hard stroke.
  for (let i = 0; i < (full ? 8 : 4); i++) {
    const p = i / (full ? 9 : 6);
    const [x, y, z] = path(0.037 + p * 0.916);
    const [xx, yy, zz] = path(min(0.99, 0.175 + p * 0.931));
    b.stroke(
      core,
      [
        [x, y, z - thick * 0.35, thick * 0.39],
        [xx, yy + thick * (0.55 + 0.382 * cos(i * 4.9)), zz - thick * 0.64, thick * 0.26],
        [xx + d * 0.009, yy + thick * (0.699 + 0.309 * cos(i * 4.9)), zz - thick * 0.34, 0.0001],
      ],
      4,
      5,
    );
  }
}

export function setEye(b: Sculpt, head: Bone, side: Side, at: Point, r: number, skin: Skin, type: EyeType) {
  const d = side,
    wick = type === 'wick',
    frog = type === 'kappa';
  const socket = joint(head, ...at);
  socket.rotation.y = -d * (wick ? 0.26 : frog ? 0.215 : 0.38);
  socket.scale.z = wick ? 0.677 : frog ? 0.736 : 0.634;
  socket.rotation.z = d * (skin.slant ?? cut[type][2]);
  const gaze = joint(socket),
    top = joint(socket),
    bottom = joint(socket);
  const local = type === 'local';
  const height = r + (wick ? 0.008 : local ? 0.011 : 0.014);
  const brow = joint(socket, 0, height, r * (frog ? 0.07 : -0.264));
  const rig: Eye = { top, bottom, gaze, brow, height, side };
  const rest = skin.aperture ?? cut[type][1];
  const opening = local ? rest * .829 + .029 : rest,
    browAngle = skin.arch ?? cut[type][3];
  const convergence = Math.atan(Math.tan(abs(socket.rotation.y)) * socket.scale.z) - (type === 'moss' ? 0.026 : 0);
  b.on(socket, () => {
    if (wick) b.bead('#241429', [0, 0, 0], r, 20);
    else {
      const white = new Color(local ? '#e2d9c9' : '#f2ebdc');
      const corner = new Color(skin.flush).lerp(white, 0.42);
      const tissue = new Color();
      b.surface(0.049, 0.012, () =>
        b.grid(
          '#fff3e1',
          type === 'local' ? 18 : 24,
          16,
          (u, v) => {
            const a = tau * u,
              el = PI * (v - 0.5);
            const x = sin(a) * cos(el),
              y = sin(el);
            // Darken gradually at both corners, a little pinker at the
            // tear duct. Keep this shadow still as the pupil looks round.
            const edge = x * x;
            tissue.copy(white).lerp(corner, edge * edge * (0.79 - 0.21 * x * d));
            const shade = local ? 0.13 * edge + 0.32 * max(0, y) : 0;
            return [
              r * x,
              r * y,
              -r * cos(a) * cos(el),
              1 - 0.361 * edge - 0.386 * max(y, 0) - 0.074 * abs(y) - shade,
              tissue,
            ];
          },
          true,
        ),
      );
    }
  });
  b.on(gaze, () => glass(b, type, r, skin.iris));
  if (!wick) {
    lids(b, skin, type, r, d, top, bottom);
    b.on(brow, () => eyebrow(b, skin, type, d, r));
  }
  return { rig, opening, browAngle, convergence, wick };
}
