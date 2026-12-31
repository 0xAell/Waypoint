import * as T from 'three';
import { runningOrder } from '../album/sequence';
import { openingTrack } from '../waypoint/welcome';
import { ArcadeLine, span } from './itinerary';
import { entranceZ, cabinetX, cabinetYaw, cabinetZ } from './entrance';
import { landing } from './landing';
import { Heights } from './sky';
import { Bays } from './posters';

// The arcade starts four metres before its first print. Both the aisle
// camera and the walker use this coordinate system, including the lamps,
// turntable and the moving sky. There is no second set of exhibits.
export class Boardwalk {
  readonly scene = new T.Scene();
  readonly sky = new Heights(this.scene);
  readonly bays = new Bays(this.scene);
  private readonly coach=landing();
  constructor(){
    this.scene.add(this.coach);
  }
  private route?: ArcadeLine;
  private visited = false;
  private pin?: T.Group;
  private readonly ray = new T.Raycaster();
  private readonly point = new T.Vector2();
  private readonly origin = new T.Vector3();

  install(machine: T.Group) {
    this.pin?.removeFromParent();
    this.pin = machine;
    this.scene.add(machine);
    this.route = undefined;
    this.visited = false;
    this.locate(0);
  }
  remove(machine: T.Group) {
    if (this.pin !== machine) return;
    machine.removeFromParent();
    this.pin = undefined;
  }
  // The first print follows the jukebox until a player sets foot on
  // the walk. Thereafter every destination keeps its address on return.
  order(n?: number) {
    if (!this.route || (!this.visited && n && this.route.at(0) !== n)) {
      this.route = new ArcadeLine(runningOrder, n ?? openingTrack);
    }
    return this.route;
  }
  enter(n?: number) {
    const route = this.order(n);
    this.visited = true;
    return route;
  }
  locate(centre: number) {
    const unit = this.pin;
    if (!unit) return;
    // The walk recentres every twelve metres, but the jukebox has exactly
    // one address, at the bus. It never loops with the sets of prints.
    this.coach.visible = Math.abs(centre) <= 4;
    this.coach.position.z=entranceZ+centre*span;
    unit.visible = Math.abs(centre) <= 2;
    if (unit.visible) {
      this.origin.set(cabinetX, 0.012, cabinetZ + centre * span);
      unit.position.copy(this.origin);
      unit.rotation.y = cabinetYaw;
      unit.updateMatrixWorld(true);
    }
  }
  hit(cam: T.PerspectiveCamera, x: number, y: number) {
    const unit = this.pin;
    if (!unit?.visible) return false;
    this.point.set(x, y);
    this.ray.setFromCamera(this.point, cam);
    this.ray.far = 16;
    return this.ray.intersectObject(unit, true).some((h) => !h.object.userData.floor);
  }
}

// Like the street scenery, the nine recycled bays live for the life of
// the game. A new bus exchanges only its own jukebox and song sequence.
let shared: Boardwalk | undefined;
export function boardwalk() {
  return (shared ??= new Boardwalk());
}
