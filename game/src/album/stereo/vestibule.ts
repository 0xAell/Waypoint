import * as T from 'three';
import { rackSocket } from '../../bus/coupling';
import { Builder } from '../../core/builder';

// Flush brass tread and the same winged disc as the record cabinet.
// The destination sign is visible around the curve at the lending desk.
export function vestibule(width: number, height: number) {
  const b = new Builder('indexed');
  const dark = '#26191a',
    wood = '#53312b',
    grain = '#7a5140',
    gold = '#c39251',
    trim = '#ebc78c';
  const top = height / 2;
  for (const s of [-1, 1]) {
    rackSocket(b,0,-top,0,s,1);
    const x = s * (width / 2 - 0.049);
    b.box(0.108, height, 0.131, dark, [x, 0, 0.027]);
    b.box(0.089, height, 0.113, wood, [x, 0, 0.051]);
    b.box(0.043, height, 0.012, grain, [x, 0, 0.11]);
    for (const offset of [-0.035, 0.035]) b.box(0.006, height, 0.009, gold, [x + offset, 0, 0.112]);
    for (const y of [-0.98, -0.89, 0.736, 0.82, 1.008]) {
      b.box(0.136, 0.026, 0.151, dark, [x, y, 0.044]);
      b.box(0.129, 0.018, 0.155, trim, [x, y, 0.044]);
    }
    const rail = x - s * 0.055;
    b.cyl(0.019, 0.019, 1.217, gold, [rail, -0.032, 0.155]);
    b.cyl(0.021, 0.021, 0.499, '#682c23', [rail, -0.052, 0.155]);
    for (const y of [-0.636, -0.295, 0.196, 0.568]) {
      b.cyl(0.026, 0.026, 0.027, trim, [rail, y, 0.155]);
      if (Math.abs(y) > 0.51) b.cyl(0.018, 0.018, 0.118, gold, [rail, y, 0.114], [Math.PI / 2, 0, 0]);
    }
    b.box(0.398, 0.073, 0.12, wood, [x - s * 0.115, top - 0.175, 0.037], [0, 0, s * -0.769]);
    b.box(0.387, 0.013, 0.011, trim, [x - s * 0.115, top - 0.175, 0.101], [0, 0, s * -0.769]);
  }
  b.box(width, 0.125, 0.125, wood, [0, top - 0.048, 0.037]);
  b.box(width, 0.008, 0.136, trim, [0, top - 0.106, 0.038]);
  // Recessed scuff plates sit to either side. The same unbroken wool
  // runner carries on underfoot, with brass piping along its two edges.
  for (const s of [-1, 1]) {
    const w=width*.5-.282, x=s*(w*.5+.282);
    b.box(w,.018,.138,'#241c1c',[x,-top-.006,.064]);
    b.box(w-.018,.011,.113,'#4b3932',[x,-top,.065]);
    for(const depth of [.018,.105]) {
      b.box(w-.032,.004,.006,'#997551',[x,-top+.005,depth]);
      for(const q of [-1,1])b.cyl(.006,.006,.003,grain,[x+q*(w*.5-.037),-top+.008,depth],undefined,10);
    }
    for(const u of [-1,0,1])b.box(w-.095,.004,.005,dark,[x,-top+.005,.061+.014*u]);
    b.box(.014,.012,.613,'#8d613c',[s*.285,-top+.002,.303]);
    b.box(.006,.007,.615,'#b69664',[s*.285,-top+.006,.303]);
    b.box(.006,.009,.46,'#725335',[s*.307,-top+.001,.23]);
  }
  // Inlaid grooves and stepped brass wings instead of another line of text.
  const y=top-.083;
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const w=.334-.063*i, x=side*(.077+w*.5), h=y+.033-.024*i;
      b.box(w+.026,.027,.022,dark,[x,h,.108]);
      b.box(w+.015,.018,.018,gold,[x,h,.121]);
      b.box(w,.006,.019,trim,[x,h+.003,.122]);
      b.box(.014,.014,.019,trim,[side*(.112+w),h,.125],[0,0,Math.PI*.25]);
    }
  }
  const disc=(r:number,z:number,ink:string)=>b.cyl(r,r,.01,ink,[0,y,z],[Math.PI/2,0,0],36);
  disc(.095,.128,dark);
  disc(.088,.135,gold);
  disc(.083,.142,trim);
  disc(.079,.149,'#16252b');
  disc(.071,.155,'#606265');
  disc(.069,.161,'#1b252a');
  disc(.053,.167,gold);
  disc(.049,.173,'#6e241d');
  for(const side of [-1,1]){
    b.box(.009,.048,.009,trim,[side*.023,y+.002,.181],[0,0,side*-.34]);
    b.box(.008,.034,.009,trim,[side*.008,y-.004,.181],[0,0,side*.46]);
  }
  const woodwork = new T.Mesh(b.geometry(), new T.MeshBasicMaterial({ vertexColors: true, fog: false }));
  return {
    woodwork,
    dispose() {
      woodwork.geometry.dispose();
      woodwork.material.dispose();
    },
  };
}
