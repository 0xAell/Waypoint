// The pickup is two rigid links in the real cabinet. The simulated arm
// has to clear a record before that record can leave the spindle.
import assert from 'node:assert/strict';
import { Changer, arm, leadIn, runOut } from '../src/album/stereo/changer.ts';

const cut=(number,time=0)=>({number,time,duration:200});
const rpm=new Changer(), speed=-.75*2*Math.PI;
for (let j=0;j<=200;j++) {
  const side=cut(117,j);
  rpm.step(1/60,side,0,false);
  const x=arm.x+arm.length*Math.cos(rpm.angle);
  const y=arm.y+arm.length*Math.sin(rpm.angle);
  const radius=Math.hypot(x,y);
  assert(Math.abs(radius-(leadIn+(runOut-leadIn)*j/200))<1e-7,'Stylus must land on the right groove');
  assert(Math.abs(Math.sin(rpm.spin-speed*j))<1e-7,'The label must follow the recording');
}
const playing=cut(117,35);
rpm.step(.15,playing,0,false);
const frozen=[rpm.spin,rpm.angle];
rpm.step(6,playing,0,false);
assert.deepEqual([rpm.spin,rpm.angle],frozen,'Pausing stops the label');
rpm.step(.05,playing,0,false,95.5);
assert(rpm.lift>.95&&rpm.angle<frozen[1],'Picking up the arm lifts it off the vinyl');
rpm.step(.18,playing,0,false);
assert(rpm.lift<.01 && Math.abs(rpm.angle-frozen[1])<1e-7,'Cancelling a scrub restores the old groove');

for(const fps of [15,24,30,60,72,120]){
  const machine=new Changer();
  const first=cut(117,50);
  machine.step(.02,first,0,false);
  let swap=0,carried=false,returning=false,previous=117;
  for(let i=0;i<fps*2;i++){
    machine.step(1/fps,first,52,false);
    if(machine.carriage<.995){
      assert.equal(machine.lift,1,'Arm must clear the disc');
      assert.equal(machine.pin,0,'The spindle must disengage before transfer');
    }
    if(machine.number!==previous){
      assert.equal(machine.carriage,0,'Only exchange sides below the window');
      swap++;
    }
    carried ||= machine.carriage<.74 && machine.number===117;
    returning ||= machine.carriage>.26 && machine.number===52;
    previous=machine.number;
  }
  assert(swap===1 && carried && returning);
  assert.equal(machine.carriage,1);
  assert.equal(machine.lift,1,'The incoming side must wait for the sound clock');
  machine.step(.42,cut(52,.42),0,false);
  assert.equal(machine.lift,0);
  assert(Math.abs(machine.spin-speed*.42)<.0001);

  // Rapid requests can reverse, or change destination in mid travel.
  machine.step(.39,cut(52,1),42,false);
  machine.step(.48,cut(52,1),52,false);
  assert.equal(machine.number,52);
  machine.step(.53,cut(52,1),101,false);
  machine.step(.05,cut(52,1),80,false);
  machine.step(.05,cut(52,1),30,false);
  machine.step(1.7,cut(30,53),0,false);
  assert.equal(machine.number,30);
  assert.equal(machine.carriage,1);
  machine.step(2,null,0,false);
  assert.equal(machine.carriage,0,'The interval should return the side to the magazine');
  machine.step(.02,cut(4,38),0,true);
  assert.equal(machine.number,4);
  assert.equal(machine.carriage,1);
  const still=[machine.spin,machine.angle];
  machine.step(.2,cut(4,70),0,true);
  assert.deepEqual([machine.spin,machine.angle],still,'Reduced motion keeps moving parts at rest');
}
console.log('Pickup follows the grooves at 45 rpm. Spindle, magazine, interrupted requests and reduced motion agree at six clocks.');
