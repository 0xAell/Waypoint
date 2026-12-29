import * as T from 'three';
import { Builder, canvasTexture, glow, matte } from '../core/builder';
import { Rng } from '../core/math';
import type { Box } from './colliders';
import { grain, masonry, rail, wash } from './craft';

const stone = '#dfc094', worn = '#ab8769', iron = '#263c40', copper = '#387065', brass = '#eab463';
const oak = '#8a492e', black = '#342422', green = '#30524c';
const archBays = [9, 14.65, 20.3];
const pi = Math.PI;

/** The enamel is curved slightly and held with four brass screws. Keep a clear,
 * high-contrast centre for the station name even in the small title view. */
function stationBoard() {
  const map = canvasTexture(1792, 184, (g, w, h) => {
    const enamel = g.createLinearGradient(0,0,0,h);
    enamel.addColorStop(0,'#1c3033');
    enamel.addColorStop(.19,'#4e7972');
    enamel.addColorStop(.34,'#305455');
    enamel.addColorStop(1,'#152c32');
    g.fillStyle = enamel;
    g.fillRect(0,0,w,h);
    g.strokeStyle = '#d2a15b';
    g.lineWidth = 3;
    g.strokeRect(14,12,w-28,h-24);
    g.lineWidth = 1;
    g.strokeRect(20,18,w-40,h-36);
    for (const side of [-1,1]) {
      g.save();
      g.translate(side < 0 ? 117 : w - 117, h/2);
      g.rotate(pi/4);
      g.fillStyle='#e5b56d';
      g.fillRect(-14,-14,28,28);
      g.lineWidth=3;
      g.strokeRect(-25,-25,50,50);
      g.restore();
      for (const corner of [23,h-23]) {
        g.fillStyle = '#b28755';
        g.beginPath();
        g.arc(side < 0 ? 25 : w - 25, corner, 6, 0, 7);
        g.fill();
      }
      for (let k = 0; k < 3; k++) {
        const width = 99 - k * 21;
        g.fillStyle = '#dab173';
        g.fillRect(side < 0 ? 162 : w - 162 - width, h/2 - 17 + k * 14, width, 6);
      }
    }
    g.font = '700 150px "Barlow Condensed"';
    g.textAlign = 'center';
    g.letterSpacing = '13px';
    g.fillStyle = '#0f1b21';
    g.fillText('CENTRAL STATION', w/2 + 6, 152, w - 540);
    g.fillStyle = '#ffc76c';
    g.fillText('CENTRAL STATION', w/2 + 4, 146, w - 540);
    g.fillStyle = '#fff0c6';
    g.fillText('CENTRAL STATION', w/2 + 3, 143, w - 540);
    grain(g, 6, 177);
  });
  const sign = new T.Mesh(new T.PlaneGeometry(11.1, 1.14), new T.MeshBasicMaterial({ map }));
  sign.position.set(0,7.79,10.18);
  return sign;
}

/** Painted backdrop at the far end of the hall. Only this furthest layer
 * is flat. The booking windows, racks, lights and benches stand in front. */
function platformWall() {
  const map = canvasTexture(2048, 512, (g, width, height) => {
    const random = new Rng(771);
    const plaster = g.createLinearGradient(0,0,0,height);
    plaster.addColorStop(0,'#70443c');
    plaster.addColorStop(.43,'#dfa963');
    plaster.addColorStop(.87,'#bc783d');
    plaster.addColorStop(1,'#4d2925');
    g.fillStyle = plaster;
    g.fillRect(0, 0, width, height);
    for (let i = 0; i < 8; i++) {
      const x = i*256 + 128;
      wash(g,x,262,158,198,'#ffda89b8');
      g.fillStyle = '#6b4431';
      g.beginPath();
      g.arc(x,185,91,pi,2*pi);
      g.lineTo(x+91,483);
      g.lineTo(x-91,483);
      g.fill();
      g.fillStyle = '#ebb675';
      g.beginPath();
      g.arc(x,185,82,pi,2*pi);
      g.fill();
      for (let j = -3; j < 4; j++) {
        const a = j*pi/8;
        g.strokeStyle = '#815332';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(x,185);
        g.lineTo(x+Math.sin(a)*86,185-Math.cos(a)*86);
        g.stroke();
      }
      // Distant clerestory, then the little high street beyond platform 2.
      for (let j = -2; j <= 1; j++) {
        g.fillStyle = random.pick(['#ebad60','#ffc675','#ed934a','#ffdb95']);
        g.fillRect(x+j*40+1,191,36,66);
      }
      g.fillStyle = '#785048';
      g.fillRect(x-82,275,164,200);
      for (let j = 0; j < 9; j++) {
        const h = random.range(12,98);
        g.fillStyle = random.pick(['#513d3a','#4e3a31','#343338']);
        g.fillRect(x-81+j*18,465-h,19,h);
        g.fillStyle = '#ac7249';
        g.fillRect(x-78+j*18,475-h,5,9);
      }
      g.fillStyle = '#8d542f';
      g.fillRect(x-106,52,9,460);
      g.fillStyle = '#fad08d';
      g.fillRect(x-99,54,5,422);
      for (let j = 0; j < 12; j++) {
        g.fillStyle = '#493026';
        g.fillRect(x-119+j*21,214,4,68);
      }
      g.fillStyle = '#52352b';
      for (const y of [270,213,282]) g.fillRect(x-128,y,256,6);
    }
    grain(g, 7, 781);
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(47.6, 10.2), new T.MeshBasicMaterial({map}));
  mesh.position.set(0, 5, -8.55);
  return mesh;
}

function bookingOffice(hall: Builder, group: T.Group) {
  const map = canvasTexture(1024, 416, (g, w, h) => {
    g.fillStyle='#113237';
    g.fillRect(0,0,w,h);
    g.strokeStyle='#bd925a';
    g.lineWidth=4;
    g.strokeRect(13,13,w-26,h-26);
    g.fillStyle='#efd09a';
    g.font='700 46px "Barlow Condensed"';
    g.textAlign='center';
    g.letterSpacing='9px';
    g.fillText('DEPARTURES',w/2,71);
    g.textAlign='left';
    g.font='600 34px "Barlow Condensed"';
    g.letterSpacing='4px';
    const trains = [
      ['00.19','NORTH QUAY','CALLING','3'],
      ['00.31','ALDERWICK','ON TIME','1'],
      ['00.44','FEN END','ON TIME','4'],
      ['01.07','LONG BRIDGE','ON TIME','2'],
      ['01.36','SALT MARSH','ON TIME','1'],
    ];
    trains.forEach((train,j)=>{
      const y = 97+j*58;
      g.fillStyle = '#0c1720'; g.fillRect(36,y,w-72,53);
      g.fillStyle = '#e9bb7a';
      train.forEach((entry,k)=>g.fillText(entry,[67,238,673,914][k],y+39));
      g.fillStyle='#0b111499'; g.fillRect(36,y+27,w-72,2);
    });
    grain(g, 5, 97);
  });
  const board = new T.Mesh(new T.PlaneGeometry(5.2, 2.11),new T.MeshBasicMaterial({map}));
  board.position.set(0,4.59,2.01);
  group.add(board);
  hall.box(5.45,2.32,.22,black,[0,4.59,1.89]);
  hall.box(5.32,2.2,.19,'#bf9450',[0,4.59,1.91]);
  for (const x of [-2.02,2.02]) hall.box(.067,3.7,.066,iron,[x,7.45,1.9]);
  const sign = canvasTexture(768,84,(g,w,h) => {
    g.fillStyle='#28433f'; g.fillRect(0,0,w,h);
    g.textAlign='center'; g.font='700 53px "Barlow Condensed"'; g.letterSpacing='5px';
    g.fillStyle='#ffde9d'; g.fillText('TICKETS   &   PARCELS',w/2,62);
    g.strokeStyle='#e1a657'; g.lineWidth=2; g.strokeRect(6,6,w-12,h-12);
  });
  const ticket = new T.Mesh(new T.PlaneGeometry(4.85,.53),new T.MeshBasicMaterial({map:sign}));
  ticket.position.set(0,2.78,3.42);
  group.add(ticket);
  hall.box(6.4,1.11,1.6,oak,[0,.55,2.4]);
  hall.box(6.8,.12,1.88,black,[0,1.1,2.4]);
  hall.box(6.76,.04,1.88,brass,[0,1.03,2.4]);
  hall.box(6.75,.7,1.8,black,[0,2.78,2.5]);
  hall.box(7,.1,2,oak,[0,3.15,2.51]);
  for (let j=-3;j<=3;j++) {
    hall.box(.095,2.56,.12,black,[j*1.01,1.28,3.14]);
    if (j===3) continue;
    const x=(j+.5)*1.01;
    hall.box(.77,.66,.08,'#663627',[x,.51,3.2]);
    hall.box(.61,.5,.09,oak,[x,.51,3.21]);
    hall.box(.89,.95,.035,j===-1?'#ffbe65':'#a8744c',[x,1.9,2.85]);
    hall.box(.95,.063,.21,oak,[x,1.38,3.11]);
    for(let k=-2;k<=2;k++) hall.box(.025,.99,.04,black,[x+k*.16,1.92,3.07]);
  }
}

/** A rake of old oak benches and the luggage left by the last train. */
function waitingRoom(hall: Builder) {
  const rng = new Rng(683);
  const colors = ['#953a2a','#265556','#774032','#b87532','#694148'];
  for (const side of [-1,1]) for (const bay of archBays) {
    const x = side * bay, z = bay < 13 ? 5.2 : 6.4;
    // A pair of slatted seats with brass arm rests.
    for(let j=0;j<4;j++) {
      hall.box(3.78,.06,.12,oak,[x,.51,z+.14*j]);
      hall.box(3.76,.118,.072,oak,[x,.68+.14*j,z-.09-.02*j]);
    }
    for(const a of [-1.76,0,1.76]){
      hall.box(.1,.52,.46,iron,[x+a,.25,z+.22]);
      hall.box(.067,1.03,.09,iron,[x+a,.66,z-.18]);
      hall.box(.07,.06,.59,brass,[x+a,.84,z+.18]);
      hall.box(.054,.35,.055,iron,[x+a,.69,z+.42]);
    }
    for(let j=0;j<3;j++){
      const px=x+side*(1.15-j*.67);
      const y=j===2?0:.55, pz=z+(j===2?.88:.27);
      const h=rng.range(.32,.62);
      hall.box(.62,h,.32,rng.pick(colors),[px,y+h/2,pz]);
      for(const s of [-1,1]){
        hall.box(.045,h+.01,.327,'#402c25',[px+s*.19,y+h/2,pz]);
        hall.box(.061,.052,.016,brass,[px+s*.19,y+h*.7,pz+.17]);
        hall.box(.023,.09,.024,black,[px+s*.09,y+h+.04,pz]);
      }
      hall.box(.204,.024,.031,black,[px,y+h+.08,pz]);
    }
    // Palms under the glass roof.
    const p = x - side * 1.71;
    hall.cyl(.32,.22,.62,'#9a5028',[p,.31,z+.8],undefined,9);
    hall.cyl(.34,.34,.094,'#c47742',[p,.6,z+.8],undefined,9);
    for(let j=0;j<11;j++){
      const frond = new T.OctahedronGeometry(1);
      const length=rng.range(.85,1.85);
      frond.scale(.115,length/2,.044);
      frond.translate(0,length/2,0);
      hall.add(frond,rng.pick(['#374830','#243d32','#6c682f']),[p,.58,z+.8],[0,j*2.4,rng.range(.08,.77)]);
    }
  }
}

function concourse(group:T.Group) {
  const hall = new Builder(), lights = new Builder();
  group.add(platformWall());
  bookingOffice(hall,group);
  waitingRoom(hall);
  hall.box(47.7,.33,18,'#d09c5f',[0,9.14,0]);
  hall.box(47.7,.1,18,'#8b5535',[0,-.055,0]);
  for(const side of [-1,1]) {
    hall.box(.12,9,18,'#8d5238',[side*23.5,4.48,0]);
    hall.box(.2,1.7,18,'#673122',[side*23.43,.85,0]);
  }
  // The tile grid gives a cue to distance through the glass.
  for(let i=-22;i<=22;i++) hall.box(.035,.015,18,'#55362c',[i,0,0]);
  for(let i=-8;i<9;i++) hall.box(47,.016,.035,'#55362c',[0,0,i]);
  for(const z of [-4.7,4.3]){
    hall.box(47,.22,.18,black,[0,7.04,z]);
    hall.box(47,.24,.18,green,[0,8.79,z]);
    for(let i=-4;i<=4;i++){
      const x=i*5.68;
      hall.cyl(.14,.22,7.07,green,[x,3.54,z],undefined,8);
      for(const y of [.6,4.8,6.58]) hall.cyl(.24,.23,.09,'#c39650',[x,y,z],undefined,8);
      for(const side of [-1,1]) {
        rail(hall,[x,5.9,z],[x+side*1.36,7,z],.104,green);
        rail(hall,[x,7,z],[x+side*2.8,8.74,z],.087,black);
      }
      if(i===4)continue;
      const py=z>0?4.34:3.26,px=x+2.84;
      hall.cyl(.025,.025,7-py,black,[px,(py+7)*.5,z],undefined,5);
      hall.cyl(.14,.48,.26,green,[px,py,z],undefined,12);
      hall.cyl(.5,.5,.07,brass,[px,py-.15,z],undefined,12);
      lights.cyl(.46,.3,.075,'#ffe6ab',[px,py-.216,z],undefined,12,2.66);
      lights.ball(.22,'#ffd17c',[px,py-.24,z],[1,.8,1],8,2.3);
    }
  }
  // Bake the soft gold bounce from the pendants. No additional realtime
  // light slots are occupied, even when looking down the length of the hall.
  const scene = hall.mesh(glow,false);
  const {position,normal,color} = scene.geometry.attributes;
  for (let i=0;i<position.count;i++) {
    const y = position.getY(i), x=position.getX(i);
    const lamplight = .86-.14*Math.cos(x*pi/2.84);
    const k=(.79 + .2*normal.getY(i) + .13*normal.getZ(i)) * lamplight * (.68+Math.min(.5,y*.16));
    color.setXYZ(i,color.getX(i)*k,color.getY(i)*k*.91,color.getZ(i)*k*.76);
  }
  group.add(scene,lights.mesh(glow,false));
}

/** Taller clerestories admit the first daylight. The curved seams run all
 * the way down to the gutter, including the sides visible past the cab. */
function roof(b: Builder, l: Builder) {
  const profile = new T.Shape();
  profile.moveTo(-9.2,0);
  profile.quadraticCurveTo(-6.4,4.85,0,5.1);
  profile.quadraticCurveTo(6.4,4.85,9.2,0);
  profile.closePath();
  b.extrude(profile,47.6,'#315b58',[-23.8,9.02,0],[0,pi/2,0]);
  const seam = new T.Shape();
  seam.moveTo(-9.24,0);
  seam.quadraticCurveTo(-6.4,4.96,0,5.23);
  seam.quadraticCurveTo(6.4,4.96,9.24,0);
  seam.lineTo(8.97,0);
  seam.quadraticCurveTo(6.4,4.76,0,5.02);
  seam.quadraticCurveTo(-6.4,4.76,-8.97,0);
  seam.closePath();
  for(let i=-10;i<=10;i++) b.extrude(seam,.084,copper,[i*2.37,9,0],[0,pi/2,0],0,7);
  b.box(46,.86,2.55,iron,[0,14.37,0]);
  for(const side of [-1,1]) {
    b.box(46.6,.14,1.65,copper,[0,14.95,side*.79],[side*.25,0,0]);
    for(let i=-13;i<=13;i++) l.box(1.51,.38,.06,'#985736',[i*1.68,14.36,side*1.272]);
    b.box(.62,.53,18.45,stone,[side*23.75,8.62,0]);
    b.box(.78,.24,18.72,copper,[side*23.75,9,0]);
    for(const z of [-1,1]){
      b.box(48.4,.38,.58,stone,[0,8.58,z*9.09]);
      b.box(48.65,.18,.78,copper,[0,8.92,z*9.06]);
    }
    // A low, hipped copper roof with a projecting stone parapet.
    b.box(.54,4.16,2.2,stone,[side*5.6,11.31,8.84]);
    b.box(.68,.21,2.3,worn,[side*5.6,9.15,8.87]);
    b.box(.78,.47,2.48,stone,[side*5.6,13.39,8.87]);
    b.box(.72,.13,2.44,brass,[side*5.6,13.68,8.87]);
    b.box(.95,.18,2.63,copper,[side*5.6,13.81,8.87]);
    b.cyl(.104,.29,.68,iron,[side*5.6,14.19,9.38],undefined,8);
    b.ball(.16,brass,[side*5.6,14.59,9.38],1,8);
    b.box(6.38,.25,7.42,copper,[side*3.02,14.1,6.46],[0,0,-side*.26]);
    b.box(3.31,.22,.48,stone,[side*3.88,10.86,9.72]);
    for (let j=0;j<3;j++) {
      b.box(2.68-j*.48,.09,.25,brass,[side*(3.67-j*.2),10.42-j*.24,9.8]);
      b.box(2.68-j*.48,.07,.25,brass,[side*(3.67-j*.2),11.27+j*.24,9.8]);
    }
  }
  const gable = new T.Shape();
  gable.moveTo(-5.92,0);gable.lineTo(5.92,0);gable.lineTo(0,1.65);gable.closePath();
  b.extrude(gable,5.25,'#355454',[0,13.25,4.7]);
  b.box(12,.18,2.7,stone,[0,13.21,8.8]);
  b.box(12.32,.21,2.84,copper,[0,13.4,8.86]);
  for(let j=-10;j<=10;j++) b.box(.21,.26,.47,worn,[.5*j,13.03,9.7]);
  b.box(.27,.22,6.37,iron,[0,14.95,7.08]);
}

/** Central's clock, fanlights and booking hall are on separate depth
 * planes. The glass is clear enough to read the board when passing. */
export function centralStation(plot: Box, clock: T.Material, bricks: T.Material) {
  const group = new T.Group();
  group.name = 'Central Station';
  group.position.set(plot.x,2.17,plot.z);
  group.rotation.y = plot.yaw;
  const b = new Builder(), l = new Builder(), wall = new Builder(), glass = new Builder();
  const amber = '#ffcb7b', dark = '#273539';
  const stoneColors = ['#caa47d','#dcbb92','#cdaa87','#e2c5a3'];
  const rng = new Rng(813);
  const shell = '#ffffff';
  roof(b,l);
  concourse(group);
  wall.box(48,10,.42,shell,[0,4,-8.79]);
  for(const s of [-1,1]){
    wall.box(.45,10,17.85,shell,[s*23.77,4,0]);
    for (const z of [-8.4,-4.2,0,4.2,8.4]){
      b.box(.33,8.67,.57,worn,[s*23.97,4.24,z]);
      b.box(.57,.48,.85,stone,[s*23.99,8.26,z]);
    }
    b.box(.52,1.6,18,worn,[s*23.82,-.2,0]);
  }
  // The entrance projects over the pavement at the cornice. Keep the boot
  // scraper and the double doors behind the shelter's breakable rear pane.
  wall.box(12.15,5.4,2.85,shell,[0,10.51,8.16]);
  const arch = (x:number, width:number, half:number, sill:number, spring:number, z:number, door=false) => {
    const rim=half+.12, rise=spring-sill;
    const face = new T.Shape();
    face.moveTo(-width/2,-.87); face.lineTo(-half,-.87);
    face.lineTo(-half,spring);
    face.absarc(0,spring,half,pi,0,true);
    face.lineTo(half,-.87); face.lineTo(width/2,-.87);
    face.lineTo(width/2,8.66); face.lineTo(-width/2,8.66); face.closePath();
    wall.extrude(face,.61,shell,[x,0,z-.61],undefined,0,12);
    if(!door) {
      wall.box(half*2,sill+.86,.61,shell,[x,sill/2-.43,z-.305]);
      b.box(half*2+.75,.18,.88,stone,[x,sill,z-.15]);
      b.box(half*2+.45,.13,.74,worn,[x,sill-.15,z-.15]);
    }
    const pane = new T.Shape();
    pane.moveTo(-half,0); pane.lineTo(half,0);
    pane.lineTo(half,rise);pane.absarc(0,rise,half,0,pi,false);
    pane.closePath();
    glass.add(new T.ShapeGeometry(pane,12),'#accad7',[x,sill,z-.29]);
    // Stepped stone voussoirs, each individually cut with a slight joint.
    const count = half<1?9:15;
    for(let i=0;i<count;i++){
      const key = i===(count-1)/2, theta = pi/count;
      const a = (i+.024)*theta, end=(i+.976)*theta;
      const ring = new T.Shape();
      const r=half+(key?.34:.23);
      ring.absarc(0,0,r,a,end,false);
      ring.absarc(0,0,half-.02,end,a,true);ring.closePath();
      b.extrude(ring,key?.41:.27,key?stone:rng.pick(stoneColors),[x,spring,z-.111],undefined,0,2);
    }
    b.torus(half-.036,.061,iron,[x,spring,z-.246],undefined,pi);
    b.torus(half*.45,.042,brass,[x,spring,z-.225],undefined,pi);
    for (let i=-3;i<=3;i++) {
      const a=i*pi/8;
      const rad = (r:number):[number,number,number]=>[x+Math.sin(a)*r,spring+Math.cos(a)*r,z-.234];
      rail(b,rad(i%2===0?0:half*.45),rad(half-.016),i%2===0?.067:.047,iron);
    }
    b.box(half*2,.15,.19,iron,[x,spring,z-.215]);
    l.box(half*2-.18,.025,.026,'#c28242',[x,spring-.026,z-.112]);
    for(const s of [-1,1]){
      b.box(.22,rise,.32,stone,[x+s*rim,sill+rise*.5,z-.09]);
      b.box(.36,.21,.42,stone,[x+s*rim,spring,z+.026]);
      b.box(.138,rise,.31,iron,[x+s*(half-.049),sill+rise*.5,z-.23]);
    }
    const bar = door?2.62:sill+.53*rise;
    b.box(half*2,.111,.14,iron,[x,bar,z-.186]);
    const cols = half<1?2:4;
    for(let i=1;i<cols;i++) {
      const lx=x-half+i*2*half/cols;
      b.box(.08,rise,.129,iron,[lx,sill+.5*rise,z-.19]);
      b.box(.023,rise,.027,'#846539',[lx,sill+.5*rise,z-.122]);
    }
    for(let i=0;i<cols;i++){
      const h=spring-bar;
      b.box(.042,h,.057,dark,[x-half+(i+.5)*2*half/cols,bar+h/2,z-.226]);
    }
    if(!door){
      for (let i=0;i<3;i++){
        const y = bar+(spring-bar)*(.73+i*.085);
        b.box(half*2,.036,.078,i===1?brass:iron,[x,y,z-.188]);
      }
      return;
    }
    for(let i=0;i<cols;i++){
      const span = half*2/cols;
      const pos=x-half+span*(i+.5), handle=pos+(i%2?-.5:.5)*(span-.29);
      b.box(span-.035,.68,.15,green,[pos,.34,z-.18]);
      b.box(span-.154,.48,.058,'#b18b55',[pos,.34,z-.086]);
      b.box(span-.202,.43,.066,iron,[pos,.34,z-.077]);
      b.box(span-.046,.087,.15,brass,[pos,.73,z-.18]);
      b.box(.047,.54,.068,brass,[handle,1.13,z-.048]);
      for(const y of [.88,1.38]) b.box(.081,.081,.1,worn,[handle,y,z-.091]);
      b.box(.105,2.65,.176,iron,[pos-span*.5,.5*2.65,z-.178]);
      b.box(span-.06,.073,.08,brass,[pos,2.46,z-.133]);
    }
  };
  arch(0,6.64,2.34,.015,4.45,9.56,true);
  for(const s of [-1,1]) {
    arch(s*4.68,2.72,.825,.015,3.99,9.56,true);
    wall.box(.33,9.32,1.06,shell,[s*5.98,3.93,8.91]);
    for(const x of archBays) arch(s*x,5.66,1.77,1.08,5.05,9);
    wall.box(.9,9.4,.64,shell,[s*23.55,3.96,8.68]);
    wall.box(.24,9.4,.64,shell,[s*6.09,3.96,8.68]);
    b.box(17.94,1.44,.77,worn,[s*15.03,-.11,8.71]);
    b.box(18,.12,.87,stone,[s*15.03,.68,8.72]);
    b.box(18,.24,.59,iron,[s*15.05,8.25,9.02]);
    l.box(17.94,.041,.065,'#b27945',[s*15.03,8.11,9.22]);
    for(let i=0;i<=3;i++){
      const x=s*(6.28+i*5.66);
      b.box(.63,8.48,.52,stone,[x,4.17,9.08]);
      b.box(.44,6.63,.14,worn,[x,4.37,9.37]);
      b.box(.27,6.44,.087,'#caa582',[x,4.34,9.43]);
      for(const y of [1.13,5.08,7.45,7.57,8.17]) b.box(.78,.105,.79,stone,[x,y,9.18]);
      b.box(.94,.51,.79,iron,[x,.25,9.18]);
      b.box(.85,.52,.78,copper,[x,.8,9.18]);
      b.box(.87,.054,.8,brass,[x,.99,9.18]);
      b.box(.87,.39,.78,worn,[x,7.87,9.18]);
      if(i===3)continue;
      for(let j=-3;j<=3;j++){
        b.box(.16,.18,.33,worn,[x+s*(2.83+j*.58),8.06,9.12]);
      }
    }
    for (const x of [s*5.82,s*2.96]){
      b.box(.39,7.28,.44,stone,[x,3.51,9.7]);
      b.box(.14,6.33,.09,worn,[x,3.57,9.93]);
      b.box(.61,.95,.67,iron,[x,.41,9.72]);
      b.box(.54,.09,.69,brass,[x,.9,9.72]);
      b.box(.57,.3,.71,worn,[x,6.81,9.68]);
      b.box(.65,.13,.83,stone,[x,7,9.68]);
      // Leaded porch lanterns on projecting brass brackets.
      b.box(.29,.84,.15,iron,[x,4.31,10.04]);
      b.box(.087,.096,.47,brass,[x,4.66,10.29]);
      b.cyl(.134,.295,.19,copper,[x,4.61,10.45],undefined,6);
      b.cyl(.29,.18,.127,iron,[x,3.84,10.45],undefined,6);
      l.cyl(.225,.18,.65,amber,[x,4.21,10.45],undefined,6,2.3);
      for(let i=0;i<6;i++) {
        const a = pi*i/3;
        b.box(.028,.68,.028,dark,[x+.209*Math.cos(a),4.21,10.45+.209*Math.sin(a)]);
      }
      b.ball(.085,brass,[x,3.74,10.45],1,7);
      b.box(.295,.295,.092,copper,[x,5.73,9.97],[0,0,.785]);
      b.ball(.078,brass,[x,5.73,10.04],[1,1,.49],7);
    }
  }
  b.box(12.35,1.37,.48,iron,[0,7.79,9.92]);
  for (const s of [-1,1]) {
    b.box(12.53,.13,.82,copper,[0,7.79+s*.74,9.84]);
    b.box(12.46,.039,.061,brass,[0,7.79+s*.646,10.17]);
    b.box(.23,1.27,.21,stone,[s*5.83,7.79,10.11]);
    b.box(12.43,.24,.57,stone,[0,8.67,9.79]);
  }
  b.cyl(1.96,1.96,.4,stone,[0,10.76,9.68],[pi/2,0,0],40);
  b.cyl(1.82,1.84,.25,iron,[0,10.76,9.95],[pi/2,0,0],40);
  b.add(new T.TorusGeometry(1.595,.094,8,48),brass,[0,10.76,10.076]);
  const dial=new T.Mesh(new T.CircleGeometry(1.57,56),clock);
  dial.position.set(0,10.76,10.09);
  group.add(stationBoard(),dial);
  // Frost along the lower pane, cooler and more reflective at grazing angles.
  const glassMat = new T.MeshStandardMaterial({color:'#85aaba',transparent:true,opacity:.26,roughness:.25,depthWrite:false});
  glassMat.onBeforeCompile = shader => {
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      diffuseColor.a = .098 + .36*pow(1.-facing,2.);
      outgoingLight += vec3(.027,.063,.088);
      #include <opaque_fragment>
    `);
  };
  group.add(masonry(wall,bricks),b.mesh(matte),l.mesh(glow,false),glass.mesh(glassMat,false));
  return group;
}
