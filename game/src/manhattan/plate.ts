import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FRONT_DOOR, type BusModel } from '../bus/model';
import type { BusPhysics } from '../bus/physics';
import { shelter } from '../borough/shelter';
import type { Route } from '../world/route';
import { Landing, lip, reach } from '../bus/stepwell';
import { deck } from '../bus/saloon';
import { smooth } from '../core/math';

/** An otherwise legal stop may put the 88 cm bridge under the stop
 * information box. Test in coach coordinates at the actual heading,
 * allowing for the rail, upright, a cane beyond the toe and suspension sway.
 * Check this before opening so a cane user never gets stranded halfway. */
export function obstructed(route: Route, s: number, bus: BusPhysics, plate = true) {
  const stop = route.at(s);
  const post = route.offset(s + shelter.mast, stop.hw + shelter.offset);
  const dx = post.x - bus.x,
    dz = post.z - bus.z;
  const c = Math.cos(bus.yaw),
    r = Math.sin(bus.yaw);
  const side = dx * c - dz * r;
  const fore = dx * r + dz * c;
  // A pedestrian needs a clear path around the notice case and the nearest
  // folded door leaf (1.46 m to the leaf plus 18 cm to the edge of the case).
  if (!plate) return side > 1.03 && Math.hypot(Math.max(0, side - 1.645), 0.36 + Math.abs(fore - FRONT_DOOR.z)) < 0.608;
  return side > lip - 0.18 && side < reach + 0.57 && Math.abs(fore - FRONT_DOOR.z) < 0.44 + 0.24;
}

/** Telescopic, ribbed aluminium bridge. The inboard rail stays on the
 * threshold. The toe comes to rest on the actual paving, even on grades. */
export class BridgePlate {
  private surface = new Landing();
  private root = new T.Group();
  private readonly plate;
  private readonly sample = new T.Vector3(lip, deck, FRONT_DOOR.z);
  constructor(private model: BusModel) {
    const parts: T.BufferGeometry[] = [];
    const piece = (x: number, y: number, z: number, width: number, h: number, d: number, paint: string) => {
      const g = new T.BoxGeometry(width, h, d).translate(x, y, z);
      const color = new T.Color(paint),
        array = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < array.length; i += 3) color.toArray(array, i);
      g.setAttribute('color', new T.BufferAttribute(array, 3));
      parts.push(g);
    };
    piece(0.5, -0.018, 0, 1, 0.032, 0.88, '#596970');
    for (const s of [-1, 1]) {
      piece(0.49, 0.006, s * 0.414, 0.965, 0.018, 0.051, '#ffca40');
      piece(0.48, 0.013, s * 0.439, 0.962, 0.05, 0.012, '#37434a');
      for (let k = 0; k < 8; k++) piece(0.055 + 0.127 * k, 0.018, s * 0.416, 0.043, 0.005, 0.026, '#282923');
    }
    for (let i = 1; i <= 35; i++) piece(i / 36, 0.001, 0, 0.008, 0.004, 0.763, i % 9 === 0 ? '#2c3640' : '#a1aaad');
    piece(0.982, 0.001, 0, 0.031, 0.009, 0.83, '#ffce47');
    const face = mergeGeometries(parts);
    for (const part of parts) part.dispose();
    this.plate = new T.Mesh(face, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.32 }));
    this.plate.castShadow = this.plate.receiveShadow = true;
    this.root.name = 'Front bridge plate';
    this.root.visible = false;
    this.root.add(this.plate);
    model.body.add(this.root);
  }
  update(extension: number, route: Route) {
    this.model.cabin.userData.ramp = extension;
    this.root.visible = extension > 0.001;
    if (!this.root.visible) return;
    const hit = this.surface;
    hit.route = route;
    hit.sample(this.sample, this.model.cabin);
    const run = (reach - lip) * extension;
    const height = deck + 0.027;
    const drop = (hit.street(reach, FRONT_DOOR.z, true) - height) * smooth(0.4, 1, extension);
    this.root.position.set(lip, height, FRONT_DOOR.z);
    this.root.rotation.z = Math.atan2(drop, run);
    this.plate.scale.x = Math.hypot(run, drop);
  }
  dispose() {
    delete this.model.cabin.userData.ramp;
    this.root.removeFromParent();
    this.plate.geometry.dispose();
    this.plate.material.dispose();
  }
}
