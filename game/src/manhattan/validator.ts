import * as T from 'three';
import { Builder, canvasTexture, enamel } from '../core/builder';
import { plate } from '../core/joinery';
import { pack } from '../bus/packing';
import type { Duty } from './duty';

// An add-on on the operator's side of the old register. The click plane
// travels with the sprung body, including a kneel at the curb.
export class Validator {
  private film = canvasTexture(448, 162, () => {});
  readonly display = new T.Mesh(new T.PlaneGeometry(0.169, 0.061), new T.MeshBasicMaterial({ map: this.film }));
  private caster = new T.Raycaster();
  private target = new T.Vector2();
  private card = -1;
  private transfer = -1;
  private line = '';
  constructor(body: T.Object3D) {
    const g = new T.Group();
    g.position.set(-0.213, 1.338, -4.65);
    g.rotation.set(-0.5, -1.29, 0, 'YXZ');
    const b = new Builder();
    plate(b, 0.213, 0.092, 0.036, 0.012, '#13282b', [0, 0, 0]);
    plate(b, 0.206, 0.087, 0.007, 0.008, '#ba9557', [0, 0, 0.018]);
    plate(b, 0.201, 0.082, 0.006, 0.008, '#213537', [0, 0, 0.022]);
    for (const d of [-1, 1]) {
      b.cyl(0.0043, 0.0043, 0.004, '#bea879', [d * 0.093, 0, 0.025], [Math.PI / 2, 0, 0], 10);
      b.box(0.006, 0.0009, 0.002, '#112627', [d * 0.093, 0, 0.027], [0, 0, d * 0.63]);
      b.box(0.026, 0.042, 0.055, '#203531', [d * 0.054, -0.014, -0.031]);
    }
    g.add(new T.Mesh(pack(b.geometry()), enamel));
    this.display.name = 'Fare window';
    this.display.position.z = 0.026;
    g.add(this.display);
    body.add(g);
    this.film.anisotropy = 3;
  }
  hit(camera: T.PerspectiveCamera, x: number, y: number) {
    this.caster.setFromCamera(this.target.set(x, y), camera);
    return !!this.caster.intersectObject(this.display, false).length;
  }
  update(d: Duty) {
    const { reader, tap, paid } = d.coach;
    const text = !d.gear.engine
      ? ''
      : reader.active
        ? reader.prompt
          ? reader.active.paid
            ? 'ONE CARD'
            : 'CHECK DATE'
          : 'READING'
        : d.reportTime > 0
          ? 'VALID'
          : 'READY';
    if (this.line === text && this.card === tap && this.transfer === paid) return;
    this.line = text;
    this.card = tap;
    this.transfer = paid;
    const g = (this.film.image as HTMLCanvasElement).getContext('2d')!;
    g.fillStyle = '#102322';
    g.fillRect(0, 0, 448, 162);
    const n = tap.toString().padStart(2, '0'),
      m = paid.toString().padStart(2, '0');
    this.display.userData.legend = text + ' ' + n + ' / ' + m;
    if (text) {
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = 'bold 44px monospace';
      g.fillStyle = reader.active ? '#ffdb8e' : text === 'VALID' ? '#99faf1' : '#b3d9d2';
      g.fillText(text === 'READY' ? 'CARD    PAPER' : text, 224, 34);
      g.font = 'bold 87px monospace';
      g.fillStyle = '#bdf9db';
      g.fillText(n, 99, 111);
      g.fillText(m, 348, 111);
      g.fillStyle = '#447b75';
      g.fillRect(221, 69, 5, 75);
      for (let i = 3; i < 162; i += 4) {
        g.fillStyle = 'rgba(0,0,0,.14)';
        g.fillRect(0, i, 448, 1);
      }
    }
    this.film.needsUpdate = true;
  }
}
