import * as THREE from 'three';
import { Rng } from '../core/math';
import { doorBay } from './gardens';
import { HighStreet } from './highStreet';
import { closed } from './shops';
import type { Box } from './colliders';

interface Detail { pose: THREE.Matrix4; color: THREE.Color }

/** Window reveals, balconies, awnings, rainwater pipes and shop fronts.
 * Only the street-facing wall needs these at driving speed. They share
 * geometry and are batched separately from the lit window textures. */
export class Architecture {
  private rng = new Rng(27377);
  private kerb = new HighStreet();
  private fine: Detail[] = [];
  private frames: Detail[] = [];
  private lamps: Detail[] = [];
  private blocks: { mesh: THREE.InstancedMesh; reach: number; shadow: boolean }[] = [];

  decorate(b: Box, y: number, floors: number, base: number, tenants: number[] = []) {
    const { hx: w, hz: d } = b;
    const height = base + floors * 3.1;
    const local = new THREE.Matrix4().makeRotationY(b.yaw).setPosition(b.x, y, b.z);
    let small = false;
    const box = (x: number, h: number, z: number, width: number, tall: number, depth: number,
      ink: string, tilt = 0, lit = false) => {
      const pose = new THREE.Matrix4().makeRotationX(tilt)
        .scale(new THREE.Vector3(width, tall, depth)).setPosition(x, h, d + z).premultiply(local);
      (lit ? this.lamps : small ? this.fine : this.frames).push({ pose, color: new THREE.Color(ink) });
    };
    const rng = this.rng;
    const stone = rng.pick(['#c1ad92', '#b4b0a2', '#ad9589', '#9b8c7c']);
    const trim = rng.pick(['#2e3e42', '#19332f', '#443837', '#242b35']);
    const iron = '#343538';
    // Projecting stone lintels cast shadows over the courses below.
    for (const s of [-1, 1]) {
      box(s * (w - .12), height / 2, .058, .245, height, .21, stone);
      box(s * (w - .26), height / 2, .102, .054, height, .07, iron);
      for (let j = 1; j <= floors; j++) {
        box(s * (w - .12), base + 3.1 * j - .24, .138, .32, .16, .22, stone);
      }
    }
    // Catch rain in a copper half-round gutter. Long runs have clips at
    // each floor. Offset them from the shop lintels and door jambs.
    small = true;
    box(0,height-.17,.335,2*w+.25,.115,.155,'#425755');
    const pipe = (w-.295)*(rng.chance(.5)?1:-1);
    box(pipe,height*.5,.268,.084,height-.16,.09,'#2e4a4a');
    for(let k=1;k<=height;k+=3.1) box(pipe,k,.285,.119,.061,.11,'#a78858');
    for(let i=.35;i<w*2;i+=.65) box(i-w,height-.36,.097,.211,.245,.242,stone);
    small = false;
    const bays = Math.max(1, Math.round(2 * w / 2.6));
    const span = w * 2 / bays;
    const balcony = rng.int(0, 3);
    const shutters = rng.chance(.32);
    for (let level = 0; level < Math.min(5, floors); level++) {
      const offset = base + level * 3.1;
      for (let i = 0; i < bays; i++) {
        if (!base && !level && i === doorBay(bays)) continue;
        const x = -w + span * (i + .5);
        box(x, offset + .536, .094, 1.61, .126, .33, stone);
        box(x, offset + 2.57, .055, 1.56, .153, .2, stone);
        small = true;
        if (shutters && span > 2.24) {
          const paint = rng.pick(['#40635f','#355551','#5f4741']);
          for(const side of [-1,1]) {
            box(x+side*.882,offset+1.556,.068,.312,1.76,.078,paint);
            for(const h of [.99,2.18])box(x+side*.882,offset+h,.117,.319,.064,.058,iron);
          }
        } else if ((level+i)%3===0) {
          box(x,offset+2.66,.092,.216,.26,.237,stone);
        }
        small = false;
        if ((!base && !level) || level >= 2 || (i + balcony) % 4 !== 0 || bays < 3) continue;
        box(x, offset + .42, .44, 2.15, .13, .98, stone);
        for (const s of [-1, 1]) {
          box(x + s * 1.015, offset + 1.38, .45, .055, .058, .91, iron);
          box(x + s * .86, offset + .2, .23, .09, .09, .72, iron, -.56);
        }
        small = true;
        box(x, offset + 1.38, .9, 2.08, .068, .069, iron);
        for (let bar = -5; bar <= 5; bar++) box(x + bar * .203, offset + .92, .9, .028, .92, .031, iron);
        if (rng.chance(.58)) {
          box(x + .35, offset + 1.27, .98, .8, .2, .24, '#9b5835');
          for (let n = 0; n < 5; n++) {
            box(x+.04+n*.15,offset+1.43,.96,.167,rng.range(.16,.34),.19,rng.pick(['#65844b','#3a6750','#789253']),rng.range(-.4,.4));
            if (rng.chance(.61)) box(x+.04+n*.15,offset+1.51,1.06,.099,.112,.109,rng.pick(['#bf422d','#efad69']));
          }
        }
        small = false;
      }
    }
    if (!base) return;
    const shops = Math.max(1, Math.round(w * 2 / 6.2));
    const width = 2 * w / shops;
    for (let j = 0; j < shops; j++) {
      const x = -w + width * (j + .5);
      const id = tenants[j] ?? 0;
      const awake = !closed(id);
      const colour = rng.pick(['#7b303b','#376361','#355166','#a95538','#496047']);
      box(x,2.53,.004,width-.047,.132,.48,trim);
      box(x,3.56,.12,width-.06,.095,.37,'#898274');
      box(x,2.61,.113,width-.185,.032,.036,awake?'#c39251':'#836440',0,awake);
      for (const s of [-1,1]){
        small = false;
        box(x+s*(width*.5-.103),1.81,-.005,.196,3.59,.425,trim);
        box(x+s*width*.084,1.35,-.063,.084,2.55,.31,trim);
        box(x+s*width*.276,.458,-.016,width*.388,.116,.47,trim);
        small=true;
        box(x+s*width*.271,1.46,.002,.041,1.91,.062,trim);
        box(x+s*(width*.5-.099),.27,.028,.207,.52,.433,'#665b4e');
        box(x+s*(width*.5-.099),2.414,.019,.244,.139,.46,'#966f47');
        box(x+s*width*.264,2.034,-.016,width*.367,.052,.068,iron);
      }
      box(x,2.42,-.119,width*.162,.111,.15,trim);
      box(x-width*.059,1.35,-.116,.032,.25,.069,'#d5b777');
      box(x,.137,-.055,width*.177,.139,.42,'#99928a');
      const blade = rng.chance(.43);
      if (blade) {
        const sx = x - width * .404;
        box(sx,3.55,.633,.07,.076,1.285,iron);
        for(const z of [.51,1.07])box(sx,3.42,z,.031,.179,.03,'#8b714e');
        box(sx,3.02,.79,.073,.68,.888,'#3a3227');
        this.kerb.board(local,sx,3.02,d+.79,id);
      }
      if (rng.chance(.46)){
        const valance=(width-.32)/13;
        box(x,2.45,.595,width-.31,.079,1.188,colour,.194);
        box(x,2.237,1.154,width-.31,.213,.069,colour);
        if(rng.chance(.64)) for(let k=-5;k<=5;k+=2){
          box(x+k*valance,2.455,.595,valance,.088,1.187,'#dac9a0',.194);
          box(x+k*valance,2.238,1.161,valance,.218,.074,'#cfb487');
        }
        box(x,2.143,1.189,width-.292,.025,.023,'#d3a96b');
        for(const s of [-1,1]){
          box(x+s*(width*.5-.24),2.146,.57,.032,.034,1.193,iron,-.381);
        }
      } else if(awake) {
        for(const s of [-1,1]){
          box(x+s*width*.333,2.493,.27,.47,.082,.234,iron);
          box(x+s*width*.333,2.446,.27,.41,.02,.18,'#fbbd74',0,true);
        }
      }
      if(rng.chance(awake ? .82 : .34)){
        const kind = [11,18].includes(id) ? 2 : rng.chance(.34) ? 0 : 1;
        this.kerb.fixture(kind,local,x+width*(kind===0?.263:.319),d+.437,rng.range(.85,1.08));
        if(kind===1 && rng.chance(.41)) this.kerb.fixture(1,local,x-width*.31,d+.47,.79);
      }
      small=false;
    }
  }

  addTo(group: THREE.Group) {
    this.kerb.addTo(group);
    for (const [data, mat, reach] of [
      [this.frames, new THREE.MeshLambertMaterial(), 119],
      [this.fine, new THREE.MeshLambertMaterial(), 48],
      [this.lamps, new THREE.MeshBasicMaterial(), 119],
    ] as const) {
      // A single city-wide bounding sphere would submit every balcony
      // to the main, wet-road and rear-camera passes on every frame.
      const geo = new THREE.BoxGeometry();
      // A wall-facing back is hidden on every pilaster, shutter, and cill.
      // Keep full boxes for railings and the freestanding trim.
      if (data === this.frames) geo.setDrawRange(0,30);
      const size = reach < 100 ? 39 : 73;
      const streets = new Map<number, Detail[]>();
      for (const detail of data) {
        const e = detail.pose.elements;
        const key = Math.floor(e[12] / size) * 4096 + Math.floor(e[14] / size);
        const list = streets.get(key) ?? [];
        list.push(detail);
        streets.set(key, list);
      }
      for (const groupData of streets.values()) {
        const inst = new THREE.InstancedMesh(geo, mat, groupData.length);
        groupData.forEach(({ pose, color }, i) => {
          inst.setMatrixAt(i, pose);
          inst.setColorAt(i, color);
        });
        inst.receiveShadow = true;
        inst.computeBoundingSphere();
        this.blocks.push({mesh: inst, reach, shadow: data===this.frames});
        group.add(inst);
      }
      data.length = 0;
    }
  }

  update(x: number, z: number) {
    this.kerb.update(x,z);
    for (const {mesh,reach,shadow} of this.blocks) {
      const b = mesh.boundingSphere!;
      const distance = Math.hypot(x - b.center.x, z - b.center.z) - b.radius;
      mesh.visible = distance < reach;
      mesh.castShadow = distance < 38 && shadow;
    }
  }
}
