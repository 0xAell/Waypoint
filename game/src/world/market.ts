import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Builder, canvasTexture, glow } from '../core/builder';
import { Rng } from '../core/math';
import type { Box } from './colliders';
import { amberBounce, grain, nearby, rail, wash, type Point } from './craft';
import { leanLoaf, scales, scoring, stemHead, textiles } from './marketWares';

const oak = '#875534';
const beam = '#583d2d';
const cream = '#ebdaac';
const cloth = ['#b44738', '#b57826', '#387365', '#385b78', '#904961', '#bd6437'];
const brass = '#d39a56';
const pi = Math.PI;
export const stall = (i: number) => -15.5 + i * 6.2;
const base = 1.72, y = .39;
export const cobbles = base + y, platform = .164;

/** Damp setts, with the painted falloff of the stall lamps on the cobbles. */
function square() {
  const map = canvasTexture(1024, 448, (g, w, h) => {
    const rng = new Rng(348);
    g.fillStyle = '#514947';
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 40; j++) for (let i = -1; i < 57; i++) {
      const c = rng.pick(['#79746c', '#827c70', '#716c64', '#918374', '#79776c', '#896f63']);
      const x = i * 18 + (j % 2 ? 9 : 0), z = j * 11.2;
      g.fillStyle = c;
      g.fillRect(x, z, 17.2, 10.5);
      g.fillStyle = '#ffedd738';
      g.fillRect(x, z + .4, 17, 1);
    }
    for (let i = 0; i < 6; i++) for (const row of [0, 1]) {
      const x = (stall(i) / 38.4 + .5) * w, z = h * (.5 + (3.5 - row * 7.4) / 16.31);
      wash(g, x, z + 33, 106, 72, '#ffc26992');
      wash(g, x, z, 81, 49, '#100d18ea');
      g.fillStyle = '#21151455';
      g.fillRect(x - 53, z - 21, 106, 42);
    }
    grain(g, 11, 3583);
  });
  const plane = new T.Mesh(new T.PlaneGeometry(38.4, 16.31), amberBounce(.106, map));
  plane.rotation.x = -pi / 2;
  plane.position.set(0, y, .5);
  plane.receiveShadow = true;
  return plane;
}

function signs() {
  const boards = ['ORCHARD', 'BREAD', 'PRESERVES', 'FLOWERS', 'APPLES', 'PUMPKINS', 'OLD MARKET'];
  const map = canvasTexture(768, 7 * 148, (g, w) => {
    boards.forEach((title, j) => {
      g.save();
      g.translate(0, j * 148);
      g.fillStyle = j === 6 ? '#2e4c45' : '#263336';
      g.fillRect(0, 0, w, 148);
      g.strokeStyle = '#dfb477';
      g.lineWidth = 3;
      g.strokeRect(10, 8, w - 20, 132);
      g.fillStyle = '#f7daa5';
      g.letterSpacing = '7px';
      g.textAlign = 'center';
      g.font = '700 110px "Barlow Condensed"';
      g.fillText(title, w * .5, 111, w - 185);
      for (const x of [52, w - 52]) {
        g.save();
        g.translate(x, 74);
        g.rotate(pi / 4);
        g.fillRect(-11, -11, 22, 22);
        g.restore();
      }
      g.restore();
    });
    grain(g, 8, 55);
  });
  const panels = boards.map((_, j) => {
    const large = j === 6;
    const board = new T.PlaneGeometry(large ? 5.5 : 1.73, large ? .916 : .398);
    board.translate(large ? 0 : stall(j), y + (large ? 4.575 : .637), large ? 6.351 : 4.954);
    const uv = board.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, (6 - j + .01 + uv.getY(i) * .98) / 7);
    return board;
  });
  const material = new T.MeshBasicMaterial({ map });
  material.color.setScalar(.73);
  const board = new T.Mesh(mergeGeometries(panels), material);
  panels.forEach(p => p.dispose());
  return board;
}

function frame(b: Builder, x: number, z: number, color: string, open: boolean) {
  const awning = new Builder();
  awning.box(4, .829, 1.52, oak, [0, .42, 0]);
  awning.box(4.18, .092, 1.7, '#c0935d', [0, .863, 0]);
  awning.box(4.14, .074, .096, beam, [0, .144, .787]);
  for (const side of [-1, 1]) {
    const post = side * 2.029;
    for (const sign of [-1, 1]) {
      awning.box(.093, 2.526, .093, beam, [post, 1.262, sign * .927]);
      rail(awning, [post, 2.49, sign * 1.21], [post, 3.012, 0], .093, beam);
    }
    awning.box(4.26, .076, .104, beam, [0, 2.404, side * .929]);
  }
  awning.box(4.765, .117, .106, beam, [0, 3.007, 0]);
  for (let k = 0; k < 7; k++) {
    const c = k % 2 ? cream : color;
    const dx = (k - 3) * .674;
    for (const sign of [-1, 1]) awning.box(.675, .05, 1.448, c, [dx, 2.81, sign * .65], [sign * .403, 0, 0]);
    awning.box(.675, .201, .043, c, [dx, 2.431, 1.301]);
  }
  if (!open) {
    awning.box(3.957, 1.54, .054, color, [0, 1.674, .89]);
    awning.box(3.966, .084, .074, cream, [0, .981, .921]);
    for (let i = -2; i < 3; i++) awning.box(.042, 1.51, .026, beam, [i * .814, 1.69, .924]);
  }
  b.merge(awning, [x, y, z]);
}

function counter(b: Builder, i: number) {
  const counter = new Builder();
  for (let j = 0; j < 13; j++) counter.box(.288, .725, .031, j % 3 ? '#895d3a' : '#905f39', [(j - 6) * .298, .439, .779]);
  for (const x of [-1.919, -.956, .956, 1.919]) counter.box(.081, .844, .044, beam, [x, .443, .817]);
  for (const x of [-2.03, 2.03]) {
    counter.box(.113, .172, .113, brass, [x, .256, .927]);
    rail(counter, [x, 2.078, .925], [x * .802, 2.394, .925], .062, oak);
  }
  counter.box(1.848, .481, .114, beam, [0, .636, .866]);
  counter.box(1.764, .42, .042, brass, [0, .636, .927]);
  const shelf=1.248;
  counter.box(4.12,.063,.479,oak,[0,shelf-.0315,-.741]);
  counter.box(4.11,.017,.037,brass,[0,shelf-.024,-.49]);
  for(const dx of [-1.83,-.62,.62,1.83])counter.box(.074,.277,.212,beam,[dx,1.047,-.7]);
  if(i===0 || i===4)scales(counter,i ? -1.356 : .834,shelf,-.719,i?.372:-.317);
  if(i===1) {
    // Small stacks of paper bags and twine leave the middle of the counter
    // open for the baker's hands.
    for (let j=0;j<4;j++) {
      counter.box(.463,.029,.335,j%2?'#dfb983':'#b9834b',[1.312,shelf+.0145+.029*j,-.701],[0,.043*j,0]);
    }
    counter.cyl(.055,.057,.23,beam,[1.763,shelf+.115,-.677],undefined,8);
    counter.cyl(.087,.083,.176,cream,[1.763,shelf+.117,-.677],undefined,9);
    for(const dx of [-1.758,-1.492,-1.237]){
      counter.box(.197,.394,.166,'#c8995c',[dx,shelf+.197,-.685]);
      counter.box(.216,.067,.043,cream,[dx,shelf+.399,-.681]);
      counter.box(.091,.113,.018,'#ead6a9',[dx,shelf+.226,-.596]);
      counter.box(.066,.018,.008,oak,[dx,shelf+.243,-.582]);
    }
  }
  for (const x of [-1.29, 0, 1.29]) {
    counter.box(1.187, .119, .933, beam, [x, .959, .17]);
    for (const dz of [-.456, .456]) counter.box(1.2, .164, .049, '#c58b50', [x, 1.04, .17 + dz]);
    for (const dx of [-.56, .56]) counter.box(.066, .19, .88, '#b6824d', [x + dx, 1.051, .171]);
    if(i===1) {
      // An ash dowel supports each leaning row above the lower tray.
      for(const dx of [-.538,.538])counter.box(.039,.317,.044,oak,[x+dx,1.207,-.033]);
      counter.cyl(.024,.024,1.129,oak,[x,1.362,-.033],[0,0,pi/2],7);
    }
  }
  // Low timber duckboards behind the two occupied counters.
  if(i===1 || i===4) {
    counter.box(3.547,platform-.03,.906,beam,[0,(platform-.03)/2,-1.461]);
    for (let k=0;k<4;k++) counter.box(3.571,.03,.222,k%2?oak:'#97643f',[0,platform-.015,-1.804+.227*k]);
  }
  b.merge(counter, [stall(i), y, 4]);
}

interface Stock { scale: number; value: number; x: number; z: number }
function goods(b: Builder, i: number, stock: Stock[], rear: boolean) {
  const fruit = ['#b4432d', '#e6b454', '#9eab52'];
  const bouquet = ['#d2606b', '#f6c452', '#d4cce0'];
  const bottles = ['#bd5339', '#a88b3b', '#785552'];
  const flower=!rear && i===3 ? stemHead() : undefined;
  const crust=!rear && i===1 ? scoring() : undefined;
  for (let tray = 0; tray < 3; tray++) {
    const cx = stall(i) + (tray - 1) * 1.29;
    const cz = rear ? -3.4 : 4.18;
    if (rear) {
      textiles(b,cx,y+.909,cz,tray,i);
      continue;
    }
    if (i === 3) {
      b.lathe([[.189,0],[.204,.027],[.198,.048],[.263,.428],[.276,.438],
        [.278,.466],[.257,.466],[.248,.419],[.231,.394]],
        '#707c76',[cx,y+1.018,cz],undefined,10);
      b.cyl(.253,.251,.013,'#303e33',[cx,y+1.422,cz],undefined,10);
    }
    for (const [k, item] of stock.entries()) {
      const x = cx + (k % 3 - 1) * .294 + item.x;
      const z = cz + (Math.floor(k / 3) - 1) * .24 + item.z;
      const color = fruit[(tray + i) % 3];
      if (crust) {
        if (k > 4) break;
        const dx = cx + (k - 2) * .193;
        const a = -.737+.051*Math.cos(tray*1.613+9*item.value+2*k);
        const turn = .164*Math.sin(tray*2.47+k*2.23);
        leanLoaf(b,crust,dx,y+1.019,cz,a,turn,(k+tray)%2===0);
      } else if (i === 2) {
        const height = .254 + .078 * item.value;
        b.cyl(.098, .106, height, bottles[tray], [x, y + 1.016 + height / 2, z], undefined, 6);
        b.cyl(.09, .094, .044, brass, [x, y + 1.032 + height, z], undefined, 6);
        b.box(.124, .088, .018, '#f7d399', [x, y + 1.171, z + .083]);
      } else if (flower) {
        const height = y + 1.723 + item.value * .293;
        rail(b, [cx, y + 1.391, cz], [x, height, z], .022, '#6b814a');
        const hue=new T.Color(bouquet[tray]).lerp(new T.Color('#f68f61'),.116*(k%3));
        b.add(flower.clone(),hue,[x,height,z],[(z-cz)*1.74+.142,k,-(x-cx)*1.61],.093+.022*item.value);
        const h=.154/(height-y-1.391);
        b.add(new T.OctahedronGeometry(.118), '#6c8c53', [x+h*(cx-x), height - .154, z+h*(cz-z)], [.31, k, .43], [1.17, .49, .62]);
      } else if(i === 5) {
        if(k%2) continue;
        const r = item.scale*1.25, h = y+1.019+r*.789;
        const g = new T.LatheGeometry([[0,-.79],[.696,-.724],[1,0],[.876,.61],[.481,.76],[0,.483]].map(([x,y])=>new T.Vector2(x*r,y*r)),16);
        const p=g.attributes.position;
        for(let j=0;j<p.count;j++) if(Math.floor(j/6)%2) p.setXYZ(j,p.getX(j)*.877,p.getY(j),p.getZ(j)*.877);
        g.computeVertexNormals();
        b.add(g,k%4?'#e87230':'#eca340',[x,h,z],[0,item.value,0]);
        b.box(.045,.099,.048,'#7c7134',[x,h+r*.858,z],[.22,.31,.26]);
      } else {
        const r = .096 + item.value*.017;
        const h = y+1.019+r*.808;
        b.lathe([[0,-.707*r],[r*.736,-.81*r],[r,.132*r],[r*.772,r*.787],[r*.348,r*.904],[0,r*.682]],
          color,[x,h,z],[item.x,0,item.z],7);
        b.box(.013,.06,.016,'#5f4928',[x+.004,h+r*.904,z],[.08,0,-.2]);
        if(k%2===0) b.add(new T.OctahedronGeometry(.036),'#6d8b45',[x+.032,h+r*1.029,z],[.12,0,.425],[1.08,.25,.489]);
      }
    }
  }
  flower?.dispose();
  crust?.dispose();
}

/** Beyond the square retain the counter line and colours of the goods.
 * Individual petals, paper labels and fruit stems are subpixel there. */
function outline(b:Builder, i:number, rear:boolean) {
  const x=stall(i);
  if (!rear) {
    b.box(1.82,.457,.135,beam,[x,y+.636,4.867]);
    b.box(4.12,.066,.48,oak,[x,y+1.216,3.259]);
  }
  for (let k=0;k<3;k++) {
    const cx=x+(k-1)*1.29;
    if (rear) {
      b.box(.992,.347,.65,cloth[(i+k)%6],[cx,y+1.082,-3.4]);
      continue;
    }
    b.box(1.19,.222,.899,'#99562b',[cx,y+1.019,4.171]);
    if(i===3) {
      b.cyl(.298,.186,.684,'#607550',[cx,y+1.343,4.173],undefined,6);
      for(let n=0;n<5;n++) b.add(new T.IcosahedronGeometry(.155),['#cd5361','#f5c554','#e4daeb'][k],
        [cx+.245*Math.sin(n*2.38),y+1.854+.129*Math.cos(n*4.89),4.177+.208*Math.cos(n*2.38)]);
    } else if(i===1) {
      for(let n=-2;n<=2;n++)b.cyl(.065,.079,.57,'#e39a3e',[cx+n*.193,y+1.312,4.185],[-.728,0,0],5);
    } else {
      const c=i===2 ? '#bc683f' : i===5 ? '#ed8536' : ['#c6452e','#e5b834','#9baf53'][(i+k)%3];
      for(let n=-1;n<=1;n++)b.add(new T.IcosahedronGeometry(.169),c,
        [cx+n*.322,y+1.139,4.18],undefined,[1,i===2 ? 1.37 : .718,1.77]);
    }
  }
}

function garland(b: Builder, lamps: Builder) {
  const iron = '#45504b';
  for (const x of [-18, -9, -2.636, 2.636, 9, 18]) {
    const h = Math.abs(x) < 3 ? 5.12 : 4.31;
    b.cyl(.056, .084, h, iron, [x, y + h / 2, 6.2], undefined, 6);
    b.cyl(.13, .165, .562, beam, [x, y + .28, 6.2], undefined, 6);
    b.add(new T.IcosahedronGeometry(.107), brass, [x, y + h, 6.2]);
  }
  b.box(5.672, 1.072, .145, brass, [0, y + 4.572, 6.2]);
  b.box(5.589, 1, .088, beam, [0, y + 4.572, 6.3]);
  const spans = [-18, -9, -2.636, 2.636, 9, 18];
  for (let j = 0; j < 5; j++) {
    const n = j === 2 ? 6 : 9;
    const anchor = (k: number): Point => {
      const u = k / n;
      const h = (j === 2 ? 4.037 : 4.268) - Math.sin(u * pi) * (j === 2 ? .326 : .485);
      return [spans[j] + u * (spans[j + 1] - spans[j]), y + h, 6.22];
    };
    for (let k = 0; k < n; k++) {
      const a = anchor(k);
      rail(b, a, anchor(k + 1), .027, '#312d2c');
      const center = a[1] - .156;
      b.box(.073, .117, .073, beam, [a[0], center + .093, a[2]]);
      const hue = ['#ffca73', '#f2aa64', '#f9d797', '#a1dbbc'][k % 4];
      lamps.add(new T.IcosahedronGeometry(.087), hue, [a[0], center, a[2]], undefined, [1, 1.15, 1], 2.82);
    }
  }
}

export function oldMarket(plot: Box, rng: Rng) {
  const place = new T.Group();
  place.position.set(plot.x, base, plot.z);
  place.rotation.y = plot.yaw;
  const main = new Builder(), small = new Builder(), lights = new Builder(), distant=new Builder();
  main.box(38.4, .524, 16.31, '#68605a', [0, y - .281, .5]);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) {
    const x = stall(i), z = 4 - r * 7.4;
    const open = r === 0 || i % 2 === 0;
    const supply = Array.from({ length: 9 }, () => ({
      scale: rng.range(.106, .143), value: rng.next(), x: rng.range(-.028, .028), z: rng.range(-.03, .03),
    }));
    frame(main, x, z, cloth[(i + r * 3) % cloth.length], open);
    if (!open) continue;
    for (const side of [-1, 1]) {
      const h = y + 2.334;
      const px = x + side * 1.04;
      main.box(.036, .538, .036, '#263433', [px, h + .312, z + .328]);
      main.cyl(.071, .164, .15, brass, [px, h + .118, z + .328], undefined, 8);
      lights.add(new T.IcosahedronGeometry(.117), '#ffd684', [px, h, z + .328], undefined, [1, 1.23, 1], 2.875);
    }
    if (!r) counter(small, i);
    goods(small, i, supply, !!r);
    outline(distant,i,!!r);
  }
  // The side alleys hold returned crates and empty flour sacks.
  for (const side of [-1, 1]) {
    const x = 18.22 * side;
    main.box(.24, .27, 16.31, '#867969', [side * 19.09, .281, .5]);
    for (let k = 0; k < 4; k++) {
      const z = 1.17 + k * .55;
      const h = y + (k === 3 ? .484 : 0);
      const center = k === 3 ? z - 1.1 : z;
      const crate = new Builder();
      crate.box(.78, .47, .487, '#523b2b', [0, .245, 0]);
      for (const dy of [.11, .25, .39]) crate.box(.805, .108, .511, '#ad8053', [0, dy, 0]);
      for (const dx of [-.327, .327]) crate.box(.087, .484, .553, '#986742', [dx, .241, 0]);
      small.merge(crate, [x, h, center], side * .083 * k);
    }
    small.add(new T.DodecahedronGeometry(.354), '#bfb391', [x, y + .273, 3.234], [.235, .142, .064], [1, 1.463, .972]);
    small.cyl(.114, .056, .124, '#aa915e', [x, y + .756, 3.357], undefined, 6);
  }
  garland(main, lights);
  const material=amberBounce(.325), produce=new T.LOD();
  const wares=small.mesh(material,false), shapes=distant.mesh(material,false);
  produce.name='Old Market produce';
  wares.receiveShadow=shapes.receiveShadow=true;
  produce.addLevel(wares,0);
  produce.addLevel(shapes,58,.092);
  place.add(square(), main.mesh(amberBounce(.127)), lights.mesh(glow, false), nearby(117, produce, signs()));
  return place;
}
