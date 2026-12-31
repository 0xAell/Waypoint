// Point at individual cushions and seat backs in the public coach. The
// folding row at the wheels and vacancies beside a rider have no shortcut.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async page=>{
  await page.locator('.wp-play').click();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  const step=t=>page.evaluate(t=>{waypoint.run(t);waypoint.draw();},t);
  await step(.7);
  await page.keyboard.down('s');await step(1.5);await page.keyboard.up('s');await step(.48);
  const place=(index,back=false)=>page.evaluate(([i,back])=>{
    const g=waypoint,c=g.city,d=c.duty,s=d.model.seats[i],m=c.night.saloon;
    const z=back?.52:-.29;
    d.foot.atRear(.035,s.z+z,Math.atan2(.035-s.x,z),back?-.75:-1.01,2.047,73);
    g.run(.26);g.draw();
    const eye=c.street.camera;
    const p=new g.THREE.Vector3(s.x,back?1.28:.904,s.z+(back?.18:0)).applyMatrix4(d.model.body.matrixWorld).project(eye);
    const xy=[(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2];
    const target=m.cabinets.buttons.hit(d,eye,...xy);
    return {xy,visible:p.z>0&&p.z<1&&Math.abs(p.x)<1&&Math.abs(p.y)<1, occupied:s.taken||!!s.visitor, hit:typeof target==='number'?target:null};
  },[index,back]);
  const read=()=>page.evaluate(()=>{
    const {city:c}=waypoint,d=c.duty,m=c.night.saloon,f=d.foot;
    const seat=f.passengerSeat;
    const layer=seat&&d.model.body.getObjectByName(seat.vip?'Moquette · front bays':'Moquette · standard');
    const i=seat&&d.model.seats.filter(s=>!!s.vip===!!seat.vip).indexOf(seat);
    return {index:d.model.seats.indexOf(seat),visitor:seat?.visitor,settled:!!m.current?.inPlace,
      height:f.y,yaw:f.yaw,pitch:f.pitch,row:seat&&Math.abs(f.z-seat.z),
      weight:seat&&layer.geometry.attributes.pressure.getX(i),
      distance:seat&&Math.abs(f.x-seat.x),requested:d.relief.exitRequested,song:c.night.frame?.number};
  });
  const initial=await read();
  const found=[];
  for(let i=0;i<26;i++){
    const p=await place(i);
    assert(p.visible,'Cushion '+i+' visible');
    if(p.occupied){assert.equal(p.hit,null,'Do not reserve an occupied chair '+i);continue;}
    // An occupied aisle can block an otherwise empty window.
    const blocked=await page.evaluate(i=>{
      const seats=waypoint.city.duty.model.seats,s=seats[i];
      return Math.abs(s.x)>.7&&seats.some(v=>v.z===s.z&&s.x*v.x>0&&Math.abs(v.x)<.7&&v.taken);
    },i);
    if(!blocked)assert.equal(p.hit,i,'Cushion '+i+' directly under pointer');
    found.push(i);
  }
  console.log('Empty cushions inspected',found.join(' '));
  const visits=[0,1,3,5,7,10,11,17,19,22,23,25];
  let n=0;
  for(const i of visits){
    const p=await place(i,i===11||i===3);
    if(p.occupied)continue;
    assert(p.visible);
    assert.equal(p.hit,i);
    if(n===0){
      await page.mouse.move(...p.xy);await page.mouse.down();
      await page.mouse.move(p.xy[0]+56,p.xy[1]-10,{steps:5});await page.mouse.up();
      await step(.18);assert.equal((await read()).index,-1);
      Object.assign(p,await place(i));
    }
    if(n%2)await page.touchscreen.tap(...p.xy);
    else await page.mouse.click(...p.xy);
    await step(.01);
    assert.equal((await read()).index,i,'Reserve the exact place touched');
    await step(2.84);
    const seated=await read();
    assert.equal(seated.index,i);
    assert(seated.settled&&seated.visitor&&!seated.requested);
    assert(seated.weight>.86,'The seat should carry the player');
    assert(seated.row<.14&&seated.distance<.15&&seated.height>1.62&&seated.height<1.85);
    assert(Math.abs(seated.yaw)<1.65,'Face forward, even in front of the first television');
    assert.equal(seated.song,initial.song);
    await page.keyboard.down('w');await step(.22);await page.keyboard.up('w');await step(.8);
    assert.equal((await read()).index,-1);
    const free=await page.evaluate(i=>{
      const d=waypoint.city.duty,s=d.model.seats[i];
      const layer=d.model.body.getObjectByName(s.vip?'Moquette · front bays':'Moquette · standard');
      const place=d.model.seats.filter(v=>!!v.vip===!!s.vip).indexOf(s);
      return !s.visitor&&layer.geometry.attributes.pressure.getX(place)<.03;
    },i);
    assert(free,'Fabric rebounds after standing up');
    n++;
  }
  assert(n>=8);
  console.log(n,'visits to specific seats by touch and mouse, including front and single bays');
},{hasTouch:true},false,false);
