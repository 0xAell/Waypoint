import * as T from 'three';
import type { Figure } from '../passengers/figure';
import { keepsake } from './case';
import { incline } from '../passengers/direction';
const { PI } = Math;

// The middle crease and the pad of the thumb are different for a big
// mitten, the harbour passenger's fingers and the watchmaker's bare hand.
const hands = [
  [1, 0.539],
  [1.142, 0.087],
  [0.923, -0.174],
  [1, 0.078],
  [0.768, -0.213],
  [1.38, -0.31],
  [1, -1.084],
  [0.906, -0.141],
  [1, 0.103],
  [1, -0.082],
];

// Millimetres measured where the gift actually rests on the heel of
// the hand. The spoon bowl, lid, long brooch pin and hollow crown all
// project beyond that contact patch.
const rest = [-1.3, 2.569, -6.6, -4.494, 1.02, 5.067, -10.03, 0.249, -0.829, -34.246];
const splay = [0.012, 0.012, 0.026, 0.014, 0.016, 0.013, 0.032, 0.019, 0.021, 0.014];
export class Offering {
  private parcel?: T.Group;
  constructor(
    private index: number,
    private actor: Figure,
  ) {}
  private build() {
    const i = this.index,
      body = this.actor;
    const [width, spin] = hands[i];
    const { wrist, side } = body.sleeves[i === 3 ? 1 : 0];
    const parcel = keepsake(i).centre.clone();
    parcel.name = 'keepsake';
    parcel.scale.setScalar(0.01 / body.scale);
    // Transform the face from the bench into a hand which is extended
    // palm up. In the coat's local space the camera is on negative Z.
    const angle = incline(i);
    const home = new T.Quaternion().setFromEuler(new T.Euler(PI / 2, -side * angle, (-side * PI) / 2, 'ZYX'));
    const face = new T.Quaternion().setFromEuler(new T.Euler(angle - (i === 9 ? 0.042 : PI / 2), PI, spin, 'YXZ'));
    parcel.quaternion.copy(home.invert()).multiply(face);
    parcel.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(parcel, true);
    const depth = side < 0 ? -box.min.x : box.max.x;
    parcel.position.set(
      -side * (depth + (i === 9 ? 0.045 : 0.033) * width + 0.001 * rest[i]),
      i === 9 ? -0.183 : i === 6 ? -0.079 : i === 4 ? -0.021 : -0.068 * width,
      i === 9 ? -0.042 : i === 6 ? 0.009 : 0.011,
    );
    wrist.add(parcel);
    return parcel;
  }
  present(open: boolean) {
    if (!open && !this.parcel) return;
    const parcel = (this.parcel ??= this.build());
    parcel.visible = open;
    const i = this.index,
      arm = this.actor.sleeves[i === 3 ? 1 : 0],
      d = arm.side;
    const curl = open ? hands[i][0] : 0;
    arm.thumb.position.set(d * splay[i] * curl, 0, -0.008 * curl);
    arm.fingers.position.x = -d * (i === 5 ? 0.019 : 0.015) * curl;
  }
}
