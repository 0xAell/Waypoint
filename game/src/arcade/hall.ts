import * as T from 'three';
import type { Panel } from '../album/stereo/panel';
import { runningOrder } from '../album/sequence';
import { openingTrack } from '../waypoint/welcome';
import { ArcadeLine } from './itinerary';
import { origin } from './course';
import { cabinetX, cabinetYaw, cabinetZ } from './entrance';
import { buildBend } from './bend';
import { terminus } from './station';
import { CounterService } from './service';
import { Drawers } from './drawers';
import { Heights } from './sky';
import { ReadingRoom } from './reader';
import { Bays } from './posters';

// The original coach bend leads to the first print. Both the aisle
// camera and the walker use this coordinate system, including the lamps,
// turntable and the moving sky. There is no second set of exhibits.
export class Boardwalk {
  readonly scene = new T.Scene();
  readonly reading=new ReadingRoom(this.scene);
  readonly sky = new Heights(this.scene);
  readonly bays = new Bays(this.scene);
  private readonly coach=buildBend();
  readonly clock=terminus();
  readonly service=new CounterService();
  readonly drawers=new Drawers();
  constructor(){
    this.coach.add(this.clock.root,this.drawers.root,this.service.root);
    this.scene.add(this.coach);
  }
  setTime(time:number){
    this.clock.set(time);
    this.sky.dials.time=time;
  }
  private route?: ArcadeLine;
  private visited = false;
  private pin?: T.Group;
  private readonly ray = new T.Raycaster();
  private readonly point = new T.Vector2();
  private readonly origin = new T.Vector3();

  panel?:Panel;
  install(machine: T.Group,panel?:Panel) {
    this.panel=panel;
    this.pin?.removeFromParent();
    this.pin = machine;
    this.service.clear();
    this.scene.add(machine);
    this.route = undefined;
    this.visited = false;
    this.locate(0);
  }
  remove(machine: T.Group) {
    if (this.pin !== machine) return;
    machine.removeFromParent();
    this.pin = undefined;
    this.panel=undefined;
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
    const shift = origin(centre);
    this.coach.position.z=shift;
    unit.visible = Math.abs(centre) <= 2;
    if (unit.visible) {
      this.origin.set(cabinetX, 0.012, cabinetZ + shift);
      unit.position.copy(this.origin);
      unit.rotation.y = cabinetYaw;
      unit.updateMatrixWorld(true);
    }
  }
  private readonly reader=new T.Vector3();
  faceVisible(cam:T.PerspectiveCamera) {
    const machine=this.pin;
    return !!machine?.visible&&machine.worldToLocal(this.reader.copy(cam.position)).z>.04;
  }
  hit(cam: T.PerspectiveCamera, x: number, y: number) {
    const unit = this.pin;
    if (!unit || !this.faceVisible(cam)) return false;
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
