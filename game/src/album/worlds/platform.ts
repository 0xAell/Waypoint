import type { Ray } from 'three';
import type { Box } from '../../world/colliders';
import type { AlbumFrame } from '../types';
import { approach, clamp, smooth } from '../../core/math';
import { FIFTH, MADISON, elevation, half, latitude, width } from '../../manhattan/line';
import { crossStreet, type Point } from '../../borough/addresses';

// A visitable location belongs to the record. Keep the same colliders,
// footfall plane and clock alive from the step out to the step back on.
export interface Footpath {
  via: Point[];
  end: Point;
  look?: number;
  settle?: Keepsake;
}
export interface Keepsake {
  readonly visit:string;
  readonly seat?:Box;
  walk?(from: Point): Footpath;
  use?(): 'use'|'relay'|undefined;
}
export interface DisplayLight extends Point {
  at:number;
  y:number;
}

export interface Outing {
  souvenir?(): import('three').CanvasTexture | undefined;
  display?:readonly DisplayLight[];
  celebration?(x:number,z:number,yaw:number):import('../../voyage/skyRoll').DistantRoll | undefined;
  skates?(listener: Point & { yaw: number }): import('../../voyage/blades').SkatePass | undefined;
  pick?(ray:Ray):Keepsake|undefined;
  obscures?(ray:Ray,reach:number):boolean;
  readonly stop?: Point;
  contains(point:Point): boolean;
  near(x:number,z:number,range:number): Box[];
  level(x:number,z:number):number;
  place(point:Point):string|undefined;
  floor(point:Point):'wood'|'cloth'|undefined;
  step(point:Point,dt:number):'door'|'use'|undefined;
}

export const pavedReach=3.19;

// All record landscapes share two avenues, their pavements and the
// connecting carriageways. Stay on built surfaces. Past the flagstones
// a record can have open sea, a timber shopfront, or a sheer cliff.
export function platformBounds(p: Point) {
  const aisle = p.x < (FIFTH + MADISON) / 2 ? FIFTH : MADISON;
  const kerb = half(aisle);
  p.z = clamp(p.z, latitude(97) + .55, latitude(57) - .55);
  const block = crossStreet(p.z);
  const crossing = latitude(block), side = width(block) - .42;
  const dx = Math.abs(p.x - aisle) - kerb - pavedReach;
  const dz = Math.abs(p.z - crossing) - side;
  if (dx <= 0) return;
  if (p.x < FIFTH || p.x > MADISON || dx <= dz) {
    p.x = aisle + Math.sign(p.x - aisle) * (kerb + pavedReach);
  } else if (dz > 0) {
    p.z = crossing + Math.sign(p.z - crossing) * side;
  }
}

export function platformLevel(x: number, z: number) {
  const n = crossStreet(z);
  const road = Math.min(Math.abs(x - FIFTH) - half(FIFTH), Math.abs(x - MADISON) - half(MADISON),
    x < FIFTH - half(FIFTH) ? Infinity : Math.abs(z - latitude(n)) - width(n));
  return elevation(z) + .02 + .15 * smooth(-.15, .16, road);
}

// Only ambient motion has a life beyond the track. Do not forge a new
// playhead for caption cues, changing dates or a choreographed departure.
export type SceneryFrame = AlbumFrame & { airTime?: number };
function retain(old: SceneryFrame, frame: AlbumFrame | null, dt: number, blend: number): SceneryFrame {
  if (frame?.id === old.id) return { ...frame, blend };
  return { ...old, blend, airTime: (old.airTime ?? old.time) + dt };
}

/** A city stop and a stop in a song have the same door. While on foot,
 * hold the street under that door, even through a side break or a seek.
 * The actual record, passenger screens and timetable have their own clocks. */
export class StopView {
  cityOnly = false;
  private bank?: { frame: SceneryFrame | null };
  private gain = 1;
  private last: SceneryFrame | null = null;
  private tail?: SceneryFrame;

  update(frame: AlbumFrame | null, walking: boolean, scenic: boolean, dt: number) {
    if (walking) {
      this.bank ??= { frame: scenic ? this.last : null };
      const held = this.bank.frame;
      if (!held) return this.last = null;
      this.bank.frame = this.last = retain(held, frame, dt, approach(held.blend, 1, dt / 2));
      return this.last;
    }
    if (this.bank) {
      this.tail = this.bank.frame ?? undefined;
      this.gain = this.tail ? 1 : 0;
      this.bank = undefined;
    }
    const target = this.cityOnly ? 0 : 1;
    if (this.tail) {
      const blend = approach(this.tail.blend, frame?.id === this.tail.id ? frame.blend * target : 0, dt / 2.5);
      if (blend > .001 && (this.tail.id !== frame?.id || Math.abs(blend - frame.blend * target) > .001)) {
        this.tail = retain(this.tail, frame, dt, blend);
        return this.last = this.tail;
      }
      this.gain = blend > .001 ? target : 0;
      this.tail = undefined;
    }
    this.gain = approach(this.gain, target, dt / 3);
    return this.last = !frame || this.gain <= 0 ? null
      : this.gain === 1 ? frame : { ...frame, blend: frame.blend * this.gain };
  }
}
