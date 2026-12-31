import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { stand } from './front-of-rack.mjs';

await shift(async page=>{
  const {point,step,look,touch}=await stand(page,.61);
  const state=()=>page.evaluate(()=>{
    const g=waypoint,n=g.city.night, rear=n.saloon.cabinets.stereo, m=rear.machine, frame=n.frame;
    return {
      open:n.stereo.open,pressing:frame.number,time:frame.time,duration:frame.duration,paused:n.conductor.paused,
      heading:g.input.lookX,view:g.input.lookY,lift:m.deck.state.lift,position:rear.dial.cueAt,
      hand:m.panel.wheel?.hand.rotation.z, slot:m.deck.stamp, dial:rear.texture.version,
    };
  });
  const a=await state(), centre=await point(0,.306,.044);
  await page.mouse.click(centre.x,centre.y);
  await step(.43);
  const held=await state();
  assert(!held.open && held.paused,'Press the centre of the W dial to hold the side without opening the reader '+JSON.stringify(held));
  assert.equal(held.time,a.time);
  const slider=async dist=>{
    await page.mouse.move(centre.x,centre.y);
    await page.mouse.down();
    await page.mouse.move(centre.x+dist,centre.y,{steps:12});
    await step(.17);
  };
  await slider(55);
  const turn=await state();
  assert(turn.paused && !turn.open && turn.position>a.time+a.duration*.1 && turn.lift===1,JSON.stringify(turn));
  assert.equal(turn.dial,held.dial,'Needle and small clock only. Leave the full case image alone.');
  assert.equal(turn.time,held.time);
  assert(turn.hand<held.hand && turn.slot.includes(':'),JSON.stringify(turn));
  await page.mouse.up();
  await step(.2);
  const landed=await state();
  assert(landed.paused && landed.position===undefined && Math.abs(landed.time-turn.position)<.1 && landed.lift===0);
  await page.touchscreen.tap(centre.x,centre.y);
  await step(.3);
  const playing=await state();
  assert(!playing.paused && playing.time>landed.time && !playing.open);
  // A cancelled gesture leaves the audio where it was and restores playback.
  await touch('Start',centre);
  await touch('Move',{x:centre.x-53,y:centre.y});
  await step(.08);
  const cancel=await state();
  assert(cancel.paused && cancel.position<cancel.time);
  await touch('Cancel');
  await step(.14);
  const clear=await state();
  assert(!clear.paused && clear.time>playing.time && clear.time<playing.time+.23 && !clear.open,JSON.stringify(clear));
  assert.equal(clear.view,a.view);
  assert.equal(clear.heading,a.heading);

  // The large circle above the title strips follows the actual perspective.
  // Turn clockwise across the -π / +π seam by a quarter turn. The old
  // place in the track is held until the hand lets go.
  await look(1.073);
  const disc=angle=>point(-.008+.115*Math.cos(angle),1.073-.115*Math.sin(angle),-.061);
  const before=await state(), initial=await disc(.75*Math.PI);
  await page.mouse.move(initial.x,initial.y);
  await page.mouse.down();
  for(let i=1;i<=16;i++){
    const p=await disc((.75+i/32)*Math.PI);
    await page.mouse.move(p.x,p.y);
  }
  await step(.12);
  const through=await state();
  const advance=(through.position-before.time)/through.duration;
  assert(through.paused && Math.abs(advance-.25)<.025 && through.heading===before.heading && through.view===before.view,
    JSON.stringify({advance,through,before}));
  await page.mouse.up();
  await step(.36);
  const continuePlaying=await state();
  assert(!continuePlaying.paused && !continuePlaying.open && continuePlaying.pressing===a.pressing && Math.abs(continuePlaying.time-through.position-.36)<.05);
  const centreDisc=await point(-.008,1.073,-.061);
  await page.mouse.click(centreDisc.x,centreDisc.y);
  assert((await state()).open,'Tapping the glass still opens the full rack');
  console.log('Pause · cue while paused · touch cancel · quarter turn on the oblique glass · live seek · open');
}, {hasTouch:true}, false, false);
