import * as THREE from 'three';
import { chippedLens, laminate } from './fracture';
import type { Impact } from '../world/impact';
import { frontGlass } from './windshield';
import { Crease, Pressing } from './dents';
import type { Scuffs } from './scuffs';

/** Cosmetic crumpling keeps the rigid chassis and wheelbase intact. The
 * scorer charges for damage once at impact, never once per animation frame. */
export class CoachDamage {
  private skin: THREE.BufferGeometry;
  readonly original: Float32Array;
  private panels: Pressing[];
  private glass: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private canvas = document.createElement('canvas');
  private cracks: THREE.CanvasTexture;
  private lamps: { mount: THREE.Mesh; chips?: THREE.Mesh }[] = [];
  private layers = 0;
  broken = [false, false];
  wear = 0;

  constructor(body: THREE.Group, skin: THREE.BufferGeometry, private scuffs: Scuffs) {
    this.skin = skin;
    this.panels = [new Pressing(this.skin)];
    this.original = this.panels[0].original;
    this.canvas.width = 1024;
    this.canvas.height = 512;
    this.cracks = new THREE.CanvasTexture(this.canvas);
    this.cracks.colorSpace = THREE.SRGBColorSpace;
    this.glass = new THREE.Mesh(new THREE.PlaneGeometry(2.27, 1.1), new THREE.MeshBasicMaterial({
      map: this.cracks, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    }));
    this.glass.position.set(0, 1.81, frontGlass + .0014);
    this.glass.material.forceSinglePass = true;
    this.glass.name = 'Laminated glass';
    this.glass.userData.glass = true;
    this.glass.renderOrder = 7;
    this.glass.visible = false;
    body.add(this.glass);
  }

  fasten(mesh: THREE.Mesh) {
    this.panels.push(new Pressing(mesh.geometry, mesh));
  }

  lamp(mount: THREE.Mesh) {
    this.fasten(mount);
    this.lamps.push({ mount });
  }

  reset() {
    for (const p of this.panels) p.repair();
    this.scuffs.reset();
    this.wear = 0;
    this.broken.fill(false);
    for (const lamp of this.lamps) if (lamp.chips) lamp.chips.visible = false;
    if (this.layers) {
      this.glass.visible = false;
      this.canvas.getContext('2d')!.clearRect(0, 0, 1024, 512);
      this.layers = 0;
    }
  }

  private star(x: number, size: number) {
    if (this.layers >= 4) return;
    laminate(this.canvas.getContext('2d')!, x, size, 13 + this.layers++);
    this.glass.visible = true;
    this.cracks.needsUpdate = true;
  }

  private breakLamp(side: number) {
    this.broken[side] = true;
    const lamp = this.lamps[side];
    if (!lamp.chips) {
      const chips = lamp.mount.clone();
      chips.material = chippedLens(side);
      chips.name = 'Broken lamp glass';
      lamp.mount.parent!.add(chips);
      lamp.chips = chips;
    }
    lamp.chips.visible = true;
  }

  hit(event: Impact, yaw: number) {
    const { closing, lx, lz, impulse, surface } = event;
    const work = .5 * impulse * Math.max(0, closing - 1.25) / 1000;
    if (work < 2 || surface === 'rubber') return 0;
    const damage = Math.min(49, Math.sqrt(work) * (event.broken ? .64 : 1.84));
    this.wear = Math.min(100, this.wear + damage);
    const load = new Crease(event, yaw, damage);
    for (const p of this.panels) p.dent(load);
    this.scuffs.mark(load, surface);
    if (lz < -4.98 && damage > 10) {
      this.star(lx, Math.min(1.9, .56 + damage * .04));
      if (damage > 14) this.breakLamp(lx < 0 ? 0 : 1);
    }
    return damage;
  }
}
