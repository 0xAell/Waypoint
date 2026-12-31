import assert from 'node:assert/strict';
import { ArcadeLine, Stroll, span } from '../src/arcade/itinerary.ts';
import { runningOrder } from '../src/album/sequence.ts';
import { gallery } from '../src/arcade/course.ts';

const route=new ArcadeLine(runningOrder,117);
for(const rate of [15,30,60,120]) for(const bay of [0,6,12,20,60,112,1011000]) {
  const dt=1/rate;
  const t=new Stroll();
  t.bay=bay;t.offset=1.91;t.side=.13;t.stop();
  const pace=(seconds,walk,strafe,home=false)=>{
    for(let i=0;i<Math.ceil(seconds*rate);i++){
      const old=gallery(t.metres,t.side);
      t.advance(dt,walk,strafe,true,home,route);
      const next=gallery(t.metres,t.side);
      const speed=rate*Math.hypot(next.x-old.x,next.z-old.z);
      assert(speed<4.1,'No snap against the terrace rail, speed '+speed+' m/s');
    }
  };
  pace(5,0,.7);
  assert(t.side>5.65&&t.side<6.06,'Walk to the outer rail, '+t.side);
  assert(Math.abs(t.lateral)<.01,'Stop at the rail');
  pace(4,.47,0);
  assert(t.side>4.92 && t.side<5.57 && t.offset>5.17&&t.offset<5.5,'Follow the bevel into the corner');
  assert(Math.abs(t.speed)<.04,'Rest at the side, no footfalls');
  pace(4,-.5,0);
  assert(t.offset>.5&&t.offset<.66&&t.side>4.81,'Walk the length of the terrace');
  pace(4,-.67,0,true);
  assert(t.side<.62 && t.metres<bay*span-1,'Come back past the opening without crossing the side');
}
for(const dt of [1/15,1/30,1/60,1/120]){
  const runner=new Stroll();
  runner.offset=1.51;
  runner.side=5.89;
  runner.stop();
  for(let i=0;i<2/dt;i++){
    const x=runner.side,z=runner.metres;
    runner.advance(dt,3.71/3.95,0,true,false,route);
    const stride=Math.hypot(runner.side-x,z-runner.metres);
    assert(stride<=3.711*dt,'A bevel or pedestal added speed to the stride');
  }
  assert(runner.side<=5.23&&runner.offset>5,'Slide along the brass, never across it');
}
const approach=new Stroll();
approach.bay=0;approach.offset=3;
approach.stop();
for(let i=0;i<230;i++)approach.advance(1/60,0,.8,true,false,route);
assert(approach.side>4.78&&approach.side<5.38,'Stop short of the telescope pedestal');
for(const [offset,side,limit] of [
    [-3,1,1.74],[-3,-1,2.137],[0,1,2.18],[2.48,-1,1.553],[4.55,-1,1.8]]) {
  const t=new Stroll();
  t.bay=0;t.offset=offset;t.stop();
  for(let i=0;i<90;i++)t.advance(1/30,0,side*.87,true,false,route);
  assert(t.side*side>limit-.22&&t.side*side<=limit,'Real clearance '+[offset,side,t.side]);
}
console.log('Walk to the outer rail · side corners · hands on the scope · return to the coach at 15–120 Hz');
