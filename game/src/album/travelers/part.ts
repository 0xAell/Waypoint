import type { Bone, SkinnedMesh } from 'three';
import type { Style } from '../../company/styles';
import type { Arm, Figure } from '../../passengers/figure';
import type { Sculpt } from '../../passengers/sculpt';
import type { Coat } from '../../passengers/tailor';

export type Look = 'screen' | 'window' | 'hands' | 'neighbor' | 'road' | 'rest';
export type Cue = readonly [second: number, look: Look, lift?: number, touch?: number];
export interface Moment {
  time: number;
  strength: number;
  lift: number;
  touch: number;
  turn: number;
  motion: number;
  ride: number;
  tuck: number;
  energy: number;
  emission: number;
  secondEmission?: number;
}

// Small offsets from the shared look directions, before the body follows.
export interface Expression {
  throughLens?: number;
  smile?: number;
  lids?: number;
  pitch?: number;
  yaw?: number;
  twist?: number;
  tilt?: number;
  brow?: number;
  lean?: number;
}

/** A few keepsakes leave the passenger's lap during a gesture. These offsets
 * are relative to the moving item and share its authored gesture clock. */
export interface Closeup {
  /** Metres of extra headroom for the tallest hats and hair. */
  crown?: number;
  lift: number | ((time: number, side: number) => number);
  lean?: (time: number, side: number) => number;
}

export interface Part {
  name: string;
  closeup?: Closeup;
  style: Style;
  seed: number;
  /** Damping rate for a long reach with a gradual start and finish. */
  reachRate?: number;
  lamp?: string;
  secondLamp?: readonly [joint: string, dye: string];
  glass?: true | {
    readonly name: string;
    readonly profile: ReadonlyArray<readonly [radius: number, height: number]>;
    readonly joints?: readonly [string, ...string[]];
  };
  expression?(m: Moment, at: Look): Expression;
  score: readonly Cue[];
  garment(b: Sculpt, coat: Coat, style: Style): void;
  glove?(b: Sculpt, f: Figure, arm: Arm, style: Style): void;
  cuff?(b: Sculpt, arm: Arm, style: Style): void;
  crown?(b: Sculpt, f: Figure, style: Style): void;
  drape?(b: Sculpt, f: Figure, style: Style): void;
  build(b: Sculpt, f: Figure, item: Bone): void;
  paint?(f: Figure, skin: SkinnedMesh): (moment: Moment) => void;
  animate(f: Figure, moment: Moment): void;
  hold?(f: Figure, moment: Moment): void;
  hand(arm: Arm, item: Bone, moment: Moment, props: Figure['extras']): void;
}
