import * as THREE from 'three';
import { Builder, glow, matte } from '../core/builder';
import { Stepwells } from './stepwells';
import { damp, lerp, smooth } from '../core/math';
import { cabTrim, driverPartition } from './trim';
import type { MotorReadings } from './dials';
import { cockpit, pilot } from './cockpit';
import { Pilot } from './driver';
import { Windshield, frontGlass } from './windshield';
import { CoachFinish } from './finish';
import { passengerWindows } from './mirror';
import { CoachDamage } from './damage';
import type { Placement } from './cloth';
import { pack } from './packing';
import { Geranium } from '../tin/cutting';
import { VisorCard, visorClip } from './postcard';
import { bench, burnishRails, carriage, deck, innerSkin } from './saloon';
import { routeCards } from './waypointCard';
import { MetalPress } from './panels';
import { coachwork, quarterLight } from './coachwork';
import { fitDoors, type DoorLeaf } from './entrance';
import { hardware } from './hardware';
import { dressCoach, lensMap, tailLenses, tailReflections, windBlind } from './livery';
import { ride, rollRadius, underbody, wheel } from './runningGear';
import { BUS, type BusPhysics } from './physics';

const FLOOR = deck;

export interface Seat extends Placement {
  /** Prominent seats in view of the mirror are kept for unusual passengers. */
  vip: boolean;
  taken: boolean;
  /** Temporary occupant in the player’s seat, separate from the manifest. */
  visitor?: boolean;
  /** Folded below the runner. No upholstery or passenger is visible. */
  stowed?: boolean;
}

export const FRONT_DOOR = { x: 1.24, z: -4.45 };
export const MID_DOOR = { x: 1.24, z: 0 };
export const CABIN_LAYER = 1;

export class BusModel {
  readonly root = new THREE.Group();
  readonly body = new THREE.Group();
  readonly finish = new CoachFinish(this.body.matrixWorld);
  /** Passengers live here, in bus-local metres. */
  readonly cabin = new THREE.Group();
  readonly seats: Seat[] = [];
  readonly guides: ReturnType<typeof routeCards>;
  readonly damage: CoachDamage;
  readonly press = new MetalPress();
  readonly windshield = new Windshield(this.body);
  private lenses: THREE.Mesh[] = [];
  private beams: THREE.Mesh[] = [];
  readonly headlights: THREE.SpotLight[] = [];
  readonly floorY = FLOOR;
  readonly stepwells = new Stepwells();
  get doors() { return this.stepwells.open; }
  set doors(amount: number) { this.stepwells.front = this.stepwells.rear = amount; }
  get doorTarget() { return this.stepwells.target; }
  set doorTarget(amount: number) { this.stepwells.set('both', amount); }
  cabinLight = true;
  private cabinK = 1;
  private mirrorLight: ReturnType<typeof passengerWindows>;
  private fittings: ReturnType<typeof carriage>;
  rearLounge(open:boolean){this.fittings.lounge(open);}
  private leaves: DoorLeaf[] = [];
  private moveDoors: ReturnType<typeof fitDoors>;
  private wheels: { spin: THREE.Object3D; steer: THREE.Object3D; front: boolean }[] = [];
  private readonly chassis: ReturnType<typeof underbody>;
  get roadShadow(){return this.chassis.shadow;}
  private controls;
  private partition = driverPartition(FLOOR);
  private keepsake = new VisorCard();
  readonly cutting = new Geranium();
  private lamps: THREE.PointLight[] = [];
  private doorLamp = new THREE.PointLight('#ffc883', 0, 2.54, 1.7);
  private stripMat = new THREE.MeshBasicMaterial({ color: '#ffe3b4' });
  private reflections = tailReflections(this.root);
  private idle = 0;
  private tailMat = new THREE.MeshBasicMaterial({ color: '#ff2a18', map: lensMap(true) });
  private headMat = new THREE.MeshBasicMaterial({ color: '#fff2d0', map: lensMap(false) });
  private reverseMat = new THREE.MeshBasicMaterial({ color: '#655b46' });
  private glassMat = new THREE.MeshStandardMaterial({ color: '#bfe0e6', emissive: '#ffbf73', emissiveIntensity: 0.1, transparent: true, opacity: 0.16, roughness: 0.06, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide });
  private readonly frontPane = this.glassMat.clone();
  private beamStrength = 1;
  private eyeAtWheel = 0;
  private blindCanvas = document.createElement('canvas');
  private blindTex: THREE.CanvasTexture;
  private blindText = '';
  private blindLine = '';
  /** Hidden from the driver's seat, where any tint just looks like fog. */
  private windscreen: THREE.Object3D[] = [];
  private beamMat: THREE.ShaderMaterial;
  private attendant;
  private alternate?:Pilot;
  marchSpeech=0;
  private sinceClose = 2;
  readonly driver;
  readonly head;

  constructor(urban=false) {
    this.controls=cockpit(urban);
    this.attendant=new Pilot(urban);
    this.driver=this.attendant.root;
    this.head=this.attendant.face.root;
    this.root.add(this.body);
    this.body.add(this.cabin, this.finish.wing.glass);
    if(urban)this.body.add(this.finish.curb.glass);

    const paint = new Builder();
    const inside = new Builder();
    const kit = { paint, metal: new Builder(), dark: new Builder(), press: urban ? this.press : undefined };
    coachwork(kit);
    hardware(kit);
    const fittings = dressCoach(this.body, kit, this.finish.scuffs);
    this.chassis = underbody(this.root, this.body, paint);
    // The panes are flat and never have a second transparent face behind
    // the first. One two-sided pass covers both views of each pane.
    this.glassMat.forceSinglePass = true;
    this.finish.decorate(this.glassMat, false);
    this.frontPane.forceSinglePass = true;
    this.finish.decorate(this.frontPane, false);
    const paintMesh = this.press.install(kit, () => this.finish.assemble(kit));
    this.body.add(paintMesh);
    this.damage = new CoachDamage(this.body, paintMesh.geometry, this.finish.scuffs);
    for (const mesh of fittings) this.damage.fasten(mesh);

    // Cabin
    inside.box(2.4, 0.03, 11, '#e6dbc2', [0, 2.7, 0]);
    innerSkin(inside);
    this.moveDoors = fitDoors(this.body, inside, this.finish, this.glassMat, this.leaves, [
      [FRONT_DOOR.z, 1.2], [MID_DOOR.z, 1.4],
    ]);
    this.moveDoors(0);
    // Put the fare equipment on the driver side of the handrail. Passengers
    // walk through a clear bay, then turn into the central aisle.
    const desk = this.controls.root;
    desk.position.set(pilot.x, FLOOR, pilot.z);
    this.body.add(desk);
    this.body.add(this.partition.group);
    inside.box(.357,.665,.163,'#234144',[-.996,.76,-5.381]);
    inside.box(2.351,.049,.132,'#1c252b',[0,1.223,-5.416]);
    cabTrim(inside,urban);
    visorClip(inside);
    // Keep the cup and ticket spindle in reach and the far wiper clear.
    this.cutting.root.position.set(.544, 1.2475, -5.407);
    this.body.add(this.keepsake.root, this.cutting.root);

    this.fittings = carriage(this.body, inside, this.seats);
    if (urban) this.guides=routeCards(this.body, this.seats, bench);
    this.mirrorLight = passengerWindows(this.body, this.seats, CABIN_LAYER);
    const fixtures = inside.mesh(matte);
    burnishRails(pack(fixtures.geometry));
    fixtures.name = 'Saloon and wheel housings';
    this.body.add(fixtures);
    for (const x of [-0.72, 0.72]) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.162, 0.031, 8.58), this.stripMat);
      s.position.set(x, 2.641, 0.471);
      this.body.add(s);
    }

    // Glass
    const [a, c, low, high] = quarterLight;
    const glass: [number, number, number, number, number, number, number][] = [
      [10.6, 1.14, -1.225, 1.84, 0, Math.PI / 2, 0],
      [c - a, high - low, 1.225, (low + high) / 2, (a + c) / 2, Math.PI / 2, 0],
      [3, 1.14, 1.225, 1.84, -2.28, Math.PI / 2, 0],
      [4.4, 1.14, 1.225, 1.84, 3, Math.PI / 2, 0],
      [2.3, 1.15, 0, 1.81, frontGlass, 0, 0],
      [2, 1, 0, 1.82, 5.52, 0, 0],
    ];
    for (const [w, h, x, y, z, ry] of glass) {
      const front = ry === 0 && z < 0;
      const g = new THREE.Mesh(new THREE.PlaneGeometry(w, h), front ? this.frontPane : this.glassMat);
      g.position.set(x, y, z);
      g.rotation.y = ry;
      g.renderOrder = 5;
      g.userData.glass = true;
      this.body.add(g);
      if (front) this.windscreen.push(g);
    }

    // Wheels
    for (const z of [BUS.front, BUS.rear]) for (const x of [-BUS.track / 2, BUS.track / 2]) {
      const steer = new THREE.Group();
      steer.position.set(x, rollRadius, z);
      const spin = wheel(Math.sign(x), z > 0);
      steer.add(spin);
      this.root.add(steer);
      this.wheels.push({ spin, steer, front: z < 0 });
    }

    // Lights
    const tail = tailLenses(this.body, this.tailMat, this.reverseMat);
    for (const mesh of tail) this.damage.fasten(mesh);
    for (const x of [-0.88, 0.88]) {
      const h = new THREE.Mesh(new THREE.CircleGeometry(.163, 36), this.headMat);
      h.name = 'Sealed beam';
      h.position.set(x, .8, -5.609);
      h.rotation.y = Math.PI;
      this.body.add(h);
      this.damage.lamp(h);
      const s = new THREE.SpotLight('#ffe7bd', 900, 90, 0.5, 0.75, 1.55);
      s.position.set(x, 0.95, -5.6);
      s.target.position.set(x * 1.9, -0.35, -27);
      this.body.add(s, s.target);
      this.headlights.push(s);
      this.lenses.push(h);
    }
    this.beamMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { k: { value: 1 } },
      vertexShader: `varying float vD; varying float vF; void main(){ vD = -position.z/16.0; vec4 mv = modelViewMatrix*vec4(position,1.0); vF = pow(abs(dot(normalize(normalMatrix*normal), normalize(mv.xyz))), 1.8); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `varying float vD; varying float vF; uniform float k; void main(){ gl_FragColor = vec4(vec3(1.0,0.86,0.62)*pow(max(0.0,1.0-vD),2.2)*0.16*vF*k,1.0); }`,
    });
    for (const x of [-0.88, 0.88]) {
      const c = new THREE.CylinderGeometry(0.16, 2.6, 16, 18, 1, true);
      c.translate(0, -8, 0);
      c.rotateX(Math.PI / 2);
      c.scale(1, 1, 1);
      const m = new THREE.Mesh(c, this.beamMat);
      m.position.set(x, 0.8, -5.6);
      m.rotation.set(-0.045, 0, 0);
      m.renderOrder = 4;
      m.userData.glass = true;
      this.beams.push(m);
      this.body.add(m);
    }
    for (const z of [-3.5, 1.2]) {
      const p = new THREE.PointLight('#ffd9a2', 7, 8.5, 1.2);
      p.position.set(0, 2.45, z);
      this.lamps.push(p);
      this.body.add(p);
    }
    // One bounce from the two low jamb lamps. Keep the pool on the
    // landing, clear of the driver's legs and the farebox glass.
    this.doorLamp.position.set(1.417, .86, FRONT_DOOR.z);
    this.body.add(this.doorLamp);

    // Destination blinds
    this.blindCanvas.width = 1408;
    this.blindCanvas.height = 264;
    this.blindTex = new THREE.CanvasTexture(this.blindCanvas);
    this.blindTex.colorSpace = THREE.SRGBColorSpace;
    this.blindTex.anisotropy = 8;
    const bm = new THREE.MeshBasicMaterial({ map: this.blindTex });
    bm.color.setRGB(1.39, 1.32, 1.12);
    const fb = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.375), bm);
    fb.position.set(0, 2.82, -5.645);
    fb.rotation.y = Math.PI;
    const sb = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.3), bm);
    sb.position.set(1.325, 2.62, -2.3);
    sb.rotation.y = Math.PI / 2;
    const rb = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.32), bm);
    rb.position.set(0, 2.52, 5.627);
    // Reuse the roll sign texture for the next-stop board in the aisle.
    const aisle = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.266), bm);
    aisle.position.set(0, 2.454, 5.32);
    aisle.rotation.y = Math.PI;
    this.body.add(fb, sb, rb, aisle);
    this.setBlind('WAYPOINT');

    this.driver.position.set(pilot.x, FLOOR, pilot.z);
    this.body.add(this.driver);
    if(urban){
      this.alternate=new Pilot(true,true)
      this.alternate.root.position.copy(this.driver.position)
      this.alternate.relieve(false)
      this.body.add(this.alternate.root)
    }
    this.root.traverse((o) => {
      if (!o.userData.glass) o.layers.enable(CABIN_LAYER);
    });
    for (const o of [...this.lamps, ...this.headlights, this.doorLamp]) o.layers.enableAll();

  }

  get gesture(){return this.controls.gesture}
  get contactShade(){return this.controls.shade?.contact}

  prepareGrip(){
    return this.alternate?.offerGrip(this.attendant, this.wheel,
      this.windshield.reduced ? undefined : this.controls.horn, this.gesture)
  }

  /** Preserve Evelyn's exact regrip, even when the request to sit comes
   * between ticks. Transfer before drawing the sleeve on March's rig. */
  giveGrip() {
    if (!this.alternate || this.alternate.root.visible) return;
    this.attendant.offerGrip(this.alternate, this.wheel,
      this.windshield.reduced ? undefined : this.controls.horn, this.gesture)?.take();
    this.handover(true);
  }

  handover(on:boolean){
    if(!this.alternate||this.alternate.root.visible===on)return
    this.gesture.clear()
    this.driver.visible=!on
    this.alternate.relieve(on)
  }

  // Acclimatize over the last step to the seat. The tint on the side
  // windows and the physical headlamps illuminating the street stay put.
  setDriverView(on: boolean, proximity = +on) {
    this.finish.inCab = on;
    this.eyeAtWheel = proximity;
    this.frontPane.opacity = this.glassMat.opacity * (1 - proximity);
    this.beamMat.uniforms.k.value = this.beamStrength * (1 - proximity);
    for (const o of this.windscreen) o.visible = !on;
    this.beams.forEach((beam, i) => beam.visible = !on && !this.damage.broken[i]);
    this.attendant.driverView(on);
  }

  get visorPrint() {return this.keepsake.root;}

  setPostcard(texture: THREE.CanvasTexture | null) {
    this.keepsake.set(texture);
  }

  get station() {return this.controls.root;}
  get cluster() {return this.controls.panel.cluster;}
  get wheel() {return this.controls.wheel;}
  // The wheel is stationary on the inspection stand. Keep its contact
  // patch on the paving while the outer sidewall loses height.
  inspectTyre(psi?:number) {
    const hub=this.wheels[0].spin;
    const crush=psi===undefined?0:.089*(1-smooth(66,108,psi));
    hub.position.y=-rollRadius*crush;
    hub.scale.set(1+crush*.42,1-crush,1);
  }

  pressHorn() {
    this.controls.horn.tap();
  }

  setBlind(text: string, line='13') {
    if (text === this.blindText && line === this.blindLine) return;
    this.blindText = text;
    this.blindLine = line;
    windBlind(this.blindCanvas, text,line);
    this.blindTex.needsUpdate = true;
  }

  farePause(active:boolean,clock:number,reduced:boolean){
    this.partition.hold(active,clock,reduced)
  }
  indicate(d: import('./strip').DashboardReading) {
    this.controls.panel.strip?.(d);
    const pilot = this.alternate?.root.visible ? this.alternate : this.attendant;
    pilot.watch?.set(d.clock);
  }

  sync(p: BusPhysics, dt: number, night: number, motor?: MotorReadings) {
    this.root.position.set(p.x, p.y, p.z);
    this.root.rotation.set(p.pitch, p.yaw, p.roll, 'YXZ');
    ride(this.body, this.wheels, p, this.doors, dt);
    this.fittings.refit();
    this.fittings.swing(p, dt, this.windshield.reduced);
    this.chassis.adjust(p.travel);
    this.cutting.step(dt, this.windshield.reduced, p.gLat, p.gLong);
    this.finish.lighting(night, dt);
    this.windshield.speed = p.kmh;
    const ticket = this.partition.update(dt, this.cabin.children, FRONT_DOOR.z, this.stepwells.front);
    const autoReverse = p.backing && (!p.transit || p.transit.range === 'auto');
    const brake = p.locked ? (motor?.pedal??1) : autoReverse ? 0 : p.brake;
    const power = autoReverse ? p.brake : p.throttle;
    const acting=this.alternate?.root.visible ? this.alternate : this.attendant
    this.controls.update(dt, p.kmh, brake, power, p.steer,
      this.doors, p.lean, p, this.windshield.reduced, motor, acting.changingGrip);
    this.idle += dt;
    // Check the step as the leaves shut, then look ahead. Give the
    // steering priority again as soon as Nell starts to pull away.
    const reduced = this.windshield.reduced;
    const stopped = smooth(2.6, .12, p.kmh);
    const open = (p.locked && this.doorTarget > .5) || this.doors > .12;
    this.sinceClose = open ? 0 : Math.min(2, this.sinceClose + dt);
    const watch = stopped * (1 - smooth(.05, 1.16, this.sinceClose));
    const idle = reduced ? 0 : .115 * Math.sin(this.idle * .82) + .049 * Math.cos(this.idle * 1.413);
    const road = lerp(p.steer * 1.4, idle, stopped);
    const look = lerp(road, -1.386 + idle * .27, watch);
    if(this.alternate)this.alternate.speaking=this.marchSpeech
    acting.update(this.idle, dt, this.controls.wheel.rotation.z, look,
      brake, power, reduced ? undefined : this.controls.horn, ticket, reduced, this.gesture,this.controls.shade);
    // The valves travel at a steady rate. The cranks ease the start of
    // the swing and the last few degrees against the sealing strips.
    this.stepwells.step(dt);
    this.moveDoors(this.stepwells.front, this.stepwells.rear);
    this.cabinK = damp(this.cabinK, this.cabinLight ? 1 : 0.02, 14, dt);
    this.mirrorLight(night, this.cabinK);
    for (const l of this.lamps) l.intensity = 4.6 * this.cabinK;
    this.stripMat.color.set('#ffe6bb').multiplyScalar(0.108 + 1.624 * this.cabinK);
    this.frontPane.emissiveIntensity = this.glassMat.emissiveIntensity =
      lerp(0.15, 0.022, this.eyeAtWheel) * this.cabinK * night;
    this.doorLamp.intensity = smooth(.079, .873, this.stepwells.front) * (1.19 + .74 * night);
    const braking = brake > .1;
    const reverse = p.backing || p.v < -.08;
    this.tailMat.color.set('#ff200e').multiplyScalar(braking ? 5.1 : 1.55);
    this.reverseMat.color.set(reverse ? '#fff5ce' : '#786c5c').multiplyScalar(reverse ? 2.4 : .74);
    this.reflections.opacity = (braking ? .62 : .19) * night;
    const beam = p.headlamps === 3 ? 0 : p.headlamps === 2 ? 1.8 : p.headlamps === 1 ? 1 : 0.25 + 0.75 * night;
    this.headMat.color.set('#ffeec8').multiplyScalar(1 + 3.8 * beam);
    this.headlights.forEach((h, i) => {
      this.lenses[i].visible = !this.damage.broken[i];
      this.beams[i].visible = !this.finish.inCab && !this.damage.broken[i];
      h.intensity = this.damage.broken[i] ? 0 : 660 * beam;
    });
    this.beamStrength = beam * (.38 + p.wetness * .22);
    this.beamMat.uniforms.k.value = this.beamStrength * (1 - this.eyeAtWheel);
  }
}

export const glowMaterial = glow;
