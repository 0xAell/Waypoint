import * as T from 'three';
import type { Flight } from './courier';
import type { geography } from './islets';
import { schoolKite } from './kites';
import { appleExpress } from './express';
import { sailPast } from './regatta';
import { seaPost } from './packet';
import { nightFlight } from './dirigible';
import { nightCable } from './cable';

type Encounter = {
  root: T.Group;
  choose?: (visit: number) => void;
  update(t: number, f: Flight, reduced: boolean): void;
};

// Build the scenery for each flight on its first departure, then reuse
// the geometry and its animations when the player returns to that errand.
export class Encounters {
  readonly root = new T.Group();
  private routes: Encounter[][] = [];
  private landscape: ReturnType<typeof geography>;
  constructor(landscape: ReturnType<typeof geography>) {
    this.landscape = landscape;
  }
  prepare(zone: number) {
    if (!this.routes[zone]) {
      const stops: Encounter[] = [];
      const { traffic } = this.landscape;
      if (zone === 0) stops.push(schoolKite(traffic[1].m, 0), schoolKite(traffic[12].m, 1), appleExpress());
      if (zone === 1) stops.push(sailPast(), seaPost());
      if (zone === 2) stops.push(nightFlight(), nightCable());
      for (const stop of stops) this.root.add(stop.root);
      this.routes[zone] = stops;
    }
  }
  choose(zone: number, visit: number) {
    this.prepare(zone);
    this.routes.forEach((items, i) => {
      for (const m of items) {
        m.root.visible = i === zone;
        if (m.root.visible) m.choose?.(visit);
      }
    });
  }
  update(t: number, f: Flight, reduced: boolean) {
    for (const item of this.routes[f.course]) item.update(t, f, reduced);
  }
}
