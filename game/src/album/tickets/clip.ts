import * as T from 'three';
import { CABIN_LAYER, type BusModel } from '../../bus/model';
import { board } from '../../bus/stock';
import { softenHeadlights } from '../../core/builder';
import { smooth } from '../../core/math';
import { imprint, pressTicket } from './paper';
import type { Library } from '../library';

const length = 0.164;
const width = (length * 548) / 1184;
export const relief = 0.0015;

/** The last ticket stays between the schedule clip and the real pencil.
 * A thin piece of card, curled a millimetre at the stub, with a second
 * crease near the line of perforations. A single piece per shift. */
function paper() {
  const g = new T.PlaneGeometry(length, width, 28, 6).rotateX(-Math.PI / 2);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / length + 0.5,
      z = pos.getZ(i) / width + 0.5;
    const wave = 0.00035 * Math.sin(x * 12) * smooth(0.12, 0.94, x);
    const lip = 0.0024 * smooth(0.794, 1, x) * (0.5 + 0.5 * z);
    const fold = 0.00026 * Math.exp(-(((x - 0.79) * 72) ** 2));
    pos.setY(i, lip + wave - fold);
  }
  g.computeVertexNormals();
  return g;
}

export class TicketClip {
  private readonly paper = document.createElement('canvas');
  private readonly surface = new T.CanvasTexture(this.paper);
  private readonly leaf = new T.Mesh(
    paper(),
    new T.MeshStandardMaterial({
      alphaTest: 0.5,
      map: this.surface,
      roughness: 0.83,
      emissive: '#95754d',
      emissiveMap: this.surface,
      emissiveIntensity: 0.42,
    }),
  );
  private readonly shade = new T.Mesh(
    new T.PlaneGeometry(length + 0.001, width + 0.001).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0x2f180d,
      opacity: 0.32,
      transparent: true,
      depthWrite: false,
    }),
  );
  private n = 0;
  private settle = 1;
  private angle = 0;
  private readonly library: Library;
  constructor(bus: BusModel, library: Library) {
    this.library = library;
    this.surface.colorSpace = T.SRGBColorSpace;
    this.surface.anisotropy = 4;
    this.leaf.name = 'Last ticket';
    this.leaf.receiveShadow = true;
    softenHeadlights(this.leaf.material);
    this.shade.name = 'Ticket edge shadow';
    for (const sheet of [this.shade, this.leaf]) {
      sheet.layers.enable(CABIN_LAYER);
      bus.station.add(sheet);
    }
  }
  update(n: number, dt: number, reduced: boolean, restore: boolean, laidOut: boolean) {
    this.leaf.visible = this.shade.visible = laidOut;
    if (n !== this.n) {
      this.n = n;
      this.angle = (((n * 13) % 11) - 5) * 0.011 + 0.042;
      this.settle = restore ? 1 : 0;
      pressTicket(this.paper, imprint(this.library, n), false, 0.75);
      this.surface.needsUpdate = true;
    } else if (this.settle >= 1) return;
    this.settle = reduced ? 1 : Math.min(1, this.settle + dt / 0.71);
    const t = 1 - smooth(0, 1, this.settle);
    const x = board.x + 0.003 + 0.004 * t;
    const z = board.z + 0.004 - 0.011 * t;
    const turn = this.angle - 0.02 * t;
    this.leaf.position.set(x, 0.8702 + relief + 0.00355 * t, z);
    this.leaf.rotation.set(0.027 * t, turn, 0.034 * t, 'YXZ');
    this.shade.rotation.y = turn;
    this.shade.position.set(x + 0.0007, 0.87053, z + 0.0012 + 0.0016 * t);
  }
  dispose() {
    for (const leaf of [this.leaf, this.shade]) {
      leaf.removeFromParent();
      leaf.geometry.dispose();
      leaf.material.dispose();
    }
    this.surface.dispose();
  }
}
