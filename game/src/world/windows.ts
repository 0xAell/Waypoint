import * as T from 'three';
import { canvasTexture } from '../core/builder';
import { Rng } from '../core/math';
import { grain, wash } from './craft';

type Brush = CanvasRenderingContext2D;

/** Some neighbours are still up. Paint the inside separately so the lead,
 * curtain edges and things standing on the sill interrupt the light. */
function upstairs(g: Brush, seed: number, lit: boolean) {
  const rng = new Rng(98717 + seed * 317);
  const room = (seed*7+Math.floor(seed/8)*5) % 11;
  const hue = rng.pick(['#e4a364','#feb55a','#ffd394','#f67c48','#eabb78','#b4ced1','#ffd491','#eafff5']);
  const ink = lit ? '#301b1c' : '#13262f';
  const warm = g.createLinearGradient(0,0,18,74);
  warm.addColorStop(0,lit ? '#784733' : '#557986');
  warm.addColorStop(.47,lit ? hue : '#344652');
  warm.addColorStop(1,lit ? '#804220' : '#081523');
  g.fillStyle=warm; g.fillRect(0,0,56,74);
  wash(g,35,rng.range(19,63),38,46,lit?'#ffe19698':'#85b5be36');
  // The far wall, skirting and the backs of the books.
  g.fillStyle=lit?'#5d373442':'#06111e54';
  g.fillRect(0,11,56,2);
  g.fillRect(0,64,56,4);
  if(room%2===0) {
    for(const y of [48,61,73]){
      g.fillStyle=lit?'#603222bb':'#132431bb';
      g.fillRect(0,y,27,2);
      for(let x=1;x<23;x+=3.3){
        const h=rng.range(5,11);
        g.fillStyle=rng.pick(['#3e1e1f96','#55302984','#231e2788']);
        g.fillRect(x,y-h,3,h);
      }
    }
  }
  // Pendant or standard lamp.
  if(room<7) {
    const x=room%2?16:40, y=room%2?17:49;
    g.fillStyle=ink;
    g.fillRect(x-.72,room%2?0:y,1.44,room%2?y:74-y);
    g.beginPath();g.moveTo(x-4,y-5);g.lineTo(x+4,y-5);g.lineTo(x+9,y+5);g.lineTo(x-9,y+5);g.fill();
    g.fillStyle=lit?'#ffedbd':'#756052';
    g.fillRect(x-7,y+4,14,2.2);
    if(lit) wash(g,x,y+7,27,24,'#ffce67b5');
  }
  if(room===4||room===9){
    // Two alert ears above a curled tail.
    g.fillStyle=ink;
    g.beginPath();g.ellipse(21,65,8,12,-.31,0,7);g.fill();
    g.beginPath();g.arc(16,53,6,0,7);g.fill();
    g.beginPath();g.moveTo(10,53);g.lineTo(10,43);g.lineTo(15,48);g.lineTo(21,43);g.lineTo(22,53);g.fill();
    g.strokeStyle=ink;g.lineWidth=2.7;
    g.beginPath();g.moveTo(25,71);g.bezierCurveTo(45,74,33,62,43,63);g.stroke();
  } else if(room===6 && seed%2===1){
    g.fillStyle=ink;
    g.beginPath();g.ellipse(40,66,9,15,.3,0,7);g.fill();
    g.beginPath();g.arc(38,48,7,0,7);g.fill();
    g.fillRect(26,43,24,2.4);
    g.beginPath();g.moveTo(31,44);g.lineTo(42,19);g.lineTo(45,44);g.fill();
  } else if(room%3===2){
    g.fillStyle=ink;g.fillRect(10,66,9,9);
    for(let i=0;i<8;i++){
      const a=rng.range(-1,1);
      g.beginPath();g.ellipse(14+Math.sin(a)*6,65-Math.cos(a)*7,1.62,rng.range(8,14),a,0,7);g.fill();
    }
  }
  if(room===1||room===7||room===10){
    const h=rng.range(24,61);
    g.fillStyle=lit?'#79362ba9':'#1e282cbd';g.fillRect(0,0,56,h);
    g.fillStyle='#261c25a5';
    for(let y=h;y>0;y-=4.8)g.fillRect(0,y,56,1.7);
    g.fillRect(47,0,.72,h+10);
    g.fillRect(46,h+9,3,2);
  } else {
    for(const side of [1,-1]) {
      g.save();
      if(side<0){g.translate(56,0);g.scale(-1,1);}
      const width=rng.range(8,22);
      g.fillStyle = lit?rng.pick(['#4e2524cf','#744338c6','#f8c47788','#392029b6']):'#12212ad9';
      g.beginPath();g.moveTo(0,0);g.lineTo(width,0);
      g.quadraticCurveTo(width*.95,25,width*.44,43);
      g.lineTo(width*.86,74);g.lineTo(0,74);g.fill();
      g.fillStyle='#21172c57';
      g.beginPath();g.moveTo(width*.44,0);g.lineTo(width*.74,0);
      g.lineTo(width*.3,43);g.lineTo(width*.57,74);g.lineTo(width*.26,74);g.fill();
      g.fillStyle=lit?'#cd934f':'#886454';g.fillRect(0,43,width*.52,1.6);
      g.restore();
    }
  }
  const glint = g.createLinearGradient(0,0,56,20);
  glint.addColorStop(0,'#011b2e4f');glint.addColorStop(.51,'#d8f5fd19');glint.addColorStop(.58,'#dcebf002');glint.addColorStop(1,'#162c383a');
  g.fillStyle=glint; g.fillRect(0,0,56,74);
  g.fillStyle=lit?'#1b1318':'#758282';
  g.fillRect(26.4,0,3.2,74);g.fillRect(0,28,56,3.4);
  g.fillRect(0,0,56,2);g.fillRect(0,0,2,74);
  if(seed%3) for(const x of [13,41]) g.fillRect(x,0,1.22,29);
}

export function facadeTextures(){
  const size=1024, grid=8, c=128;
  const occupied=new Rng(7711);
  const lit = Array.from({length:64},()=>occupied.chance(.41));
  const map=canvasTexture(size,size,g=>{
    const rng=new Rng(44132);
    g.fillStyle='#d8cbbc';g.fillRect(0,0,1024,1024);
    for(let j=0;j<224;j++){
      const y=j*1024/224;
      for(let i=-1;i<80;i++){
        const x=12.8*i+6.4*(j%2);
        g.fillStyle=rng.pick(['#bfad9f','#dccdb8','#ded1bf','#ccb5a0','#cbbdab','#dac5b0','#e4d5bc']);
        g.fillRect(x+.3,y+.3,12.28,3.94);
        g.fillStyle='#37262d3b';g.fillRect(x,y,12.8,.65);
        g.fillStyle='#fff6e640';g.fillRect(x+1,y+.7,10,.53);
      }
    }
    for(let k=0;k<2600;k++) {
      g.fillStyle=rng.pick(['#352d3214','#40372a0c','#faf1ce1a']);
      g.fillRect(rng.range(0,1024),rng.range(0,1024),rng.range(1,10),rng.range(4,41));
    }
    for(let i=0;i<64;i++){
      g.save(); g.translate((i%grid)*c, Math.floor(i/grid)*c);
      const lintel = g.createLinearGradient(0,0,0,128);
      lintel.addColorStop(0,'#31263581');lintel.addColorStop(.22,'#42222b05');
      lintel.addColorStop(.84,'#2f151901');lintel.addColorStop(1,'#28191f38');
      g.fillStyle=lintel;g.fillRect(0,0,c,c);
      g.fillStyle='#3e332b66';g.fillRect(0,123,128,4);
      g.fillStyle='#fff1d355';g.fillRect(0,125,128,1.6);
      wash(g,64,78,61,59,'#37232b87');
      g.fillStyle='#615756';g.fillRect(28,17,72,91);
      g.fillStyle='#bdb2a4';g.fillRect(29,18,70,86);
      g.fillStyle='#ede1ce';g.fillRect(27,16,74,4);
      g.fillRect(25,100,78,6);
      g.fillStyle='#645554';g.fillRect(27,106,74,2);
      g.fillStyle='#383537';g.fillRect(33,22,62,79);
      g.fillStyle='#8e7b68';g.fillRect(35,23,59,77);
      g.translate(36,26);
      upstairs(g,i,false);
      g.restore();
    }
    g.resetTransform();grain(g, 8, 116);
  });
  const emissive=canvasTexture(768,768,(g,w,h)=>{
    g.fillStyle='#000';g.fillRect(0,0,w,h);
    g.scale(w/size,h/size);
    for(let i=0;i<64;i++) {
      if(!lit[i])continue;
      g.save();g.translate((i%grid)*c+36, Math.floor(i/grid)*c+26);
      wash(g,28,65,53,38,'#ff924c41');
      g.beginPath();g.rect(0,0,56,74);g.clip();
      upstairs(g,i,true);g.restore();
    }
  });
  for(const t of [map,emissive]) {
    t.wrapS=t.wrapT=T.RepeatWrapping;
    t.anisotropy=4;
  }
  return {map,emissive};
}
