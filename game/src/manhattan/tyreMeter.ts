import * as T from 'three';
import { Builder, canvasTexture, enamel } from '../core/builder';
import { pack } from '../bus/packing';
import { smooth } from '../core/math';
import type { BusModel } from '../bus/model';

const dial = (psi: number) => (psi / 160 - 0.5) * 4.66;
/** Spring gauge clipped to the left steer's rim during inspection only. */
export class TyreMeter {
  readonly head = new T.Group();
  private needle;
  private face;
  private glass = canvasTexture(512, 512, (g) => {
    g.translate(256, 256);
    g.fillStyle = '#fcf1d3';
    g.fillRect(-256, -256, 512, 512);
    g.strokeStyle = '#217855';
    g.lineWidth = 33;
    g.beginPath();
    g.arc(0, 0, 211, dial(104) - Math.PI * 0.5, dial(118) - Math.PI * 0.5);
    g.stroke();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 34px sans-serif';
    g.fillStyle = '#14242b';
    for (let i = 0; i <= 160; i += 2) {
      const a = dial(i),
        major = i % 20 === 0;
      g.save();
      g.rotate(a);
      g.fillRect(major ? -3 : -1.5, -236, major ? 6 : 3, major ? 47 : i % 10 === 0 ? 32 : 18);
      g.restore();
      if (major) g.fillText(String(i), Math.sin(a) * 150, -Math.cos(a) * 150);
    }
    g.font = 'bold 23px sans-serif';
    g.fillText('OL • 04', 0, -68);
    g.font = 'bold 39px sans-serif';
    g.fillText('PSI', 0, 94);
    g.font = 'bold 18px sans-serif';
    g.fillText('SERVICE DEPT', 0, 183);
  });
  private bracket;
  constructor(model: BusModel) {
    const h = this.head;
    h.name = 'Rim gauge';
    h.visible = false;
    h.position.set(-1.507, 0.619, -3.195);
    h.rotation.set(-0.02, -1.52, -0.012);
    const b = new Builder(),
      iron = '#17232c',
      brass = '#c28d49';
    const drum = (r: number, height: number, z: number, tone: string) =>
      b.cyl(r, r, height, tone, [0, 0, z], [Math.PI / 2, 0, 0], 44);
    drum(0.129, 0.061, -0.031, iron);
    drum(0.119, 0.013, 0.002, brass);
    drum(0.113, 0.006, 0.009, '#5d4836');
    for (let i = 0; i < 36; i++) {
      const a = (i * Math.PI) / 18;
      b.box(0.012, 0.01, 0.056, '#2c3036', [0.129 * Math.sin(a), 0.129 * Math.cos(a), -0.031], [0, 0, -a]);
    }
    b.cyl(0.013, 0.013, 0.175, iron, [0, -0.147, -0.025]);
    b.cyl(0.023, 0.023, 0.057, brass, [0, -0.153, -0.025]);
    const path = new T.CatmullRomCurve3(
      [
        [0, -0.212, -0.025],
        [0.119, -0.301, -0.011],
        [0.306, -0.222, -0.035],
        [0.308, -0.055, -0.162],
        [0.314, -0.014, -0.3],
      ].map((v) => new T.Vector3(...v)),
    );
    b.add(new T.TubeGeometry(path, 27, 0.012, 10, false), iron);
    b.cyl(0.022, 0.023, 0.074, brass, [0.314, -0.014, -0.29], [Math.PI * 0.5, 0, 0]);
    b.cyl(0.016, 0.016, 0.039, iron, [0, 0, 0.021], [Math.PI * 0.5, 0, 0], 28);
    this.bracket = new T.Mesh(pack(b.geometry()), enamel);
    this.face = new T.Mesh(
      new T.CircleGeometry(0.11, 64),
      new T.MeshBasicMaterial({ map: this.glass, color: '#efdbbf' }),
    );
    this.face.position.z = 0.013;
    const n = new Builder();
    n.box(0.009, 0.127, 0.005, '#b02719', [0, 0.039, 0.022]);
    n.cyl(0.017, 0.018, 0.012, '#742618', [0, -0.021, 0.021], [Math.PI / 2, 0, 0], 18);
    this.needle = new T.Mesh(pack(n.geometry()), new T.MeshBasicMaterial({ vertexColors: true }));
    h.add(this.bracket, this.face, this.needle);
    this.needle.rotation.z = -dial(0);
    model.root.add(h);
  }
  read(t: number, pressure: number) {
    this.head.visible = true;
    const psi = pressure * smooth(0.16, 0.67, t);
    this.needle.rotation.z = -dial(psi);
    return Math.round(psi);
  }
  dispose() {
    this.head.removeFromParent();
    this.face.geometry.dispose();
    this.face.material.dispose();
    this.glass.dispose();
    this.needle.geometry.dispose();
    this.needle.material.dispose();
    this.bracket.geometry.dispose();
  }
}
