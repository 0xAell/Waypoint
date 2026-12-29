import * as THREE from 'three';
import { Builder, canvasTexture, enamel } from '../core/builder';
import { Rng } from '../core/math';
import { grain } from './craft';
import type { Route } from './route';

/** Grain at a centimetre scale, with occasional sealed cracks. */
export function asphaltTexture() {
  const rng = new Rng(981);
  const result = canvasTexture(768, 768, (g, w, h) => {
    const image = g.createImageData(w, h);
    for (let i = 0; i < image.data.length; i += 4) {
      const v = rng.range(42, 78) + (rng.chance(.057) ? rng.range(6, 46) : 0);
      image.data[i] = v - 2;
      image.data[i + 1] = v;
      image.data[i + 2] = v + 5;
      image.data[i + 3] = 255;
    }
    g.putImageData(image, 0, 0);
    for (let i = 0; i < 6100; i++) {
      g.fillStyle = rng.chance(.62) ? '#191c2366' : '#bbc2c526';
      g.fillRect(rng.range(0, w), rng.range(0, h), rng.range(.8, 2.1), rng.range(.8, 2.1));
    }
    function fissure(x: number, y: number, heading: number, segments: number) {
      g.lineCap = 'round';
      for (let i = 0; i < segments; i++) {
        heading += rng.range(-.49, .49);
        g.beginPath();
        g.moveTo(x, y);
        const step = rng.range(3, 15);
        x += step * Math.cos(heading);
        y += step * Math.sin(heading);
        g.lineTo(x, y);
        g.strokeStyle = '#a9afb12c';
        g.lineWidth = 3.6;
        g.stroke();
        g.lineWidth = rng.range(.4, 2.2) * (1 - i / segments);
        g.strokeStyle = '#14161bbc';
        g.stroke();
        if (segments > 12 && rng.chance(.16)) fissure(x, y, heading + rng.range(1, 2.5), rng.int(4, 10));
      }
    }
    fissure(423, 422, .3, 26);
    fissure(141, 209, -.94, 20);
    fissure(552, 621, 2.3, 17);
  });
  result.wrapS = result.wrapT = THREE.RepeatWrapping;
  result.anisotropy = 4;
  return result;
}

export function footpathMaterial() {
  const rng = new Rng(11111);
  const wear = new Rng(77931);
  const texture = canvasTexture(768, 768, (g, w, h) => {
    g.fillStyle = '#313331';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) for (let j = -1; j < 6; j++) {
      const x = 128 * j + 64 * (i % 2), y = 64 * i;
      g.fillStyle = rng.pick(['#767e7b','#807c72','#83776b','#717778','#706f67']);
      g.fillRect(x + 1.5, y + 1, 126, 62);
      // Broad mineral bedding, with a pale vein or rust bloom on a
      // handful of slabs. Mipmaps retain the mottling beyond arm's reach.
      for(let k=0;k<7;k++){
        g.fillStyle=wear.pick(['#dca36a12','#27474418','#d6d5c516','#37425519']);
        g.beginPath();
        g.ellipse(x+wear.range(23,105),y+wear.range(13,51),
          wear.range(6,22),wear.range(1,6),wear.range(-.34,.14),0,Math.PI*2);
        g.fill();
      }
      if(wear.chance(.22)){
        let u=x+wear.range(11,98),v=y+2;
        g.beginPath();
        g.moveTo(u,v);
        while(v<y+56&&u>x+7&&u<x+121){
          u+=wear.range(-4,5); v+=wear.range(2,6);
          g.lineTo(u,v);
        }
        g.strokeStyle=wear.chance(.38)?'#e3d4ae46':'#241f254f';
        g.lineWidth=wear.range(.54,1.4);
        g.stroke();
      }
      g.fillStyle = '#c6bba249';
      g.fillRect(x + 2, y + 1, 124, 2);
      g.fillRect(x + 1, y + 3, 1, 59);
      g.fillStyle = '#201d1b44';
      g.fillRect(x + 2, y + 60, 124, 2);
      // Dark grit collects in broken chamfers, with one pale arris
      // facing upwards. Keep chips smaller than the joint they touch.
      for(let k=0;k<4;k++){
        const u=x+wear.range(4,117),length=wear.range(1,6);
        g.fillStyle='#2a282471';
        g.fillRect(u,y+60,length,wear.range(.9,3));
        g.fillStyle='#efe0bf48';
        g.fillRect(u,y+59,length,.88);
      }
      for (let chip = 0; chip < 18; chip++) {
        g.fillStyle = rng.chance(.5) ? '#11152025' : '#eeeade18';
        g.fillRect(x + rng.range(2, 124), y + rng.range(1, 61), rng.range(.4, 3.1), rng.range(.7, 2.5));
      }
    }
    const pixels = g.getImageData(0, 0, w, h);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const v = rng.range(-10, 10);
      for (let j = 0; j < 3; j++) pixels.data[i + j] += v;
    }
    g.putImageData(pixels, 0, 0);
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  texture.repeat.set(1.95, 1.95);
  return new THREE.MeshStandardMaterial({ map: texture, bumpMap: texture, bumpScale: .092, roughness: .772, metalness: .012 });
}

/** A cast seal with shallow diamond checks. Relief comes from the stamped
 * metal texture rather than a complete lattice of bars on each disk. */
function utilityCover(){
  const stamp = canvasTexture(256,256,(g,w,h)=>{
    g.fillStyle='#12191c'; g.fillRect(0,0,w,h);
    g.translate(128,128);
    const ring=(r:number,c:string,w:number)=>{
      g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();
    };
    ring(120,'#56595a',8);ring(112,'#2e343b',4);
    ring(89,'#50585a',40);ring(107,'#767a74',3);
    g.fillStyle='#474846';g.beginPath();g.arc(0,0,69,0,7);g.fill();
    ring(72,'#707675',4);
    g.save();g.rotate(.78);
    for(let y=-59;y<=60;y+=12)for(let x=-60;x<=60;x+=12) {
      if(x*x+y*y>61*61)continue;
      g.fillStyle='#1b222a';g.fillRect(x-4,y-4,9,9);
      g.fillStyle='#777e7f';g.fillRect(x-4,y+5,9,1.3);
    }
    g.restore();
    for(let i=0;i<2;i++){
      g.rotate(Math.PI);
      g.fillStyle='#151d26';g.fillRect(-4,78,8,21);
      g.fillStyle='#8f8e85';g.fillRect(4,78,2,21);
      g.save();g.rotate(-.84);
      g.font='700 19px "Barlow Condensed"';g.textAlign='center';
      for(const letter of 'ALDERWICK') {
        g.fillStyle='#232a30';g.fillText(letter,1,-81);
        g.fillStyle='#979389';g.fillText(letter,0,-83);g.rotate(.21);
      }
      g.restore();
    }
    g.resetTransform();
    grain(g,11,9815);
  });
  return new THREE.MeshStandardMaterial({map:stamp,bumpMap:stamp,bumpScale:.075,roughness:.43,metalness:.29});
}

/** A pair of small batches per neighbourhood, shared by all the views.
 * Individual castings are never submitted for the entire 2.86 km route. */
export function hardware(route: Route, road: THREE.Group) {
  type Site = [number, number, number?, number?, string?];
  const batch = (part: Builder | THREE.BufferGeometry, locations: Site[], lift: number, mat: THREE.Material = enamel, reach = 116) => {
    const geometry = part instanceof Builder ? part.geometry() : part;
    const o = new THREE.Object3D();
    for (let start = 0; start < route.length; start += 144) {
      const sites = locations.filter(([s])=>s>=start && s<start+144);
      if(!sites.length)continue;
      const all = new THREE.InstancedMesh(geometry, mat, sites.length);
      const center = route.at(start + 72);
      sites.forEach(([s, lat, turn=0, scale=1, color], i) => {
        const q = route.offset(s,lat);
        const grade = (route.at(s+2).y-route.at(s-2).y)/4;
        o.position.set(q.x-center.x,q.y+lift-center.y,q.z-center.z);
        o.rotation.set(Math.atan(grade),q.yaw,0,'YXZ');
        if (turn) o.rotateY(turn);
        o.scale.setScalar(scale);
        o.updateMatrix();
        all.setMatrixAt(i,o.matrix);
        if(color)all.setColorAt(i,new THREE.Color(color));
      });
      all.receiveShadow = true;
      all.computeBoundingSphere();
      const block = new THREE.LOD();
      block.position.set(center.x,center.y,center.z);
      block.addLevel(all,0);
      block.addLevel(new THREE.Group(),reach+80);
      road.add(block);
    }
  };

  const wells: Site[] = [], gutters: Site[] = [], studs: Site[] = [], joints: Site[] = [];
  const rng = new Rng(714);
  for (let s = 5; s < route.length; s += 8) {
    const p = route.at(s);
    if (route.signals.some(a => Math.abs(route.delta(a, s)) < 13)) continue;
    if (route.onBridge(s, 0)) {
      if ((s - 5) % 40 === 0) joints.push([s, 0]);
      studs.push([s, .42], [s, -.42]);
    } else {
      if (p.z > 106 && p.bay < .01 && (s - 5) % 24 === 0) {
        gutters.push([s, p.hw - .31], [s, -p.hw + .31]);
      }
      if ((s - 5) % 64 === 0) wells.push([s, rng.chance(.5) ? -.94 : 1.04]);
      if (p.z < 80) studs.push([s, p.hw - .47], [s, -p.hw + .47]);
    }
  }
  const stamp = new THREE.CircleGeometry(.434,32).rotateX(-Math.PI/2);
  batch(stamp,wells,.037,utilityCover());

  const drain = new Builder();
  drain.box(.5, .014, .94, '#181c22', [0, .002, 0]);
  for (const side of [-1, 1]) drain.box(.043, .022, .96, '#575557', [.22 * side, .003, 0]);
  for (let k = -6; k <= 6; k++) drain.box(.416, .024, .027, '#585656', [0, .002, k * .075]);
  batch(drain, gutters, .028);

  const joint = new Builder();
  joint.box(8.8, .019, .15, '#171922');
  for (const z of [-.07, .07]) joint.box(8.8, .021, .038, '#7a7978', [0, 0, z]);
  batch(joint, joints, .028);
  const bead = new Builder();
  bead.box(.13, .03, .15, '#4e5051');
  bead.box(.096, .032, .084, '#e6c88e', [0, .005, 0], undefined, 2.2);
  batch(bead, studs, .048);

  // Dropped sycamore leaves gather in small windrows at the gullies.
  const leaves:Site[]=[];
  const autumn = new Rng(1731);
  for(let s=0;s<route.length-4;s+=autumn.range(7,24)){
    if(route.onBridge(s,7)||route.signals.some(j=>Math.abs(route.delta(s,j))<13))continue;
    const side=autumn.chance(.5)?1:-1;
    const n=autumn.int(5,16);
    for(let k=0;k<n;k++) {
      const d=s+autumn.range(0,3.6), p=route.at(d);
      const edge=p.hw+(side>0?p.bay:0);
      const pos=side*(edge-.06-.93*autumn.next()**3);
      leaves.push([d,pos,autumn.range(0,6.28),autumn.range(.53,1.28),autumn.pick(['#946749','#aa783d','#96563e','#b7833e','#765037'])]);
    }
  }
  const leaf = new THREE.Shape();
  leaf.moveTo(-.01,-.073);leaf.lineTo(-.028,-.029);leaf.lineTo(-.067,.002);leaf.lineTo(-.023,.021);
  leaf.lineTo(0,.083);leaf.lineTo(.024,.016);leaf.lineTo(.07,-.008);leaf.lineTo(.006,-.029);leaf.closePath();
  batch(new THREE.ShapeGeometry(leaf).rotateX(-Math.PI/2),leaves,.039,new THREE.MeshLambertMaterial({polygonOffset:true,polygonOffsetFactor:-1}),53);

  const stencil=canvasTexture(256,416,(g,w,h)=>{
    g.font='700 128px "Barlow Condensed"';g.textAlign='center';g.fillStyle='#dfb258';
    g.scale(1,1.6);
    g.fillText('BUS',w/2,115,w-16);g.fillText('STOP',w/2,236,w-16);
    g.resetTransform();
    for(let k=0;k<4500;k++)g.clearRect(autumn.range(0,w),autumn.range(0,h),autumn.range(.5,3),autumn.range(.5,2));
  });
  const stops:Site[]=route.stops.map(s=>[s-10.3,route.at(s).hw+1.67]);
  const sign = new THREE.PlaneGeometry(1.91,3.64).rotateX(-Math.PI/2);
  batch(sign,stops,.047,new THREE.MeshStandardMaterial({map:stencil,alphaTest:.45,roughness:.66,polygonOffset:true,polygonOffsetFactor:-3}));

}
