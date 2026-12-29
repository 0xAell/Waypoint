import { Rng } from '../core/math';
import { canvasTexture } from '../core/builder';
import { grain, wash } from './craft';

const SHOPS: [string, string, string][] = [
  ['GRIMM BROS. BOOKS', '#22443c', '#f3e3b8'],
  ['STILTSKIN GOLD EXCHANGE', '#3a2a12', '#ffd166'],
  ['LOCH & NESS FISH BAR', '#1c3c57', '#d9f1ff'],
  ['THREE BEARS PORRIDGE', '#6b3a1e', '#ffe2b0'],
  ['EVIL EYE OPTICIANS', '#1f2f6b', '#e8f0ff'],
  ['GOLEM & SONS POTTERY', '#5a4636', '#f1dcc0'],
  ['ICARUS TANNING', '#c2562c', '#fff1cf'],
  ['MEDUSA HAIR STUDIO', '#2e5b3a', '#e8ffd9'],
  ['ANANSI WEB DESIGN', '#2b2230', '#ffb45c'],
  ['BREMEN MUSIC', '#6c2231', '#ffdfc4'],
  ['TROLL BRIDGE LOANS', '#38424a', '#cfe3d2'],
  ['THE POISONED APPLE', '#24301f', '#ff6a55'],
  ['WEREWOLF WALKING CO.', '#35313f', '#dfe6ff'],
  ['BIFROST PAINTS', '#3e2947', '#f2dac4'],
  ['NEVERLAND TRAVEL', '#17534f', '#fff3c4'],
  ['24H KRAKEN CALAMARI', '#401d3d', '#ffc2d6'],
  ['THE STATIONERY CUPBOARD', '#214656', '#e9d9b2'],
  ['NIGHT FERRY TEA ROOM', '#874036', '#ffda98'],
  ['THE LATE LOAF', '#654631', '#ffe5b3'],
  ['NORTH QUAY FLOWERS', '#2e5050', '#e5cdaf'],
];

/** Paint the diffuse and light layers with the same seeded window layout.
 * Warm pools highlight shelving while the glass keeps the cool night sky. */
function display(g: CanvasRenderingContext2D, x: number, y: number, index: number, warm: string, light: boolean, awake: boolean) {
  const random = new Rng(2013 * (index + 1) + x);
  const colors = ['#7f3835', '#676949', '#996432', '#30495b', '#5e3833', '#633850', '#d0ab72'];
  const ink = '#211e20';
  g.save();
  g.translate(x, y);
  g.beginPath();
  g.rect(0, 0, 180, 176);
  g.clip();
  const shade = g.createLinearGradient(0, 0, 0, 176);
  shade.addColorStop(0, light ? '#3b271c' : '#2c3740');
  shade.addColorStop(.35, light ? warm : '#484447');
  shade.addColorStop(1, light ? '#753d1c' : '#141c25');
  g.fillStyle = shade;
  g.fillRect(0, 0, 180, 176);
  for (const u of [37, 135]) {
    g.fillStyle = ink;
    g.fillRect(u, 0, 2, 22);
    g.beginPath();
    g.moveTo(u - 1, 14);
    g.lineTo(u - 14, 29);
    g.lineTo(u + 15, 29);
    g.lineTo(u + 4, 14);
    g.fill();
    g.fillStyle = light ? '#fff9cf' : '#d4a75f';
    g.fillRect(u - 12, 29, 25, 4);
    const pool = g.createRadialGradient(u, 35, 2, u, 39, 55);
    pool.addColorStop(0, light ? '#ffefbca8' : '#f4c47841');
    pool.addColorStop(1, '#ffc76f00');
    g.fillStyle = pool;
    g.fillRect(u - 57, 31, 114, 69);
  }

  const books = [0,8,9,16].includes(index);
  const shelves = books ? [81, 127, 174] : [110, 175];
  for (const floor of shelves) {
    g.fillStyle = '#352825';
    g.fillRect(0, floor, 180, 6);
    g.fillStyle = '#16131ba0';
    g.fillRect(0, floor + 4, 180, 7);
    for (let px = 5; px < 171;) {
      let w = random.range(5, 11);
      const h = random.range(17, 38);
      g.fillStyle = random.pick(colors);
      if (books) {
        g.fillRect(px, floor - h, w, h);
        g.fillStyle = '#e0b879';
        g.fillRect(px + .8, floor - h + 6, w - 2, 1.7);
        g.fillRect(px + .8, floor - 5, w - 2, 1);
      } else if (index === 5 || index === 7 || index === 11) {
        w = random.range(15, 25);
        g.beginPath();
        g.ellipse(px + w / 2, floor - h * .36, w / 2, h * .39, 0, 0, 7);
        g.fill();
        g.fillRect(px + w * .34, floor - h, w * .32, h * .4);
        g.fillStyle = '#ffdcb380';
        g.fillRect(px + w * .2, floor - h * .38, w * .6, 1.6);
      } else {
        w = random.range(20, 38);
        g.fillRect(px, floor - h * .77, w, h * .77);
        g.fillStyle = '#d6b986';
        g.fillRect(px + 3, floor - h * .62, w - 6, h * .4);
        g.fillStyle = '#2d2a26';
        g.fillRect(px + 7, floor - h * .46, w - 14, 1.5);
      }
      px += w + (books ? random.range(.5, 2) : random.range(4, 12));
    }
  }
  // A different centrepiece in each trade's two displays.
  if ([3,11,15,17,18].includes(index)) {
    g.fillStyle='#724127';g.fillRect(6,92,168,74);
    for (let row=0;row<3;row++){
      const y=101+row*24;
      for (let i=0;i<5;i++){
        const cx=19+i*34;
        g.fillStyle=index===11 ? random.pick(['#b93b2b','#bc6d29','#778037']) : random.pick(['#d49246','#e9ac5e','#c7873e']);
        g.beginPath();g.ellipse(cx,y,14,8,0,0,7);g.fill();
        g.strokeStyle='#fde29b';g.lineWidth=1.6;
        for (const x of [-6,0,6]){
          g.beginPath();g.moveTo(cx+x-2,y);g.lineTo(cx+x+2,y-4);g.stroke();
        }
      }
      g.fillStyle='#422920';g.fillRect(4,y+7,172,6);
      g.fillStyle='#bb8b58';g.fillRect(4,y+7,172,1);
    }
  } else if ([4,10,12,14].includes(index)){
    g.fillStyle='#28545b';g.fillRect(54,63,72,69);
    g.strokeStyle='#ffcf8a';g.lineWidth=3;g.strokeRect(56,65,68,65);
    if(index===4){
      g.beginPath();g.arc(77,97,11,0,7);g.stroke();
      g.beginPath();g.arc(103,97,11,0,7);g.stroke();
      g.beginPath();g.moveTo(88,96);g.lineTo(92,96);g.stroke();
    }else{
      g.fillStyle='#ffd895';g.beginPath();g.arc(92,83,12,0,7);g.fill();
      g.fillStyle='#589291';g.beginPath();g.moveTo(61,111);g.lineTo(78,84);g.lineTo(91,97);g.lineTo(106,82);g.lineTo(119,111);g.fill();
      g.fillStyle='#f9c37d';g.fillRect(62,116,55,4);
    }
  } else if(index===19) {
    for(let j=0;j<7;j++){
      const u=random.range(11,163),y=random.range(82,128);
      for(let i=0;i<14;i++) {
        const fx=u+random.range(-19,19),fy=y+random.range(-14,14);
        g.strokeStyle='#4b5832';g.lineWidth=2.3;
        g.beginPath();g.moveTo(u,166);g.lineTo(fx,fy);g.stroke();
        g.fillStyle=random.pick(['#7e9564','#e89842','#f5cb85','#af4e42','#f19070']);
        g.beginPath();g.arc(fx,fy,random.range(3,8),0,7);g.fill();
      }
      g.fillStyle='#466774';g.fillRect(u-10,139,20,28);
      g.fillStyle='#294044';g.fillRect(u-11,138,22,4);
    }
  }
  if (!awake) {
    g.fillStyle = light ? '#071724ea' : '#182c38b8';
    g.fillRect(0, 0, 180, 176);
    g.fillStyle = light ? '#141f2291' : '#4e687191';
    for (let k = 0; k < 175; k += 7) g.fillRect(0, k, 180, 2);
  }
  const glint = g.createLinearGradient(0, 0, 180, 72);
  glint.addColorStop(0, '#141a29cf');
  glint.addColorStop(.24, '#446a9033');
  glint.addColorStop(.27, '#b8d3ed36');
  glint.addColorStop(.52, '#e9d7bc08');
  glint.addColorStop(1, '#1a314e9a');
  g.fillStyle = glint;
  g.fillRect(0, 0, 180, 176);
  g.fillStyle = '#1b2525';
  g.fillRect(0, 40, 180, 4);
  for (const k of [0, 44, 89, 133, 177]) g.fillRect(k, 0, 3.7, k === 89 ? 176 : 44);
  g.fillStyle='#ffaa7757';
  for(const u of [18,65,111,157]){
    g.beginPath();g.moveTo(u,9);g.lineTo(u+9,22);g.lineTo(u,33);g.lineTo(u-9,22);g.fill();
  }
  g.restore();
}

export const SHOP_COUNT = SHOPS.length;
export const SHOP_ROWS = (SHOP_COUNT + 4) / 4;
export const closed = (i: number) => [1,4,6,8,10,12,13,14,16].includes(i);

/** A row of quieter backs and side entrances gives a visual rest on the
 * cross streets. The bay containing the mail slot is also used on towers. */
function sideDoor(g:CanvasRenderingContext2D, i:number, light:boolean){
  const stone = ['#926556','#a39781','#776e65','#947e6d'][i];
  g.fillStyle=light?'#000':stone;
  g.fillRect(0,0,512,320);
  const rng = new Rng(231+i);
  if(!light) {
    for(let j=0;j<14;j++)for(let k=-1;k<5;k++){
      g.fillStyle=rng.pick(['#f3c99b16','#1d202322','#201f1e17']);
      g.fillRect(k*104+(j%2)*52,j*23,102,22);
    }
    const drip=g.createLinearGradient(0,0,0,320);
    drip.addColorStop(0,'#142636e3');
    drip.addColorStop(.4,'#22232500');
    drip.addColorStop(.73,'#242b330c');
    drip.addColorStop(1,'#1019248c');
    g.fillStyle=drip;g.fillRect(0,0,512,320);
    g.fillStyle='#141e25';
    g.fillRect(0,282,512,11);g.fillRect(0,13,512,10);
    for(const x of [44,341]){
      g.fillStyle='#2a2427';g.fillRect(x,165,124,72);
      g.fillStyle='#506270';g.fillRect(x+4,169,116,64);
      g.fillStyle='#253344';g.fillRect(x+4,183,116,50);
      g.fillStyle='#171d25';
      for(let k=1;k<=7;k++)g.fillRect(x+k*15,165,4,72);
      g.fillRect(x,206,124,4);
      g.fillStyle='#aba18e';g.fillRect(x-7,237,138,12);
    }
    g.fillStyle='#121e26';g.fillRect(193,99,123,215);
    g.fillStyle=i%2?'#485c51':'#693e33';g.fillRect(200,107,109,202);
    g.fillStyle='#c2a77a';g.fillRect(187,89,136,11);
    for(const x of [209,257]) for(const y of [162,228]){
      g.strokeStyle='#101923';g.lineWidth=3;g.strokeRect(x,y,41,59);
    }
    g.fillStyle='#c38d4f';g.fillRect(238,216,34,7);g.fillRect(295,203,5,18);
  }
  g.fillStyle=light ? (i<2?'#aa6c38':'#32454a') : '#3e3430';
  g.fillRect(211,118,87,34);
  for(const x of [239,266]){
    g.fillStyle='#242225';g.fillRect(x,118,3,34);
  }
  if(i===1) {
    wash(g,252,73,55,115,'#ffb46767');
    g.fillStyle=light?'#ffa944':'#a57649';
    g.fillRect(238,65,32,8);
  }
}

export function shopTextures() {
  const draw = (g: CanvasRenderingContext2D, light:boolean) => {
    const rng = new Rng(5), paint = new Rng(315);
    SHOPS.forEach(([name,back,ink],i)=>{
      const awake=!closed(i);
      g.save();g.translate((i%4)*512,Math.floor(i/4)*320);
      g.fillStyle = light ? '#020407' : back;
      g.fillRect(0,0,512,320);
      g.fillStyle = light ? (awake?'#191413':'#090907') : back;
      g.fillRect(11,11,490,76);
      g.strokeStyle = light ? (awake?'#97683a':'#483425') : '#c4a36b';
      g.lineWidth=1.6;g.strokeRect(14,14,484,70);
      if(i%2===0)g.strokeRect(19,18,474,61);
      const serif = [0,1,5,9,11,16,17].includes(i);
      g.font = serif ? 'bold 42px Georgia,serif' : '700 50px "Barlow Condensed"';
      g.letterSpacing = i%3===1?'4px':'2px';
      g.textAlign = 'center';g.textBaseline='middle';
      g.fillStyle = light ? '#0a080a' : '#1f1c1e';
      g.fillText(name,258,54,421);
      g.fillStyle = ink;
      g.globalAlpha = light ? (awake?.72:.38) : .88;
      g.fillText(name,257,51,421);
      for (const x of [32,480]){
        g.save();g.translate(x,48);g.rotate(Math.PI/4);g.fillRect(-4,-4,8,8);g.restore();
      }
      g.globalAlpha=1;
      const warm = rng.pick(['#eeb675','#ef9856','#eac194','#dfa270','#e9d1a3']);
      for (const px of [24,308]) display(g,px,104,i,warm,light,awake);
      // Recessed vestibule with a cast mail plate and two sunk panels.
      g.fillStyle=light?'#08090b':'#162124';g.fillRect(212,102,88,218);
      g.fillStyle=light?'#120f0d':back;g.fillRect(216,105,80,209);
      g.fillStyle=light?(awake?'#ba773d':'#1c2b34'):'#4a3930';g.fillRect(222,110,68,100);
      g.fillStyle='#241d17';g.fillRect(219,137,74,5);g.fillRect(254,109,4,100);
      g.fillStyle='#352826';g.fillRect(232,161,48,21);
      g.letterSpacing='.4px';g.font='700 14px "Barlow Condensed"';g.fillStyle=awake?'#ffedb3':'#ae9380';
      g.fillText(awake?'OPEN':'CLOSED',256,172);
      g.fillStyle=light?'#72502d':'#bf955e';g.fillRect(219,193,4,25);g.fillRect(239,217,32,5);
      g.strokeStyle=light?'#513621':'#aa8858';
      for(const x of [222,258])g.strokeRect(x,229,31,60);
      for(const x of [24,308])g.strokeRect(x,289,180,19);
      if(!light) for (let j=0;j<540;j++){
        g.fillStyle=paint.chance(.5)?'#110c113d':'#f6caab27';
        g.fillRect(paint.range(12,500),paint.range(12,306),paint.range(.5,3.1),1);
      }
      g.restore();
    });
    for(let i=0;i<4;i++){
      g.save();g.translate(i*512,(SHOP_ROWS-1)*320);sideDoor(g,i,light);g.restore();
    }
    if(!light)grain(g,5,2027);
  };
  const map = canvasTexture(2048,SHOP_ROWS*320,g=>draw(g,false));
  const emissive = canvasTexture(1536,SHOP_ROWS*240,g=>{
    g.scale(.75,.75);
    draw(g,true);
  });
  emissive.anisotropy = 4;
  return { map, emissive };
}
