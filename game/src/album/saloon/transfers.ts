import { paintWaypoint, waypoint } from '../../bus/waypoint';

const { gold, ivory, navy, bottle }=waypoint;
const paper='#f7e5bf',red='#9e342a',teal='#34716e',haze='#93baa2';
export const transfers=[
  {id:'ride-front',to:'walk-cab',action:'bags',letter:'B',print:'Drive',ink:bottle,small:'THE WHEEL'},
  {id:'ride-step',to:'exit',action:'exit',letter:'Q',print:'Step out',ink:red,small:'NEXT STOP'},
  {id:'ride-rear',to:'rear',action:'rear',letter:'Y',print:'Explore',ink:'#23445a',small:'LONG AISLE'},
] as const;

/** The back of the route card, printed at twice the resolution of the
 * pocket copy. Keep each ticket and its pick surface on the same grid. */
export const left=34, pitch=276, top=370, bottom=571;
export function transferSide(g:CanvasRenderingContext2D){
  g.save();
  g.scale(2,2);
  function tile(x:number,y:number,w:number,h:number,ink:string,r=0){
    g.fillStyle=ink;
    if(!r){g.fillRect(x,y,w,h);return;}
    g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
  }
  function dot(x:number,y:number,r:number,ink:string){
    g.fillStyle=ink;
    g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
  }
  function word(text:string,x:number,y:number,size:number,tint:string,w:number){
    g.textAlign='center';g.fillStyle=tint;
    g.font=`700 ${size}px "Barlow Condensed",sans-serif`;
    g.fillText(text,x,y,w);
  }
  tile(0,0,896,672,paper);
  tile(16,16,864,339,navy,8);
  const dusk=g.createLinearGradient(0,90,0,345);
  dusk.addColorStop(0,navy);dusk.addColorStop(.52,'#25565f');dusk.addColorStop(1,haze);
  g.fillStyle=dusk;g.fillRect(16,91,864,239);
  // Two quiet skyline plates, water towers, a few illuminated windows.
  dot(759,162,58,gold);dot(748,153,38,'#f4d69a');
  for(let i=0;i<18;i++){
    const x=16+i*48;
    const y=155+(i*i*7+i*13)%105;
    const tint=i%3?bottle:'#17444b';
    tile(x,y,48,304-y,tint);tile(x+8,y-9,32,9,tint);
    if(i===1||i===15){
      tile(x+19,y-48,6,39,tint);
      tile(x+10,y-37,24,22,tint,4);
    }
    for(let r=0;r<4;r++)for(let j=0;j<3;j++)if((7*i+j+r*r)%5<2)
      tile(x+8+12*j,y+7+r*14,5,8, r%2?haze:gold);
  }
  for(let i=0;i<21;i++)dot(46+i*40,103+(i*13)%36,i%3?1.7:3,ivory);
  paintWaypoint(g,47,39,82);
  word('Passenger transfers',448,85,65,ivory,570);
  tile(780,33,69,63,red,6);
  word('13',814,83,54,ivory,60);
  // The coach is drawn as a print, with two levels of cream on brass.
  const roof='#d9b27e';
  tile(16,300,864,47,teal);
  tile(16,316,864,5,ivory);tile(16,325,864,13,navy);
  tile(137,304,651,17,navy,8);
  tile(163,141,515,14,roof,7);
  tile(100,149,652,159,navy,27);
  tile(106,154,640,147,gold,21);
  tile(111,174,630,119,red,14);
  tile(112,173,630,76,bottle,8);
  tile(112,251,630,5,ivory);
  tile(111,285,630,5,gold);
  tile(117,180,67,61,haze,7);
  tile(122,184,56,52,'#f6d596',5);
  dot(163,208,10,navy);tile(148,217,29,21,navy,8);
  for(let j=0;j<6;j++){
    const x=211+j*79;
    tile(x-6,179,76,64,navy,7);
    tile(x,183,64,55,ivory,5);
    tile(x,194,64,44,gold,5);
    if(j!==3){
      tile(x+9+17*(j%2),211,24,27,teal,8);
      dot(x+27+17*(j%2),207,9,teal);
    }
    tile(x+39,219,16,20,bottle,7);
  }
  tile(418,179,82,121,navy,3);
  for(const x of [424,462]){
    tile(x,185,32,107,bottle,3);
    tile(x+4,190,24,57,haze,2);
    tile(x+4,257,24,27,teal,2);
  }
  for(const x of [228,612]){
    for(const [r,c] of [[31,navy],[21,roof],[15,bottle],[7,ivory]] as const)dot(x,298,r,c);
  }
  tile(103,269,16,14,ivory,4);tile(737,268,9,12,red,2);
  tile(98,288,33,7,bottle,3);tile(722,288,29,7,bottle,3);
  word('WAYPOINT',321,282,26,ivory,141);
  word('13',693,282,25,ivory,39);
  for(let j=0;j<5;j++){tile(697,184+j*10,32,4,teal);}
  // Each printed transfer has a separate perforated stub at the top.
  for(let i=0;i<transfers.length;i++){
    const t=transfers[i],x=left+pitch*i,w=pitch-12,m=x+pitch*.5;
    tile(x+6,top,w,bottom-top,t.ink,8);
    tile(x+14,top+8,w-16,bottom-top-16,paper,4);
    tile(x+18,top+12,w-24,50,t.ink,2);
    tile(x+23,top+17,42,40,paper,5);
    word(t.letter,x+44,top+51,37,t.ink,34);
    word(t.small,m+24,top+49,36,ivory,w-94);
    for(let z=0;z<17;z++)dot(x+18+z*15,top+75,2.4,t.ink);
    for(const n of [x+6,x+w+6])dot(n,top+75,10,paper);
    word(t.print,m,top+151,65,t.ink,w-42);
    tile(m-37,top+171,74,4,t.ink);
  }
  word('Tap a ticket or press its letter',448,632,36,bottle,626);
  const fold=g.createLinearGradient(427,0,469,0);
  fold.addColorStop(0,'#fff6d800');fold.addColorStop(.45,'#fff6d845');
  fold.addColorStop(.52,'#27151135');fold.addColorStop(1,'#421f1200');
  g.fillStyle=fold;g.fillRect(427,0,42,672);
  g.restore();
}
