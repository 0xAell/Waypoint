import * as T from 'three';
import type { SideWatch } from './flank';
import { wing } from '../bus/mirror';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Each circuit drives a common set of front, waist and rear lamps. */
export class Flashers {
  private repeaters: T.Mesh<T.ShapeGeometry, T.MeshBasicMaterial>[] = [];
  private lenses: T.MeshBasicMaterial[] = [];
  lit = 0;
  openCircuit = 0;
  constructor(body: T.Group) {
    for (const side of [-1, 1]) {
      const mat = new T.MeshBasicMaterial({ color: '#995012' });
      const front = new T.CircleGeometry(0.065, 20).rotateY(Math.PI).translate(1.092 * side, 0.824, -5.623);
      const rear = new T.CircleGeometry(0.083, 20).translate(1.021 * side, 1.145, 5.628);
      const sideLights = [-3.01, 3.71].map((z) =>
        new T.PlaneGeometry(0.158, 0.071).rotateY((side * Math.PI) / 2).translate(1.279 * side, 1.147, z),
      );
      const mesh = new T.Mesh(mergeGeometries([front, rear, ...sideLights]), mat);
      mesh.name = side < 0 ? 'Port indicators' : 'Starboard indicators';
      this.lenses.push(mat);
      body.add(mesh);
      const { point, angle } = wing(side);
      const lamp = new T.Shape();
      lamp.moveTo(0.009, -0.025);
      for (const [x, y] of [
        [0.02, -0.025],
        [-0.008, 0],
        [0.02, 0.025],
        [0.009, 0.025],
        [-0.02, 0],
      ])
        lamp.lineTo(x, y);
      lamp.closePath();
      const pod = new T.Mesh(
        new T.ShapeGeometry(lamp),
        new T.MeshBasicMaterial({ color: '#221a15', side: T.DoubleSide }),
      );
      pod.name = (side < 0 ? 'Left' : 'Right') + ' traffic repeater';
      pod.position.set(...point(-side * 0.152, 1.952, 0.05));
      pod.rotation.set(...angle);
      if (side === 1) pod.rotateZ(Math.PI);
      pod.visible = false;
      this.repeaters.push(pod);
      body.add(pod);
    }
  }
  traffic(watch: SideWatch, turn: number) {
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      const pod = this.repeaters[i],
        state = watch.read(side);
      if (!(pod.visible = !!state)) continue;
      pod.material.color.set(turn === side ? '#ff4b10' : '#ffb824').multiplyScalar(state === 'closing' ? 3.45 : 4.5);
    }
  }
  update(turn: number, on: boolean) {
    const active = on && turn !== this.openCircuit ? turn : 0;
    if (this.lit === active) return;
    this.lit = active;
    this.lenses.forEach((m, i) => {
      const lit = active === 2 || active === (i ? 1 : -1);
      m.color.set(lit ? '#ffac24' : '#995012').multiplyScalar(lit ? 4.86 : 0.8);
    });
  }
}
