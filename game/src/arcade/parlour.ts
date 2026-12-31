import * as T from 'three';
import { cushions } from '../bus/cloth';
import { canvasTexture } from '../core/builder';
import { ease, plate } from '../core/joinery';
import { brass, beam, curve, Paint, half } from '../inside/art';
import { onCurve } from './course';
import { benchX, benchZ } from './rest';

const wood='#602d24', edge='#955239', ebon='#27181c';
const patina='#113736', bright='#d5af72', wax='#ad6943', copper='#894e2e';

// Broad shade, with a much tighter contact at each of the four feet.
// One card follows the tangent of the frame instead of the curve of the rail.
function underside() {
  const map=canvasTexture(384,192,(g,w,h)=>{
    g.translate(w/2,h/2);
    g.scale(w/2.72,-h/1.33);
    function ink(x:number,z:number,rx:number,rz:number,depth:number) {
      g.save();
      g.translate(x,z);
      g.scale(rx,rz);
      const blob=g.createRadialGradient(0,0,0,0,0,1);
      blob.addColorStop(0,`rgba(255,255,255,${depth})`);
      blob.addColorStop(.49,`rgba(255,255,255,${depth*.75})`);
      blob.addColorStop(1,'#ffffff00');
      g.fillStyle=blob;g.fillRect(-1,-1,2,2);
      g.restore();
    }
    ink(0,.01,1.34,.59,.74);
    for(const x of [-.821,.821])for(const z of [-.182,.196]){
      ink(x,z,.32,.23,.78);
      ink(x,z,.108,.086,1);
    }
  });
  const shade=new T.Mesh(new T.PlaneGeometry(2.72,1.33),
    new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,color:'#100a11'}));
  shade.rotation.x=-half;
  shade.position.y=.009;
  return shade;
}

// The coach-builder kept the same cloth, cushion dies and 63 cm spacing.
// Build the inboard face in local +Z. Only the finished, upholstered piece
// turns with the rail so a passenger sitting on a bend gets a level seat.
function settle(claret:boolean) {
  const p=new Paint(), b=p.b;
  const enamel=claret?'#66272c':patina;
  const dark=claret?'#341921':'#142325';
  ease(b,1.99,.118,.6,.021,ebon,[0,.354,0]);
  ease(b,2.018,.052,.612,.012,wood,[0,.413,-.012]);
  plate(b,1.979,.105,.028,.037,copper,[0,.345,.299]);
  plate(b,1.954,.088,.03,.029,edge,[0,.345,.3]);
  plate(b,1.907,.06,.033,.019,wood,[0,.344,.301]);
  for(const x of [-.83,-.31,.31,.83]){
    b.cyl(.011,.011,.018,brass,[x,.347,.322],[half,0,0],8);
  }
  // Dark core, lacquered rim, brass ferrule, then the roll along the crest.
  plate(b,1.979,.79,.064,.067,wood,[0,.773,-.317],[-.08,0,0]);
  for(const [y,r,tint] of [[1.135,.031,copper],[1.156,.039,brass],[1.19,.037,edge],[1.195,.031,wood]] as const)
    ease(b,2.027,r,.128,.012,tint,[0,y,-.297]);
  // Each web supports the edge of one actual pad. No loose buttons
  // floating in front of the fabric when you turn your head on the bench.
  for(const x of [-.945,-.315,.315,.945]) {
    beam(b,[x,.425,-.269],[x,1.127,-.298],.022,ebon);
    beam(b,[x,.442,-.243],[x,1.135,-.274],.006,brass);
    beam(b,[x,.449,.265],[x,.449,-.25],.013,ebon);
  }
  for(const sign of [1,-1]) {
    const x=.971*sign;
    plate(b,.063,.781,.098,.025,wood,[x,.782,-.277],[-.08,0,0]);
    b.cyl(.022,.021,.59,brass,[x,.862,-.218],[-.08,0,0],10);
    b.ball(.048,brass,[x,1.176,-.274],[1,.71,1],10);
    for(const z of [-.182,.196]){
      const axis=.821*sign;
      b.cyl(.083,.078,.027,ebon,[axis,.018,z],undefined,10);
      b.cyl(.066,.079,.031,brass,[axis,.045,z],undefined,10);
      b.cyl(.069,.046,.217,enamel,[axis,.154,z],undefined,10);
      b.cyl(.076,.058,.044,copper,[axis,.277,z],undefined,10);
      b.cyl(.077,.065,.023,brass,[axis,.291,z],undefined,10);
      beam(b,[.819*sign,.114,z],[.626*sign,.31,z],.018,dark);
      beam(b,[.821*sign,.129,z],[.645*sign,.31,z],.008,brass);
    }
    b.box(.052,.056,.433,enamel,[sign*.823,.19,0]);
    b.box(.053,.009,.423,copper,[sign*.823,.21,0]);
    // Rolled brass grab, hardwood cap and a cast scroll below it.
    curve(b,[[x,.402,.156],[x,.577,.175],[x,.675,.239],[x,.721,.168],[x,.702,.008],[x,.683,-.248]],.031,copper,19);
    curve(b,[[x,.403,.137],[x,.464,.031],[x,.564,-.107],[x,.64,-.039],[x,.574,.029],[x,.552,-.005]],.018,brass,16);
    b.cyl(.04,.052,.036,brass,[x,.442,.157]);
    ease(b,.094,.032,.533,.013,brass,[x,.705,-.004],[.054,0,0]);
    ease(b,.106,.048,.534,.021,wood,[x,.731,-.005],[.054,0,0],2);
    ease(b,.087,.009,.478,.004,wax,[x,.754,-.001],[.054,0,0]);
    for(const z of [.179,-.165])b.cyl(.011,.01,.009,bright,[x,.757-.054*z,z],undefined,8);
    b.cyl(.024,.026,.011,bright,[x,.721,.27],[half,0,0],12);
  }
  const seat=p.finish();
  cushions(seat,[-.63,0,.63].map(x=>({x,y:-.066,z:.004,vip:claret})),false);
  seat.add(underside());
  seat.name='Three-place window seat';
  return seat;
}

const styles:T.Group[]=[];
export function installBench(parent:T.Group,k:number,side:number,id:number) {
  const style=id===4||id===0||id===1?1:0;
  const seat=(styles[style]??=settle(!!style)).clone();
  const place=onCurve(k,side*(benchX-.075),benchZ);
  seat.position.set(place.x,0,place.z);
  seat.rotation.y=place.yaw-half*side;
  seat.userData.seat=side;
  parent.add(seat);
}
