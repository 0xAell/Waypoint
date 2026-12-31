import * as T from 'three';
import { Rng } from '../core/math';
import { canvasTexture } from '../core/builder';
import { waypoint } from '../bus/waypoint';

type Brush=CanvasRenderingContext2D;
const pi=Math.PI,tau=pi*2;
const clay=['#562531','#542731','#552331','#63282d','#52232d'];
const slate=['#303434','#3a3639','#343237','#3d3735','#2e3536'];

function diamond(g:Brush,x:number,y:number,r:number,h:number,c:string){
  g.fillStyle=c;
  g.beginPath();g.moveTo(x-r,y);g.lineTo(x,y-h);
  g.lineTo(x+r,y);g.lineTo(x,y+h);g.fill();
}
function circle(g:Brush,x:number,y:number,r:number,c:string,width:number){
  g.beginPath();g.arc(x,y,r,0,tau);g.strokeStyle=c;g.lineWidth=width;g.stroke();
}
function ornament(g:Brush,x:number,y:number,r:number,tone:string){
  g.save();g.translate(x,y);
  g.strokeStyle=tone;g.lineWidth=1.25;
  for(let a=0;a<8;a++){
    g.beginPath();g.moveTo(0,0);
    g.quadraticCurveTo(-r*.25,r*.42,0,r);
    g.quadraticCurveTo(r*.25,r*.42,0,0);
    g.stroke();g.rotate(pi/4);
  }
  g.restore();
}

// Keep the outline of the old pressed rosette. Four corner diamonds
// from the carpet now run through the grout lines of the clay.
function rose(g:Brush,x:number,y:number,r:number,gilt:boolean){
  g.save();g.translate(x,y);
  const ochre=gilt?'#e5ae71ca':'#c78960aa';
  const glaze=g.createRadialGradient(0,0,0,0,0,r);
  glaze.addColorStop(0,'#ca723a35');
  glaze.addColorStop(.68,'#33192322');
  glaze.addColorStop(1,'#150f1c48');
  g.beginPath();g.arc(0,0,r,0,tau);g.fillStyle=glaze;g.fill();
  for(let i=0;i<8;i++){
    g.rotate(pi/4);
    g.fillStyle=gilt?'#d78d543b':'#9a4e442b';
    g.beginPath();g.moveTo(0,r*.13);
    g.bezierCurveTo(r*.19,r*.47,r*.11,r*.67,0,r*.918);
    g.bezierCurveTo(-r*.1,r*.67,-r*.19,r*.47,0,r*.13);
    g.fill();
    g.strokeStyle='#e7b97c77';g.lineWidth=1;g.stroke();
    diamond(g,0,.755*r,.026*r,.089*r,ochre);
    for(const side of [-1,1])diamond(g,side*.136*r,.729*r,.012*r,.028*r,'#ffcc867e');
    g.rotate(pi/8);
    diamond(g,0,r*.841,r*.038,r*.053,'#cc916cc5');
    diamond(g,0,r*.841,r*.019,r*.03,'#603825');
    g.rotate(-pi/8);
  }
  ornament(g,0,0,r*.648,'#bc7f519e');
  ornament(g,0,0,r*1.068,'#eca36183');
  for(const [size,width] of [[1,1.2],[.97,2],[.926,.8],[.381,.9],[.354,1.68]])circle(g,0,0,r*size,ochre,width);
  if(gilt){
    g.beginPath();g.arc(0,0,r*.342,0,tau);g.fillStyle='#302128a0';g.fill();
    g.beginPath();
    for(const [a,b] of waypoint.line)g.lineTo((a-50)*r*.006,(b-32)*r*.006);
    g.lineJoin='round';g.lineWidth=2.6;g.strokeStyle='#d38858';g.stroke();
    diamond(g,0,-r*.066,r*.032,r*.039,'#f9d097');
  }else ornament(g,0,0,r*.328,'#eca36195');
  g.restore();
}

const side=32;
const W=side*20,H=side*40;
function tiles(g:Brush,w:number,h:number){
  const rng=new Rng(741);
  const s=side;
  g.fillStyle='#1f1317';g.fillRect(0,0,w,h);
  for(let i=0;i<20;i++)for(let j=0;j<40;j++){
    const x=i*s,y=j*s,stone=i<5||i>14;
    g.fillStyle=rng.pick(stone?slate:clay);
    g.fillRect(x+.4,y+.4,s-.8,s-.8);
    g.fillStyle=stone?'#e7c88727':'#eba97024';
    g.fillRect(x+1,y+1,s-2,.74);g.fillRect(x+1,y+1,.74,s-2);
    if(stone){
      g.strokeStyle='#c4946726';g.lineWidth=1;
      g.strokeRect(x+4,y+4,s-8,s-8);
      diamond(g,x,y,2.4,2.4,'#c89765');
      if((i+j)%4===1)diamond(g,x+s/2,y+s/2,2.1,2.2,'#dfb78752');
    }else if(i>5&&i<14){
      diamond(g,x+s/2,y+s/2,12,13,rng.chance(.5)?'#da8c6436':'#da7c4519');
      diamond(g,x+s/2,y+s/2,10.3,11.3,'#562936');
      diamond(g,x+s/2,y+s/2,1.9,2.3,'#bf6c477f');
    }
  }
  for(const side of [-1,1]){
    const c=w/2+s*side*5;
    g.save();g.translate(c,0);g.scale(-side,1);
    g.fillStyle='#3d2030';g.fillRect(0,0,s,h);
    for(const [f,width,tone] of [[0,2,'#e7ae72'],[3,1,'#643b2a'],[5,2,'#b67848'],[24,2,'#c28555'],[29,1,'#de9d60']] as const){
      g.fillStyle=tone;g.fillRect(f,0,width,h);
    }
    for(let j=0;j<40;j++){
      const y=s*(j+.5);
      diamond(g,15,y,9,15,'#a46245');
      diamond(g,15,y,6.5,12,'#5d2730');
      diamond(g,15,y,2.3,5.7,'#e0a66a');
      g.fillStyle='#d39865';g.fillRect(25,y-.9,2,2);
    }
    g.restore();
  }
  for(let j=0;j<5;j++){
    const y=s*(j*8+4);
    const major=j%2===0;
    rose(g,w/2,y,major?s*3.02:s*1.84,major);
    for(const sign of [1,-1])for(const up of [-1,1])
      ornament(g,w/2+sign*3.44*s,y+up*3.37*s,s*.47,'#edac739a');
  }
  // Worn spots, tiny flecks of aggregate and hairline scuffs.
  for(let i=0;i<37000;i++){
    g.fillStyle=i%2?'#ffe7ab1e':'#2101102a';
    g.fillRect(rng.next()*w,rng.next()*h,rng.range(.3,2.4),rng.range(.41,2.5));
  }
  for(let i=0;i<285;i++){
    const x=rng.next()*w,y=rng.next()*h;
    g.strokeStyle='#ffefc52c';g.lineWidth=rng.range(.3,.84);
    g.beginPath();g.moveTo(x,y);g.lineTo(x+rng.range(-13,13),y+rng.range(4,31));g.stroke();
  }
  for(const y of [0,h/2,h]){
    const light=g.createRadialGradient(w/2,y,0,w/2,y,w*.57);
    light.addColorStop(0,'#ffb75d38');light.addColorStop(.52,'#ff8a381a');light.addColorStop(1,'#24091000');
    g.fillStyle=light;g.fillRect(0,0,w,h);
  }
  for(const right of [0,1]){
    const shade=g.createLinearGradient(w*right,0,w*(right?.66:.34),0);
    shade.addColorStop(0,'#100c16ea');shade.addColorStop(.44,'#160a153b');shade.addColorStop(1,'#0f121500');
    g.fillStyle=shade;g.fillRect(0,0,w,h);
  }
}

// R is the bevel height, G the polish, B the metal. One shared sheet for
// every bay. The tiles stay matte while the inlaid brass catches the lamps.
function glaze(g:Brush,w:number,h:number){
  const rng=new Rng(5126);
  g.fillStyle='#0af200';g.fillRect(0,0,w,h);
  for(let i=0;i<20;i++)for(let j=0;j<40;j++) {
    const stone=i<5||i>14;
    const r=rng.int(199,215),polish=rng.int(stone?184:196,232);
    const y=side*j,x=side*i;
    g.fillStyle=`rgb(${r},${polish},13)`;
    g.fillRect(x+.9,y+.9,side-1.8,side-1.8);
    if(i===5||i===14){
      g.fillStyle='#de8bd1';
      for(const u of [1,5,25,29])g.fillRect(x+u,y,2,side);
      diamond(g,x+16,y+16,9,15,'#d792d4');
      diamond(g,x+16,y+16,6,11,'#c9d90b');
    }
  }
  for(let j=0;j<5;j++){
    const r=side*(j%2?1.84:3.02);
    circle(g,w/2,side*(j*8+4),r*.977,'#dc9ec8',3);
  }
}

export function paving(){
  const colour=canvasTexture(W,H,tiles), surface=canvasTexture(W,H,glaze,false);
  for(const t of [colour,surface])t.wrapT=T.RepeatWrapping;
  return new T.MeshStandardMaterial({map:colour,roughness:.692,metalness:.33,
    bumpMap:surface,bumpScale:.0038,roughnessMap:surface,metalnessMap:surface});
}
