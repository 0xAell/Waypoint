import * as T from 'three';
import { Rng } from '../../core/math';
import { canvasTexture } from '../../core/builder';

// Book-matched walnut laid over the curved plywood sides. Finish, small
// checks and a little sapwood. Keep the figure at the scale of a real case.
export function walnut(){
  const map=canvasTexture(512,768,(g,w,h)=>{
    const r=new Rng(4117),tau=2*Math.PI;
    g.fillStyle='#d09779';g.fillRect(0,0,w,h);
    for(let i=0;i<1900;i++){
      const x=r.range(-39,w+39);
      const bend=r.range(.45,1),k=r.range(.7,1.4);
      g.strokeStyle=r.pick(['#74291a2e','#f1c68936','#7026171e','#ffe4b92a']);
      g.lineWidth=r.range(.241,1.264);
      g.beginPath();
      for(let y=0;y<=h;y+=12){
        const v=tau*y/h;
        const fig=11*Math.sin(x/42+v)+4*Math.sin(x/27-3*v)+1.8*Math.sin(x/12+v*6);
        g.lineTo(x+fig*bend+.6*k*Math.sin(x/5+v*7),y);
      }
      g.stroke();
    }
    for(let i=0;i<6700;i++){
      g.fillStyle=i%2?'#ffe9ac26':'#42121647';
      g.fillRect(r.range(0,w),r.range(0,h),r.range(.2,1.4),r.range(.48,5));
    }
  });
  map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
  return map;
}

export function maker(){
  return canvasTexture(456,208,(g,w,h)=>{
    const edge=g.createLinearGradient(0,0,w,h);
    ['#8e5127','#f1c275','#d4ac73','#815124','#f3cf8e'].forEach((c,i)=>edge.addColorStop(i/4,c));
    g.fillStyle=edge;g.fillRect(0,0,w,h);
    const ink='#17211f';
    g.strokeStyle=ink;
    for (const d of [6,12]){
      g.lineWidth=d===6?3:1;g.strokeRect(d,d,w-2*d,h-2*d);
    }
    g.fillStyle=ink;g.textAlign='center';
    g.font='italic bold 72px Georgia, serif';
    g.fillText('Waypoint',w/2,91);
    g.fillRect(71,110,w-142,2);
    g.font='bold 32px "Barlow Condensed", sans-serif';
    g.fillText('M O D E L   1 3     ·     4 5   R P M',w/2,151,381);
    g.font='bold 17px "Overpass Mono", monospace';
    g.fillText('ALDERWICK   /   COACH WORKS',w/2,182);
    const rng=new Rng(13);
    for(let i=0;i<650;i++){
      g.fillStyle=rng.chance(.6)?'#55301c34':'#f7e5a743';
      g.fillRect(rng.range(0,w),rng.range(0,h),rng.range(1,18),1);
    }
    for(const x of [29,w-29])for(const y of [29,h-29]){
      g.fillStyle=ink;g.beginPath();g.arc(x,y,8,0,2*Math.PI);g.fill();
      g.fillStyle=edge;g.fillRect(x-6,y,12,2);
    }
  });
}
