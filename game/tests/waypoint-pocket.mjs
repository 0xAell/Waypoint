import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';

await shift(async page=>{
  const advance=t=>page.evaluate(t=>{waypoint.run(t);waypoint.draw()},t);
  const lookDown=async()=>{
    await page.evaluate(()=>{
      const g=waypoint,d=g.city.duty.foot;
      g.input.lookX=-d.yaw;
      g.input.lookY=d.pitch+.71;
    });await advance(.8);
  };
  const mapPos=async()=>page.evaluate(()=>{
    const g=waypoint,c=g.city,d=c.duty,f=d.foot;
    const p=new g.THREE.Vector3(f.passengerSeat.x,1.32,-.081);
    d.model.body.localToWorld(p).project(c.street.camera);
    return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2];
  });
  const paper=async()=>page.evaluate(()=>{
    const g=waypoint,c=g.city,n=c.night,model=c.duty.model,t=n.saloon;
    const shelf=model.body.getObjectByName('Manhattan pocket guides');
    const held=model.body.getObjectByName('Pocket guide in hand');
    const card=t.cabinets.pocket;
    const at=(x,y)=>{
      const p=new g.THREE.Vector3(x,y,0);
      held.localToWorld(p).project(c.street.camera);
      return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2];
    };
    const points=(held?.visible)?[-.134,.134].flatMap(x=>[-.101,.101].map(y=>at(x,y))):[];
    return {
      reading:t.looking,live:c.live,seat:t.seated,number:n.frame?.number,playing:!n.frame?.paused,
      time:n.frame?.time,rear:card?.reverse??false,card:!!held?.visible,
      missing:shelf.geometry.index.array.filter((v,i,src)=>i%3===0&&src[i+1]===v).length,
      points,options:points.length?[-.084,0,.084].map(x=>at(card.reverse?-x:x,-.049)):[],
      active:c.duty.relief.position,stop:c.duty.relief.exitRequested
    };
  });
  const lift=async()=>{
    await lookDown();const pos=await mapPos();
    await page.mouse.move(...pos);await page.mouse.down();
    await page.mouse.move(pos[0],pos[1]-174,{steps:8});
    await advance(.4);await page.mouse.up();await advance(1.85);
  };
  await page.locator('.wp-play').tap();
  await page.evaluate(()=>waypoint.city.night.conductor.ready);
  await advance(8.5);
  const initial=await paper();
  assert.equal(initial.missing,0);
  const inspect=async(reverse=false)=>{
    const p=await paper(),{width,height}=page.viewportSize();
    assert.equal(p.reading,'guide','Pick up the paper itself');
    assert(p.live&&p.card&&p.seat);
    assert.equal(p.rear,reverse);
    assert.equal(p.number,initial.number);
    assert(p.time>=initial.time && p.playing);
    assert(p.missing>70&&p.missing<125,'One empty pocket while held');
    assert(p.points.every(([x,y])=>x>0&&x<width&&y>0&&y<height),'All edges in frame '+JSON.stringify(p.points));
    const fraction=Math.abs(p.points[0][0]-p.points[2][0])/width;
    console.log(width,height,p.reading,p.missing,p.rear,fraction.toFixed(3));
    assert(fraction>.35&&fraction<.98);
    return p;
  };
  await lift();await inspect();
  const grip=await page.evaluate(()=>{
    const g=waypoint,c=g.city,T=g.THREE;
    const p=c.night.saloon.cabinets.pocket,copy=p.copy;
    const hand=copy.hands;
    const point=new T.Vector3();
    const inv=new T.Matrix4(),into=new T.Matrix4();
    const contact=()=> {
      inv.copy(copy.leaf.matrixWorld).invert();
      let gap=1;
      for(const arm of hand.arms){
        const glove=arm.glove.root;
        if(!glove.visible)continue;
        into.multiplyMatrices(inv,glove.children[0].matrixWorld);
        const v=arm.geometry.attributes.position;
        for(let i=0;i<v.count;i+=4){
          point.fromBufferAttribute(v,i).applyMatrix4(into);
          gap=Math.min(gap,Math.hypot(Math.max(0,Math.abs(point.x)-.137),Math.max(0,Math.abs(point.y)-.103),point.z));
        }
      }
      return gap;
    };
    const sample=()=>{
      let largest=0;
      for(let i=0;i<26;i++){
        g.run(1/30);g.draw();largest=Math.max(largest,contact());
      }
      return largest;
    };
    window.turnGap=sample;
    return {watch:!!hand.root.getObjectByName('Service watch'),
      seconds:hand.watch?.tick,ride:Math.floor(c.duty.clock),gap:contact()};
  });
  assert(grip.watch&&grip.seconds===grip.ride,'Match the wristwatch to the running bus');
  assert(grip.gap<.004,'Support the folded guide');
  const s=page.viewportSize();await page.mouse.click(s.width/2,s.height*.43);
  const air=await page.evaluate(()=>window.turnGap());
  assert(air<.004,'Keep the card in at least one glove throughout the turn, gap '+air);
  await inspect(true);
  // The guide is usable with the same keys as the rest of the coach.
  // E turns the sheet. While the punch is falling, a stray second
  // shortcut cannot choose another destination. Escape cancels the ride.
  await page.keyboard.press('e');await advance(.93);
  await inspect(false);
  await page.keyboard.press('e');await advance(.93);
  await inspect(true);
  for(const [key,route] of [['q','exit'],['b','walk-cab'],['y','rear']]){
    if(key!=='q'){
      await lift();
      await page.keyboard.press('e');await advance(.99);
    }
    await page.keyboard.press(key);
    await page.keyboard.press(key==='q'?'b':'q');
    await advance(.1);
    const issued=await page.evaluate(()=>waypoint.city.night.saloon.cabinets.pocket.issued?.to);
    assert.equal(issued,route,'Follow the letter on the ticket and keep a single punch');
    await page.keyboard.press('Escape');await advance(1.15);
    const state=await paper();
    assert(state.seat&&!state.card&&!state.stop,'Cancelled transfer leaked into street controls');
  }
  await lift();
  await page.keyboard.press('Escape');await advance(1.15);
  const back=await paper();
  assert(back.live&&!back.card&&!back.missing,'Keep the bus moving and put all the cards back');
  await page.setViewportSize({width:390,height:844});
  await page.waitForTimeout(130);
  await lookDown();await page.touchscreen.tap(...await mapPos());await advance(2);
  await inspect();
  await page.mouse.move(268,390);await page.mouse.down();
  await page.mouse.move(88,392,{steps:8});await page.mouse.up();await advance(1.15);
  const read=await inspect(true);
  await page.touchscreen.tap(...read.options[0]);
  await advance(.14);
  const punch=await page.evaluate(()=>{
    const g=waypoint,w=g.city.night.saloon,t=w.cabinets.pocket;
    const face=t.copy.verso.material.map.image;
    return {inHand:!!w.current?.inPlace&&t.active,punched:face.getContext('2d').getImageData(344,890,1,1).data[3]};
  });
  assert.deepEqual(punch,{inHand:true,punched:0},'Punch the selected ticket before getting up');
  await advance(9.11);
  const driver=await paper();
  assert(!driver.missing&&!driver.card&&!driver.seat&&driver.number===initial.number&&driver.active==='wheel',
    'Follow the aisle to the wheel from the first transfer '+JSON.stringify(driver));
  console.log('Lift, turn, return, read by touch and take over a moving service');
},{hasTouch:true},false,false);
