import * as T from 'three';
import { Builder, canvasTexture } from '../core/builder';
import { direction, elevation, half, FIFTH } from './line';
import { cutThrough } from './pavement';
import { perpendicular, type Signal } from './schedule';
import { pedFace } from './crossing';

const yolk = '#d19838',
  seal = '#202629',
  metal = '#555958';
const ember = '#ff7928';
type Panel = { lamp: Signal; matrix: T.Matrix4; along: boolean };

// An atlas of lamps, including the unlit half of each clearing flash.
// The figures remain readable at the resolution of a wing mirror.
function crossings() {
  return canvasTexture(8 * 144, 6 * 82, (ctx, w, h) => {
    ctx.fillStyle = '#11171b';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i <= 41; i++) {
      ctx.save();
      ctx.translate((i % 8) * 144, Math.floor(i / 8) * 82);
      ctx.shadowBlur = 5;
      if (i === 1) {
        ctx.strokeStyle = ctx.fillStyle = ctx.shadowColor = '#fffbec';
        ctx.beginPath();
        ctx.arc(71, 15, 7, 0, 2 * Math.PI);
        ctx.fill();
        ctx.lineWidth = 9;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(53, 45);
        ctx.lineTo(57, 32);
        ctx.lineTo(70, 26);
        ctx.lineTo(83, 39);
        ctx.lineTo(94, 40);
        ctx.stroke();
        ctx.lineWidth = 13;
        ctx.beginPath();
        ctx.moveTo(70, 27);
        ctx.lineTo(69, 44);
        ctx.stroke();
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(51, 68);
        ctx.lineTo(63, 57);
        ctx.lineTo(68, 43);
        ctx.lineTo(81, 54);
        ctx.lineTo(88, 69);
        ctx.stroke();
      } else {
        ctx.strokeStyle = ctx.fillStyle = ctx.shadowColor = ember;
        if (i < 22) {
          ctx.save();
          ctx.translate(i === 0 ? 69 : 32, 41);
          ctx.beginPath();
          ctx.ellipse(2, 8, 17, 18, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(-8, 18, 22, 9);
          ctx.lineWidth = 6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-8, 14);
          ctx.lineTo(-23, -1);
          for (let j = 0; j < 4; j++) {
            ctx.moveTo(-12 + j * 9, 4);
            ctx.lineTo(-12 + j * 9, [-19, -26, -29, -24][j]);
          }
          ctx.stroke();
          ctx.restore();
        }
        if (i > 1) {
          ctx.font = 'bold 66px "Barlow Condensed", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(String(((i - 2) % 20) + 1), 100, 63, 69);
        }
      }
      ctx.restore();
    }
  });
}
function lamps() {
  return canvasTexture(3 * 80, 232, (g) => {
    g.fillStyle = '#24211e';
    g.fillRect(0, 0, 240, 232);
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < 3; k++) {
        const color = k === i ? ['#ff3622', '#ffc038', '#30ff91'][k] : ['#412227', '#39301e', '#153427'][k];
        g.shadowColor = g.fillStyle = color;
        g.shadowBlur = k === i ? 15 : 0;
        g.beginPath();
        g.arc(i * 80 + 40, 40 + k * 76, 30, 0, Math.PI * 2);
        g.fill();
        if (k === i) {
          g.fillStyle = '#ffffff31';
          g.beginPath();
          g.arc(i * 80 + 35, 35 + k * 76, 20, 0, 2 * Math.PI);
          g.fill();
        }
      }
  });
}

function plates(n: number, side = false) {
  const attr = side ? 'light' : 'symbol';
  const geo = side ? new T.PlaneGeometry(0.427, 1.236) : new T.PlaneGeometry(0.683, 0.391);
  geo.setAttribute(attr, new T.InstancedBufferAttribute(new Float32Array(n), 1).setUsage(T.DynamicDrawUsage));
  const mat = new T.MeshBasicMaterial({ map: side ? lamps() : crossings(), toneMapped: false });
  mat.color.multiplyScalar(side ? 2.7 : 1.72);
  const cw = side ? 3 : 8,
    ch = side ? 1 : 6;
  mat.customProgramCacheKey = () => 'crosswalk-1-' + attr;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      `attribute float ${attr};\n` +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
    #include <uv_vertex>
    vec2 tile=vec2(mod(${attr},${cw}.),${ch - 1}.-floor(${attr}/${cw}.));
    vMapUv=(tile+vMapUv*.977+.0115)/vec2(${cw}.,${ch}.);
  `,
      );
  };
  const mesh = new T.InstancedMesh(geo, mat, n);
  mesh.name = side ? 'Crosstown lenses' : 'Crossing countdowns';
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return mesh;
}

function moment(x: number, y: number, z: number, yaw: number) {
  return new T.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
}

export class PedHeads {
  readonly plates: Panel[] = [];
  readonly sides: Panel[] = [];
  readonly displays: T.InstancedMesh;
  readonly sideSignal: T.InstancedMesh;
  readonly samples: number[] = [];
  readonly sideSamples: Panel[] = [];
  constructor(plan: Signal[], bank: (l: Signal) => Builder, group: T.Group) {
    for (const l of plan) {
      if (l.turn || !l.axis) continue;
      const b=bank(l)
      const width = half(l.x),
        order = direction(l.street);
      for (const dx of [-1, 1])
        for (const dz of [-1, 1]) {
          const x = l.x + dx * (width + 0.755),
            z = l.z + dz * (l.width + 1.14),
            y = elevation(z);
          const east = dx > 0;
          const existing = dx === -dz && (l.x === FIFTH ? !east : east);
          const side = dx === dz && (order === 0 || dx === order) && (!east || l.x !== FIFTH || cutThrough(l.street));
          const height = side ? 5.79 : 3.12;
          if (!existing) {
            b.cyl(0.061, 0.081, height, metal, [x, y + height * 0.5, z], undefined, 7);
            b.cyl(0.132, 0.17, 0.41, seal, [x, y + 0.27, z], undefined, 8);
            b.cyl(0.09, 0.103, 0.085, metal, [x, y + height, z], undefined, 7);
          }
          if (side) {
            const a = dx > 0 ? -Math.PI / 2 : Math.PI / 2;
            const pz = z - dz * 2.32;
            b.cyl(0.059, 0.054, 2.71, metal, [x, y + 5.62, z - dz * 1.31], [Math.PI / 2, 0, 0], 7);
            b.box(0.305, 1.36, 0.534, yolk, [x, y + 4.974, pz]);
            b.box(0.153, 1.31, 0.477, seal, [x - dx * 0.153, y + 4.974, pz]);
            this.sides.push({ lamp: l, along: false, matrix: moment(x - dx * 0.232, y + 4.974, pz, a) });
          }
          for (const along of [false, true]) {
            const a = along ? (dz > 0 ? Math.PI : 0) : -dx * Math.PI * 0.5;
            const cx = x + dx * (along ? 0.353 : -0.198),
              cz = z + dz * (along ? -0.18 : 0.333);
            const ey = y + (along ? 2.416 : 2.573);
            const fx = Math.sin(a),
              fz = Math.cos(a);
            b.box(0.781, 0.484, 0.21, yolk, [cx, ey, cz], [0, a, 0]);
            b.box(0.726, 0.445, 0.167, seal, [cx + fx * 0.068, ey, cz + fz * 0.068], [0, a, 0]);
            b.box(0.746, 0.03, 0.242, seal, [cx + fx * 0.086, ey + 0.202, cz + fz * 0.086], [0, a, 0]);
            this.plates.push({ lamp: l, along, matrix: moment(cx + fx * 0.154, ey, cz + fz * 0.154, a) });
          }
        }
    }
    this.displays = plates(this.plates.length);
    this.sideSignal = plates(this.sides.length, true);
    group.add(this.displays, this.sideSignal);
  }
  update(t: number, x: number, z: number) {
    const m = this.displays,
      f = this.sideSignal;
    m.count = f.count = this.samples.length = this.sideSamples.length = 0;
    const signs = m.geometry.attributes.symbol,
      lights = f.geometry.attributes.light;
    for (let i = 0; i < this.plates.length; i++) {
      const { lamp, along, matrix } = this.plates[i];
      if (Math.abs(lamp.x - x) > 144 || Math.abs(lamp.z - z) > 157) continue;
      const step = pedFace(lamp, t, along);
      this.samples.push(i);
      m.setMatrixAt(m.count, matrix);
      signs.setX(
        m.count++,
        step.action === 'wait' ? 0 : step.action === 'walk' ? 1 : 1 + step.seconds + (t % 1 > 0.54 ? 20 : 0),
      );
    }
    for (const p of this.sides) {
      if (Math.abs(p.lamp.x - x) > 249 || Math.abs(p.lamp.z - z) > 280) continue;
      const on = perpendicular(p.lamp, t);
      this.sideSamples.push(p);
      f.setMatrixAt(f.count, p.matrix);
      lights.setX(f.count++, on === 'red' ? 0 : on === 'amber' ? 1 : 2);
    }
    for (const o of [m, f])
      if (o.count) {
        o.instanceMatrix.clearUpdateRanges();
        o.instanceMatrix.addUpdateRange(0, 16 * o.count);
        o.instanceMatrix.needsUpdate = true;
      }
    signs.needsUpdate = lights.needsUpdate = true;
  }
}
