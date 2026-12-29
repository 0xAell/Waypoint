import { Mesh, type Material } from 'three';
import { roofEye } from '../../bus/cockpit';
import { saloonLine } from '../../bus/runner';
import { approach, damp, smooth } from '../../core/math';
import type { Duty } from '../../manhattan/duty';
import type { Rider } from '../../passengers/rider';

/** Both Pilot rigs have the same articulated sleeve, cuff and glove.
 * Wash the real colours back over March's moving hands before his coat
 * clears the eye. His rig still supplies every finger and wheel turn. */
function takingHold({ model }: Duty) {
  const grip = model.prepareGrip();
  if (!grip) return;
  const layers: Mesh[] = [];
  const cloth = new Map<Material, Material>();
  for (const [arm, fabric] of grip.parts) {
    arm.children.forEach((part, j) => {
      const real = fabric.children[j];
      if (!(part instanceof Mesh && real instanceof Mesh) || part.name !== real.name || Array.isArray(real.material)) return;
      const original: Material = real.material;
      let paint = cloth.get(original);
      if (!paint) {
        paint = original.clone();
        paint.onBeforeCompile = original.onBeforeCompile;
        paint.customProgramCacheKey = original.customProgramCacheKey;
        paint.transparent = true;
        cloth.set(original, paint);
      }
      const layer = new Mesh(part.geometry, paint);
      layer.layers.mask = part.layers.mask;
      layer.renderOrder = part.renderOrder + 1;
      part.add(layer);
      layers.push(layer);
    });
  }
  return {
    take: grip.take,
    show(away: number, overlap: number) {
      for (const paint of cloth.values()) paint.opacity = overlap * smooth(.8, .35, away);
    },
    dispose() {
      for (const layer of layers) layer.removeFromParent();
      for (const paint of cloth.values()) paint.dispose();
    },
  };
}

/** Lean past a moving passenger, retaining the same shoulder throughout
 * the pass. At the rear axle the luggage rack forces everyone left of
 * the two brass uprights. Neither the rider nor their route is changed. */
export class Aisle {
  private lean = 0;
  private readonly uniform?: Material;
  private hands?: ReturnType<typeof takingHold>;
  private painted?: number;
  private opacity = 1;
  blocked = false;

  constructor(private readonly duty: Duty, readonly end: () => void) {
    const march = duty.model.body.getObjectByName('Silas March')?.getObjectByProperty('isMesh', true);
    if (march instanceof Mesh && march.material.transparent) this.uniform = march.material;
  }

  /** Keep the entire figure together until the eye clears his cap, even
   * if a key interrupts the guided walk halfway out of the driver's seat.
   * The existing Pilot supplies the unattenuated opacity on each tick. */
  handover() {
    const { uniform, duty } = this;
    if (!duty.relief.operating || duty.foot.walk.active) this.lean = 0;
    if (!uniform) return;
    const { x, y, z } = duty.foot;
    const away = Math.hypot(x - roofEye.x, y - roofEye.y, z - roofEye.z);
    if (!duty.relief.operating || away >= .93) {
      if (!duty.relief.operating) this.hands?.take();
      this.restore();
      return;
    }
    if (this.painted !== uniform.opacity) this.opacity = uniform.opacity;
    uniform.visible = away > .3;
    this.painted = uniform.opacity = this.opacity * smooth(.3, .93, away);
    // The same silhouette should remain on the wheel when the driver
    // stands up, including a change of mind before the first step.
    const overlap = duty.foot.cabOverlap;
    if (overlap && away < .8) (this.hands ??= takingHold(duty))?.show(away, overlap);
    else this.release();
  }

  private release() {
    this.hands?.dispose();
    this.hands = undefined;
  }

  restore() {
    this.release();
    if (!this.uniform || this.painted === undefined) return;
    this.uniform.visible = true;
    if (this.uniform.opacity === this.painted) this.uniform.opacity = this.opacity;
    this.painted = undefined;
  }

  shift(x: number, z: number, dt: number) {
    const aisle = saloonLine(z);
    const offset = x - aisle;
    const room = smooth(.71, .41, Math.abs(offset));
    this.blocked = false;
    if (!room) {
      this.lean = 0;
      return x;
    }
    const { coach, model } = this.duty;
    // An invited traveler can move with the queue before joining a row.
    const { extra } = coach as typeof coach & { extra?: { rider: Rider } };
    let amount = 0, side = 0;
    for (let i = extra ? -1 : 0; i < coach.people.length; i++) {
      const { rider } = i < 0 ? extra! : coach.people[i];
      if (rider.state !== 'boarding' && rider.state !== 'leaving') continue;
      const person = rider.fig.root;
      if (person.parent !== model.cabin) continue;
      const dx = person.position.x - Math.sin(person.rotation.y) * .12 - aisle;
      const dz = person.position.z - Math.cos(person.rotation.y) * .12 - z;
      // Allow half a stride to enter the row before a newcomer arrives.
      const approaching = dz * Math.cos(person.rotation.y) > 0;
      if (Math.abs(dx) < .61 && Math.abs(dz) < (approaching ? 1.31 : .66)) this.blocked = true;
      const close = smooth(1.17, .52, Math.hypot(dx, dz)) * smooth(.51, .24, Math.abs(dx));
      if (close <= amount) continue;
      amount = close;
      const route = rider.seat;
      if (Math.abs(this.lean) > .06 && Math.abs(dz) < .6) side = Math.sign(this.lean);
      else if (z > 2.12 && z < 4.2) side = -1;
      // Leave the rider's turn into their row clear as well as the aisle.
      else if (route?.x) side = -Math.sign(route.x);
      else side = Math.sign(Math.abs(offset) > .075 ? offset : -dx) || -1;
    }
    const aim = damp(this.lean, side * amount * .391, amount ? 10 : 6, dt);
    this.lean = approach(this.lean, aim, dt * 2);
    const limit = .391 - .32 * smooth(2.12, 2.61, z) * smooth(3.9, 3.38, z);
    const shift = Math.min(this.lean, limit);
    const toward = Math.max(0, Math.sign(shift) * offset);
    return x + room * Math.sign(shift) * Math.max(0, Math.abs(shift) - toward);
  }
}
