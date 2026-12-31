// Record a continuous walk with the regular game controls. Every frame is
// a reading of the same camera. No teleportation, cuts or music export.
// node scripts/waypoint/one-walk.mjs <output> [--proof]
import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {shift} from '../../tests/through-harness.mjs';

assert(process.argv[2], 'Give a folder outside public for the frames');
const output = resolve(process.argv[2]);
const proof = process.argv.includes('--proof');
const fps = proof ? 5 : 60;
const width = proof ? 960 : 1920;
const height = width * 9 / 16;
const frames = join(output,'frames');
await mkdir(frames, {recursive:true});
const frame = t => Math.round(t * fps);

await shift(async page => {
  const k = page.keyboard;
  const seen = new Set();
  await page.evaluate(() => {
    // Reuse Duty's own seed parameter for the same passengers and traffic.
    const city=waypoint.city, start=city.start.bind(city);
    city.start=(line,sky,seed,...opts)=>start(line,sky,seed??13001248,...opts);
    waypoint.negative(innerWidth,innerHeight);
    waypoint.run(.05);
    waypoint.draw();
  });
  await page.locator('.wp-play').click();
  await page.evaluate(async () => {
    await waypoint.city.night.conductor.ready;
    await document.fonts.ready;
    waypoint.run(.25);
    waypoint.draw();
  });
  // Use a visible lever, just as a player would with the mouse.
  async function lever(key) {
    const [x,y]=await page.evaluate(key=>{
      const g=waypoint, a=g.journey.arcade;
      const rack=g.city.night.saloon.cabinets.stereo.machine;
      const cap=rack.panel.caps.find(c=>c.key===key);
      const p=rack.root.localToWorld(new g.THREE.Vector3(cap.x,cap.y,cap.z)).project(a.camera);
      return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2];
    },key);
    assert(x>0 && y>0 && x<width && y<height, 'The lever should be within reach');
    await page.mouse.click(x,y);
  }
  let exit = -1, driving=0;
  for(let i=0;i<frame(75);i++){
    if(i===frame(1))await k.down('w');
    if(i===frame(2.37))await k.up('w');
    // The lean, title leaves, pickup and return are the actual cabinet.
    if(i===frame(3.24)||i===frame(5.34))await k.press('z');
    if(i===frame(4.05))await lever('>');
    if(i===frame(4.82))await lever('<');
    if(i===frame(6.13))await k.down('w');
    if(i===frame(11.72))await k.up('w');
    if(i===frame(15.08))await k.press('b');
    if(i===frame(28.86))await k.down('w');
    if(i===frame(29.22))await k.up('w');
    // Press the real plunger. Let March handle the stop.
    if(i===frame(31.42)){
      const [x,y]=await page.evaluate(()=>{
        const {city:c,THREE:T}=waypoint;
        const pad=c.night.saloon.cabinets.buttons.pads.find(p=>p.root.name==='Driver exit');
        const p=pad.head.getWorldPosition(new T.Vector3()).project(c.street.camera);
        return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2];
      });
      assert(x>0&&x<width&&y>0&&y<height,'Driver exit must be in view');
      await page.mouse.click(x,y);
    }
    if(exit>=0){
      if(i-exit===frame(1.1))await k.down('w');
      if(i-exit===frame(4.34))await k.up('w');
    }
    const {state,raw}=await page.evaluate(([t,dt,out])=>{
      const g=waypoint, c=g.city, n=c.night, a=g.journey.arcade;
      const d=c.duty, f=d.foot, w=f.walk;
      const ease=(lo,hi)=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,(t-lo)/(hi-lo))));
      if(a&&t>=2.37&&t<6.13){
        const aim=ease(2.37,3.51)-ease(5.14,6.13);
        g.input.lookX=.066+.768*aim;
        g.input.lookY=.08+.365*aim;
      }
      if(a&&t>=11.72&&t<15.08){
        g.input.lookX=.066-.993*ease(11.72,12.94)-(Math.PI-.927)*ease(13.06,14.81);
        g.input.lookY=.08-.222*ease(11.72,13.15)+.236*ease(13.15,14.69);
      }
      if(t>33.15 && d.relief.exitRequested && !f.aisleGuide && !w.active){
        // Look across at March while the queue moves up the stepwell.
        const glance=ease(34,35.86)-ease(36.7,38.8);
        g.input.lookX= -.92+1.68*glance-.36*ease(39,41.3)-f.yaw;
        g.input.lookY=f.pitch-(-.187-.14*glance+.123*ease(38.9,41.28));
      }
      if(w.active&&out>=0&&!f.crossingStep){
        const pos=d.bus.toWorld(1,1.3,-1.26);
        const aim=Math.atan2(w.x-pos.x,w.z-pos.z);
        const facing=d.bus.yaw;
        const delta=Math.atan2(Math.sin(aim-facing),Math.cos(aim-facing));
        w.heading=facing-Math.PI*.5*(1-ease(out+2.1,out+4.1))+delta*ease(out+4.3,out+6.82);
        w.tilt=-.04+.055*ease(out+1.2,out+4.1)-.041*ease(out+4.2,out+6.82);
      }
      g.run(dt);g.draw();
      return {
        state:{
          t:+t.toFixed(2), mode:a?'arcade':d.relief.position, distance:a?.trail.metres.toFixed(2),
          speed:+d.bus.v.toFixed(2), atCurb:w.active, parked:d.parked,
          code:n.saloon.cabinets.stereo.dial.selection, song:n.frame?.number,
        },
        raw:document.querySelector('canvas#view').toDataURL('image/jpeg',.965),
      };
    },[i/fps,1/fps,exit<0?-1:exit/fps]);
    if(state.atCurb&&exit<0)exit=i;
    if(state.mode==='wheel'&&state.speed>1)driving++;
    seen.add(state.mode);
    if(i===frame(4.55))assert.equal(state.code,'B','Right lever turns the strips');
    if(i===frame(5.51))assert.equal(state.code,'A','Left lever returns them');
    if(i%fps===0)console.log(JSON.stringify(state));
    const file=join(frames,'f'+String(i).padStart(4,'0')+'.jpg');
    await writeFile(file, Buffer.from(raw.split(',')[1],'base64'));
    if(exit>=0 && i-exit>=frame(8.75)){
      assert(state.parked && state.speed===0,'The coach must wait on the street');
      console.log('Frames',i+1,'at',fps,'fps');
      break;
    }
  }
  assert(exit>0 && driving>=frame(2.8),'Keep the wheel in motion before handing the route back to March');
  assert.deepEqual([...seen],['aisle','arcade','wheel','street']);
}, {viewport:{width,height}}, false, false);
