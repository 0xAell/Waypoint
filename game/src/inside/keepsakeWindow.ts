import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { exposures, firstLoose, type Roll } from '../story/film';
import { Paint, brass, jade, milk, wood } from './art';
import { Panels, region, unlit } from './panels';
import { shopSheets } from './shops';
import { shopFloor } from './frontage';

const W = 392,
  H = 248,
  count = exposures - firstLoose;

/** The six loose prints on the driver's roll replace the shop's stock
 * postcards, one for one. No copy in a second save or network request. */
export class KeepsakeWindow {
  readonly root: T.Group;
  private readonly src = Array<string>(count).fill('');
  private readonly sheet = canvasTexture(W * 2, H * 3, () => {});
  private readonly ctx: CanvasRenderingContext2D = this.sheet.image.getContext('2d')!;
  private readonly pending = new Set<number>();
  constructor(scene: T.Scene) {
    const { bay, plot } = shopFloor(12);
    const p = new Paint();
    const art = new Panels();
    const b = p.b;
    const y = 1.482;
    for (let k = 0; k < 2; k++) {
      const x = k ? 0.882 : -0.882;
      b.box(0.692, 1.102, 0.109, wood, [x, y, 0.119]);
      b.box(0.676, 1.08, 0.048, brass, [x, y, 0.174]);
      b.box(0.653, 1.055, 0.036, jade, [x, y, 0.193]);
      b.box(0.736, 0.048, 0.333, wood, [x, y - 0.522, 0.175]);
      b.box(0.737, 0.016, 0.334, brass, [x, y - 0.531, 0.175]);
      for (let i = 0; i < 3; i++) {
        const n = 3 * k + i;
        const v = y + 0.344 * (1 - i) + 0.01;
        this.draw(n);
        b.box(0.538, 0.334, 0.033, '#193e40', [x, v - 0.007, 0.213]);
        b.box(0.525, 0.324, 0.034, milk, [x, v, 0.222]);
        art.front(
          x,
          v + 0.005,
          0.24,
          0.473,
          0.296,
          0xfff5e8,
          region(k * W + 4, H * i + 4, W - 8, H - 8, W * 2, H * 3),
          1.08,
        );
        for (const d of [-1, 1]) {
          b.box(0.039, 0.043, 0.026, brass, [x + 0.23 * d, v - 0.141, 0.249], [0, 0, d * 0.79]);
          b.box(0.014, 0.032, 0.024, brass, [x + 0.28 * d, v, 0.223]);
        }
      }
    }
    art.hang(p.group, unlit(this.sheet));
    const m = (this.root = p.finish());
    m.name = 'The driver’s prints';
    m.position.set(plot.x, 0, plot.z - bay);
    m.rotation.y = plot.yaw;
    m.visible = false;
    scene.add(m);
  }

  private draw(i: number, photo?: HTMLImageElement) {
    const x = i < 3 ? 0 : W,
      y = (i % 3) * H;
    const ctx = this.ctx;
    if (photo) {
      ctx.drawImage(photo, x, y, W, H);
    } else {
      const plate = shopSheets().enamel.map!.image as HTMLCanvasElement;
      const stock = [2, 4, 6, 5, 7, 0][i];
      // Trim the margins of the panoramas, retaining the lighthouse,
      // clock or whale at the left third of the print.
      ctx.drawImage(plate, stock * 224 + 10, 583, 151, 90, x, y, W, H);
    }
    this.sheet.needsUpdate = true;
  }

  update(roll: Roll, camera: T.Vector3) {
    this.root.visible = camera.distanceToSquared(this.root.position) < 26 ** 2;
    if (!this.root.visible) return;
    for (let i = 0; i < count; i++) {
      const next = roll.at(firstLoose + i)?.data ?? '';
      if (this.src[i] === next) continue;
      this.src[i] = next;
      this.draw(i);
      if (!next) continue;
      const photo = new Image();
      photo.src = next;
      this.pending.add(i);
      photo
        .decode()
        .then(() => {
          if (this.src[i] === next) this.draw(i, photo);
        })
        .catch(() => {})
        .finally(() => {
          if (this.src[i] === next || !this.src[i]) this.pending.delete(i);
        });
    }
  }
}
