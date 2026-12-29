import * as THREE from 'three';
import { Builder, enamel, glow } from '../core/builder';
import { CarriageWheels } from './carriage';
import { carPaint, FleetPanels, tyreContact } from './fleetFinish';
import { nearby } from './craft';
import type { Bumper } from './coachwork';
import { clamp } from '../core/math';
import type { Body, Impact } from './impact';

interface Shell {
  geometry: THREE.BufferGeometry;
  positions: Float32Array;
  colors: Float32Array;
}

/** Traffic keeps the same collision box after a dent. Only cars which
 * have actually been hit need to remember original panel positions. */
export class TrafficModel extends THREE.Group {
  private shells?: Shell[];
  private wheels?: CarriageWheels;
  private coachwork: THREE.Mesh;
  private lamps: THREE.Mesh;
  private pool: THREE.Mesh;
  private lightLevel = 1;
  private lightsOut = 0;
  private brokenRear = 0;
  damage = 0;

  constructor(kind: string, body: Builder, lights: Builder, roadLight: THREE.Mesh, shade: THREE.Mesh, private bumpers: Bumper[]) {
    super();
    this.userData.kind = kind;
    this.coachwork = body.mesh(body instanceof FleetPanels ? carPaint() : enamel);
    this.lamps = lights.mesh(glow, false);
    this.pool = roadLight;
    tyreContact(shade);
    this.add(this.coachwork, this.lamps, nearby(119, roadLight, shade));
    if (kind === 'coach') this.add(this.wheels = new CarriageWheels());
  }

  reset() {
    this.wheels?.reset();
    this.brakes(false);
    for (const part of this.shells ?? []) {
      const { geometry, positions, colors } = part;
      const { position, color } = geometry.attributes;
      position.array.set(positions);
      color.array.set(colors);
      position.needsUpdate = color.needsUpdate = true;
      if (geometry === this.coachwork.geometry) geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
    }
    for (const panel of this.bumpers) panel.loose = false;
    this.damage = this.lightsOut = this.brokenRear = 0;
    this.pool.visible = true;
    this.shells = undefined;
  }

  brakes(on: boolean) {
    const level = on ? 1.82 : 1;
    if (level === this.lightLevel) return;
    const { position, color } = this.lamps.geometry.attributes;
    for (let i = 0; i < color.count; i++) {
      if (position.getZ(i) < 1.45) continue;
      const side = position.getX(i) < 0 ? 1 : 2;
      if (!(side & this.brokenRear)) color.setX(i, color.getX(i) * level / this.lightLevel);
    }
    color.needsUpdate = true;
    this.lightLevel = level;
  }

  hit(event: Impact, body: Body, struck: boolean) {
    if (event.surface === 'rubber') return;
    const work = .5 * event.impulse * Math.max(0, event.closing - 1.1);
    if (work < 1000) return;
    if (!this.shells) {
      this.brakes(false);
      this.shells = [this.coachwork, this.lamps].map(({ geometry }) => ({
        geometry,
        positions: new Float32Array(geometry.attributes.position.array),
        colors: new Float32Array(geometry.attributes.color.array),
      }));
    }
    const c = Math.cos(body.yaw), s = Math.sin(body.yaw);
    const dx = event.x - body.x, dz = event.z - body.z;
    const x = dx * c - dz * s, z = dx * s + dz * c;
    const direction = struck ? -1 : 1;
    const nx = direction * (event.nx * c - event.nz * s), nz = direction * (event.nx * s + event.nz * c);
    for (const panel of this.bumpers) {
      if (panel.loose || work < 41000 || Math.abs(nz) < .53 || Math.abs(z - panel.z) > .6) continue;
      panel.loose = true;
      // Carry the panel's linear and angular velocity into the loose trim.
      (event.trim ??= []).push({
        x: body.x + s * panel.z, z: body.z + c * panel.z, yaw: body.yaw,
        vx: body.vx + body.spin * c * panel.z, vz: body.vz - body.spin * s * panel.z, rear: panel.z > 0,
      });
    }
    const extent = Math.min(1, Math.sqrt(work / 185000));
    const radius = .68 + 1.13 * extent;
    this.damage = Math.min(1, this.damage + extent);
    for (const { geometry, positions } of this.shells) {
      const { position, color } = geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const u = positions[i * 3], y = positions[i * 3 + 1], v = positions[i * 3 + 2];
        if (y < .23) continue;
        const d = Math.hypot(u - x, (y - .73) * 1.06, v - z);
        if (d > radius) continue;
        const k = (1 + Math.cos(Math.PI * d / radius)) * .5;
        const buckle = Math.sin(27 * v + 19 * u + y * 6.7);
        const crush = (.86 + .18 * buckle) * extent * k * .61;
        position.setXYZ(i,
          clamp(position.getX(i) + crush * nx, u - .49, u + .49),
          clamp(position.getY(i) + crush * (.34 * buckle + .21), y - .18, y + .23),
          clamp(position.getZ(i) + crush * nz, v - .49, v + .49));
        const dim = 1 - extent * k * .81;
        color.setXYZ(i, color.getX(i) * dim, color.getY(i) * dim, color.getZ(i) * dim);
        if (geometry === this.lamps.geometry && k * extent > .24) {
          const side = u < 0 ? 1 : 2;
          if (v < -1.5) this.lightsOut |= side;
          if (v > 1.5) this.brokenRear |= side;
        }
      }
      if (geometry === this.coachwork.geometry) {
        // Collapse detached triangles inside the chassis. Reset restores
        // these same vertices, retaining a single draw for each car body.
        for (const panel of this.bumpers) if (panel.loose) {
          for (let i = panel.start; i < panel.end; i++) position.setXYZ(i, 0, .6, 0);
        }
      }
      position.needsUpdate = color.needsUpdate = true;
      geometry.computeBoundingSphere();
    }
    const { position, color } = this.lamps.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const side = position.getX(i) < 0 ? 1 : 2;
      const z = position.getZ(i);
      if ((z < -1.2 && (this.lightsOut & side)) || (z > 1.2 && (this.brokenRear & side))) color.setXYZ(i, .025, .021, .016);
    }
    this.pool.visible = this.lightsOut !== 3;
    this.coachwork.geometry.computeVertexNormals();
  }
}
