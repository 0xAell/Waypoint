// One unbroken service through the actual 3D game. Use the test clock for
// movement and an isolated Web Audio output for decoding. No ship-time hook.
import assert from 'node:assert/strict';
import { shift } from './through-harness.mjs';
import { cabinetZ, entranceZ, arcadeX } from '../src/arcade/entrance.ts';
import { runningOrder } from '../src/album/sequence.ts';
import { labelFor } from '../src/album/stereo/codes.ts';
import { openingTrack } from '../src/waypoint/welcome.ts';
import letters from '../src/album/letters.json' with { type: 'json' };

await shift(
  async (page) => {
    const urls = new Set();
    page.on('request', (r) => {
      const path = new URL(r.url()).pathname;
      if (path.includes('/pressings/')) urls.add(path);
      assert(!path.includes('/orchestra/'), 'A substitute score was requested');
    });
    const update = (dt) =>
      page.evaluate((dt) => {
        waypoint.run(dt);
        waypoint.draw();
      }, dt);
    await update(0.01);
    assert.deepEqual(
      await page
        .locator('button:visible')
        .allTextContents()
        .then((list) => list.map((s) => s.trim())),
      ['Play'],
    );
    await page.locator('.wp-play').click();
    const ride = async () =>
      page.evaluate(async () => {
        const g = window.waypoint,
          c = g.city,
          n = c.night;
        await n.conductor.ready;
        g.run(8.25);
        g.draw();
        const f = n.frame,
          w = c.duty.voyage.performance.worlds;
        return {
          track: f?.number,
          preview: f?.preview,
          clock: f?.time,
          visible: w.substituted,
          built: w.ready,
          captions: n.conductor.text?.number,
          warning: n.conductor.warning,
          seat: n.saloon.seated,
          atCabinet: !!c.duty.foot.aisleGuide?.atCabinet,
        };
      });
    const check = (r, n, station='seat') => {
      assert.equal(r.track, n, JSON.stringify(r));
      assert.ok(!r.preview && !r.warning, JSON.stringify(r));
      assert.ok(r.clock >= 6.4 && r.built && r.visible, JSON.stringify(r));
      assert.equal(r.captions, n);
      assert(r[station],'Expected '+station+' after the record change '+JSON.stringify(r));
    };
    await page.evaluate(() => waypoint.city.night.conductor.ready);
    await update(0.45);
    assert.equal(urls.size, 1);
    const single = async () => {
      assert.deepEqual(await page.locator('button:visible').evaluateAll(list =>
        list.map(el => el.getAttribute('aria-label') || el.textContent.trim())), ['Ride controls']);
      for (const key of ['n', 'Shift+n']) await page.keyboard.press(key);
      assert.equal(await page.locator('.bus-stereo[open], .night-shelf[open]').count(), 0);
    };
    await single();
    const click = (css) => page.locator(css + ':visible').first().click({timeout:4000});
    const arrive = async destination => {
      const complete = await page.evaluate(where=>{
        const g=waypoint,c=g.city,d=c.duty;
        const there=()=>where==='rear'?!!g.journey.arcade:c.live&&(
          where==='seat'?d.foot.sitting&&d.foot.seatGuide?.inPlace:d.relief.position==='wheel');
        g.run(22,there);
        g.draw();
        return !!there();
      },destination);
      assert(complete, 'Walking to '+destination);
    };
    const board = async k => {
      if(k==='turn'&&await page.locator('.night-rail[data-at-rear]').count())return;
      await click('[data-night=menu]');
      if (['stand','rear'].includes(k)) await click('[data-night=look]');
      await click('[data-night=' + k + ']');
      if(k==='wheel'||k==='rear')await arrive(k);
      if(k==='turn'){
        await page.evaluate(()=>{
          const g=waypoint;
          g.run(14,()=>!!g.city.duty.foot.aisleGuide?.atCabinet);
          g.draw();
        });
        assert(await page.locator('.night-rail[data-role="foot"][data-at-rear]').count(),'Walk to the rear aisle');
      }
      await update(.25);
    };
    const arcade = async k => {
      await click('[data-do=arc-menu]');
      await click('[data-do=' + k + ']');
      if(k==='arc-seat')await arrive('seat');
      if(k==='back-cab')await arrive('wheel');
    };
    // Both sides use the actual eye position in the same continuous aisle.
    const project = (surface) =>
      page.evaluate(({surface,edge}) => {
        const g = waypoint,
          c = g.city,
          cam = c.street.camera,
          T = g.THREE;
        const cabinet = c.night.saloon.cabinets;
        const rear = cabinet.stereo;
        if (surface !== 'screen') {
          const { opening, eye, machine } = rear;
          const p=surface==='jukebox'
            ? machine.front.getWorldPosition(new T.Vector3()).project(eye)
            : new T.Vector3(.14,1.23,edge - .93).project(eye);
          const x = ((p.x + 1) * innerWidth) / 2,
            y = ((1 - p.y) * innerHeight) / 2;
          return {
            x,
            y,
            visible: opening.visible,
            hit: rear.hit(cam, x, y, []),
            single: rear.promenade.scene.getObjectsByProperty('name', 'Illuminated title strips').length === 1,
          };
        }
        const receivers = cabinet.displays;
        const points = [];
        for (let i = 0; i < receivers.count; i++) {
          const position = new T.Vector3(),
            m = new T.Matrix4();
          receivers.getMatrixAt(i, m);
          position.setFromMatrixPosition(m).applyMatrix4(receivers.matrixWorld);
          const distance = position.distanceTo(cam.getWorldPosition(new T.Vector3()));
          position.project(cam);
          if (Math.abs(position.x) < 1 && Math.abs(position.y) < 1 && Math.abs(position.z) < 1)
            points.push({
              x: ((position.x + 1) * innerWidth) / 2,
              y: ((1 - position.y) * innerHeight) / 2,
              distance,
            });
        }
        return points.sort((a, b) => a.distance - b.distance)[0];
      }, {surface,edge:entranceZ});
    const tap = await project('jukebox');
    assert.ok(tap.visible && tap.single, 'The world and exactly one cabinet are visible on Play');
    assert.equal(tap.hit, 'radio');
    await page.mouse.click(tap.x, tap.y);
    const stereo = page.locator('.bus-stereo[open]');
    await stereo.waitFor({ timeout: 4000 });
    assert.equal(await stereo.locator('[data-st=tune]').count(), 89);
    assert.deepEqual(await stereo.locator('[data-st=tune] > span').allTextContents(), runningOrder.map(labelFor));
    const filter = stereo.locator('input[type=search]');
    for (const [term,count] of [['K',8],['K9',0],['A',9],['a2',1]]) {
      await filter.fill(term);
      assert.equal(await stereo.locator('[data-st=tune]:visible').count(),count);
    }
    assert.equal(await stereo.locator('[data-st=tune]:visible').getAttribute('data-track'), String(openingTrack));
    await stereo.locator('[data-st=more]').click();
    await stereo.locator('[data-st=notes]').click();
    const liner = page.locator('.wpt-liner[open]');
    await liner.locator('.wpt-letter summary').click();
    assert.deepEqual(await liner.locator('.wpt-letter p:visible').allTextContents(), letters[openingTrack]);
    assert.equal(await liner.locator('.wpt-local').count(), 0);
    await page.keyboard.press('Escape');
    assert.equal(await liner.count(), 0);
    assert.equal(await stereo.count(), 1);
    await page.keyboard.press('Escape');
    await update(0.15);
    assert.equal(await stereo.count(), 0);
    // Keyboard access is the same object and needs it to be in sight.
    await page.keyboard.press('e');
    await stereo.waitFor({timeout:4000});
    await page.keyboard.press('Escape');
    await update(.12);
    check(await ride(), openingTrack);
    const tv = await project('screen');
    assert.ok(tv && tv.distance < 2.7, 'A television should be in reach of the opening seat');
    await page.mouse.click(tv.x, tv.y);
    await update(0.15);
    await single();
    assert.equal(await stereo.count(), 0);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    assert(await page.locator('.nr-drawer').isVisible());
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.nr-drawer').isVisible(), false);
    await click('[data-night=menu]');
    await click('[data-night=scope]');
    await update(.16);
    await click('[data-night=book]');
    assert(await page.locator('.nr-book').isVisible());
    const initialSize = page.viewportSize();
    for (const [width, height] of [[320,568],[740,360]]) {
      await page.setViewportSize({width,height});
      await update(.1);
      assert(await page.locator('.nr-drawer').evaluate(el => {
        const menu = document.querySelector('[data-night=menu]');
        const box = menu.getBoundingClientRect();
        return el.scrollWidth <= el.clientWidth+1 &&
          menu.contains(document.elementFromPoint(box.x+box.width/2, box.y+box.height/2));
      }), 'Songbook fits and closes at '+width+'×'+height);
    }
    await page.setViewportSize(initialSize);
    await update(.1);
    await click('[data-night=bookDone]');
    await click('[data-night=menu]');
    await single();
    await board('wheel');
    await board('desk');
    assert.equal(await page.locator('.nr-menu:visible').count(), 0);
    await click('[data-city=desk]');
    await update(.3);
    await board('switch');
    await update(.5);
    await single();
    // Turn back, walk through the visible opening, then sit down without
    // resetting transport. The actor and the bus look at the same jukebox.
    await board('turn');
    await update(0.5);
    const walk = await project('arcade');
    assert.equal(walk.hit, 'arcade');
    await page.mouse.click(walk.x, walk.y);
    await update(0.15);
    assert(
      await page.evaluate(() => {
        const { city, journey } = waypoint;
        const rear = city.night.saloon.cabinets.stereo;
        return rear.machine.root.parent === journey.arcade.scene && journey.arcade.scene === rear.promenade.scene;
      }),
    );
    // Same cabinet when approached on foot. Its curved case leaves the
    // paths on either side free. This also exercises arcade pointer routing.
    const front = await page.evaluate(() => {
      const { city, journey, THREE } = waypoint;
      const unit = city.night.saloon.cabinets.stereo.machine;
      const p = unit.front.getWorldPosition(new THREE.Vector3()).project(journey.arcade.camera);
      return [((1 + p.x) * innerWidth) / 2, ((1 - p.y) * innerHeight) / 2];
    });
    await page.mouse.click(...front);
    await stereo.waitFor({ timeout: 4000 });
    await page.keyboard.press('Escape');
    await update(0.2);
    assert.equal(await stereo.count(), 0);
    await arcade('arc-seat');
    await update(0.35);
    assert.equal(await page.evaluate(() => waypoint.city.night.frame?.number), openingTrack);

    // A single held key crosses the last row. Reverse, turn around and
    // look down the moving bus without changing seat, track or camera.
    await board('turn');
    await update(7.1);
    assert((await project('jukebox')).visible);
    const stride=async (key, length) => {
      await page.keyboard.down(key);
      const result=await page.evaluate(async ({length,edge})=>{
        const {city:c,journey:j}=waypoint;
        const rear=c.night.saloon.cabinets.stereo;
        const track=c.night.frame.number, conductor=c.night.conductor, service=c.duty;
        const view=()=> {
          if(!j.arcade)return rear.departure(c.street.camera);
          const {position:p, rotation:r,fov}=j.arcade.camera;
          return {x:p.x,y:p.y,z:p.z-j.arcade.shift,yaw:r.y,fov};
        };
        const probe=document.createElement('canvas');probe.width=40;probe.height=24;
        const ctx=probe.getContext('2d',{willReadFrequently:true});
        let eye=view(),maxStep=0,maxSwing=0,maxZoom=0,contrast=0,frames=0,previous;
        for(let i=0;i<length;i++){
          waypoint.run(1/30);
          waypoint.draw();
          const at=view();
          maxStep=Math.max(maxStep,Math.hypot(eye.x-at.x,eye.y-at.y,eye.z-at.z));
          const da=eye.yaw-at.yaw;
          maxSwing=Math.max(maxSwing,Math.abs(Math.atan2(Math.sin(da),Math.cos(da))));
          maxZoom=Math.max(maxZoom,Math.abs(eye.fov-at.fov));
          if(Math.abs(at.z-edge)<.26){
            // A mis-clipped frame can show a closed back panel even
            // when the eye is moving perfectly smoothly.
            ctx.drawImage(waypoint.renderer.domElement,0,0,40,24);
            const pixels=ctx.getImageData(0,0,40,24).data;
            if(previous){
              let d=0;
              for(let k=0;k<pixels.length;k++)d+=Math.abs(pixels[k]-previous[k]);
              contrast=Math.max(contrast,d*4/(3*pixels.length));
            }
            previous=pixels;frames++;
          }
          if(c.night.conductor!==conductor||c.duty!==service||c.night.frame.number!==track)
            throw Error('The service restarted on the walk');
          eye=at;
          if(i%12===0)await new Promise(requestAnimationFrame);
        }
        return {maxStep,maxSwing,maxZoom,frames,contrast,city:c.live,metres:edge-eye.z};
      },{length,edge:entranceZ});
      await page.keyboard.up(key);
      console.log('Continuous aisle',key,result);
      assert(result.maxStep<.16&&result.maxSwing<.1&&result.maxZoom<2);
      assert(result.frames>4 && result.contrast<34);
      return result;
    };
    const out=await stride('w',72);
    assert(!out.city&&out.metres>1.6);
    await update(.5);
    const back=await stride('s',77);
    assert(back.city&&back.metres<-.55);
    await page.keyboard.down('w');
    await update(2.1);
    await page.keyboard.up('w');
    assert(await page.evaluate(()=>!!waypoint.journey.arcade));
    await page.evaluate(()=>{waypoint.input.lookX=Math.PI});
    await update(.95);
    const home=await stride('w',87);
    assert(home.city&&home.metres<-.6);
    assert(await page.evaluate(()=>waypoint.city.duty.relief.operating&&!waypoint.city.duty.foot.sitting));
    await board('switch');
    await update(.56);
    // A forward press during a swivel should finish the turn and walk,
    // even when the opening view is already drifting back to the seat.
    await click('[data-night=menu]');
    await click('[data-night=turn]');
    await update(.3);
    await page.keyboard.down('w');
    await update(.18);
    await page.keyboard.up('w');
    await update(3.15);
    assert(await page.evaluate(()=>!!waypoint.journey.arcade),'walk requested during the turn');
    await arcade('arc-seat');
    await update(.7);
    await page.evaluate(()=>waypoint.city.night.saloon.cabinets.stereo.reveal());
    await update(4.86);
    await page.evaluate(()=>waypoint.city.onBoard('arcade'));
    await update(3.18);
    assert(await page.evaluate(()=>!!waypoint.journey.arcade),'walk requested during the return swivel');
    // Face the coach, resume a stroll in one tap, then tap the ground
    // to walk back from the jukebox side of the first print.
    await page.evaluate(()=>{waypoint.input.lookX=Math.PI});
    await update(.7);
    await arcade('stroll');
    await update(.25);
    assert(await page.evaluate(()=>waypoint.journey.arcade.trail.auto));
    await page.evaluate(()=>{
      const t=waypoint.journey.arcade.trail;
      t.stop(); t.side=-1.22; t.offset=.8; t.bay=0;
      waypoint.input.lookX=Math.PI;
    });
    await update(.82);
    const floorPoint=await page.evaluate(center=>{
      const cam=waypoint.journey.arcade.camera;
      const pt=new waypoint.THREE.Vector3(center,0,4.1).project(cam);
      return [innerWidth*(1+pt.x)/2,innerHeight*(1-pt.y)/2];
    },arcadeX);
    await page.mouse.click(...floorPoint);
    assert(await page.evaluate(()=>waypoint.journey.arcade.headingBack),'the open runner should respond to a tap');
    await update(9.5);
    assert(await page.evaluate(()=>waypoint.city.live&&!waypoint.city.duty.foot.sitting),'tapping the bus floor returns on foot');
    await board('switch');
    await update(.7);
    // With automatic walking disabled, the gallery must still be
    // reachable before the driver leaves the cabin for the market.
    const reduced = await page.evaluate(() => waypoint.journey.settings.reduced);
    await page.evaluate(() => {
      waypoint.journey.settings.reduced = true;
    });
    await board('rear');
    await update(0.15);
    assert(await page.evaluate(()=>!!waypoint.journey.arcade),'Y must always begin in the first-person arcade');
    await single();
    await arcade('market');
    await update(0.2);
    await click('[data-do=arc-menu]');
    assert.equal(await page.locator('.aisle-card .arc-go:visible').count(), 1);
    await page.locator('.aisle-card .arc-go:visible').click({timeout:4000});
    await update(.2);
    await single();
    await arcade('market');
    await update(.2);
    await click('[data-do=arc-menu]');
    await page.locator('[data-do=back-cab]:visible').first().click();
    await page.evaluate((r) => {
      waypoint.journey.settings.reduced = r;
    }, reduced);
    await update(1);
    await board('turn');
    await board('arcade');
    const samples = await page.evaluate(async (z) => {
      const g = waypoint,
        a = g.journey.arcade;
      if (!a) throw Error('No arcade');
      const trail = a.trail;
      trail.stop();
      // Sample the middle of each 12 m bay. The coach approach now runs
      // another 13 m behind the first print and deliberately does not wrap.
      trail.offset=0; trail.side=0; trail.speed=0;
      const label = () => Number(document.querySelector('.arc-board').dataset.track);
      const first = label();
      const seen = new Set(),
        draw = [];
      for (let i = 0; i < 205; i++) {
        const bay = i < 100 ? i : i < 200 ? i - 200 : [1717123, -2321345, -1, 1, 0][i - 200];
        trail.bay = bay;
        trail.offset = 0;
        g.run(1 / 30);
        if (i < 89) seen.add(label());
        const machine = g.city.night.saloon.cabinets.stereo.machine.root;
        if (machine.visible !== Math.abs(bay) <= 2) throw Error('Repeated jukebox at ' + bay);
        if (machine.visible && Math.abs(machine.position.z - a.shift - z) > 0.001) throw Error('Cabinet moved');
        if (a.bays.slots.length !== 9 || a.route.cached > 3 || a.route.at(bay) !== label())
          throw Error('Rebase ' + bay);
        if (i % 6 === 0 || i >= 200) {
          g.draw();
          if (i > 48) draw.push({ ...g.renderer.info.memory });
          await new Promise(requestAnimationFrame);
        }
      }
      return { first, end: label(), count: seen.size, draw };
    },cabinetZ);
    assert.equal(samples.first, openingTrack);
    assert.equal(samples.end, openingTrack);
    assert.equal(samples.count, 89);
    for (const key of ['textures', 'geometries']) {
      const values = samples.draw.map((d) => d[key]);
      const growth = Math.max(...values) - Math.min(...values);
      assert.ok(growth < 40, key + ' grew by ' + growth);
    }
    await page.evaluate(() => {
      const t = waypoint.journey.arcade.trail;
      t.bay = 573;
    });
    await update(0.15);
    await click('[data-do=arc-menu]');
    await click('[data-do=arc-seat]');
    await update(1.47);
    assert(await page.evaluate(()=>waypoint.journey.arcade?.headingBack),'A deep return must start on foot');
    // Advance the distance fixture to the last few metres of the same walk.
    // This avoids running two kilometres of identical gallery sections.
    await page.evaluate(()=>{
      const t=waypoint.journey.arcade.trail;
      t.bay=0; t.offset=-10;
    });
    await arrive('seat');
    await update(0.5);
    assert.equal(await page.evaluate(() => waypoint.city.night.saloon.seated), true);
    await board('turn');
    await board('arcade');
    assert.equal(await page.evaluate(()=>waypoint.journey.arcade.trail.bay),0,'Re-enter at the same last row');
    assert.equal(await page.evaluate(()=>waypoint.journey.arcade.resumeAt),573);
    await arcade('back-cab');
    await update(1);
    await board('switch');
    const all = process.argv.includes('--all');
    const order = all ? runningOrder : [119, 117, 68, 82, 52, 109];
    let done = 0;
    for (const number of order) {
      const current = await page.evaluate(() => waypoint.city.night.frame?.number);
      if (number === current) continue;
      await board('turn');
      const target = await project('jukebox');
      assert.equal(target.hit, 'radio');
      await page.mouse.click(target.x,target.y);
      await stereo.waitFor({ timeout: 3200 });
      assert.equal(await filter.inputValue(), '');
      await filter.fill(done % 3 === 2 ? String(number) : labelFor(number));
      if (done % 3 === 0) await filter.press('Enter');
      else await stereo.locator('[data-st=tune][data-track="' + number + '"]').click({ timeout: 3500 });
      const r = await ride();
      check(r, number, 'atCabinet');
      if (++done % 10 === 0) console.log('Switched records', done);
    }
    if (all) assert.equal(urls.size, 89);

    // The view shortcut isn't required. Get up, turn around and walk the
    // actual bus floor. The threshold should take us across exactly once.
    await page.mouse.move(37, 201);
    await click('[data-night=menu]');
    await click('[data-night=turn]'); // At the cabinet this returns to a window.
    await arrive('seat');
    await update(.15);
    await board('stand');
    await update(1.1);
    const currentSong = await page.evaluate(() => {
      const { input, city } = waypoint;
      input.lookX = Math.PI - city.duty.foot.yaw;
      return city.night.frame.number;
    });
    await update(0.25);
    assert(await page.evaluate(() => {
      const { night, duty } = waypoint.city;
      return !duty.foot.sitting && night.saloon.cabinets.stereo.opening.visible;
    }));
    await page.keyboard.down('w');
    await page.evaluate(() => {
      waypoint.run(7, () => !!waypoint.journey.arcade);
      waypoint.draw();
    });
    await page.keyboard.up('w');
    assert(await page.evaluate(() => waypoint.city.duty.foot.z >= 4.416 && !!waypoint.journey.arcade));
    await arcade('arc-seat');
    await update(1.2);
    assert.deepEqual(
      await page.evaluate(() => [
        waypoint.city.duty.foot.sitting, !!waypoint.journey.arcade, waypoint.city.night.frame.number,
      ]),
      [true, false, currentSong],
    );
    console.log(
      urls.size,
      'unique recordings · single Play · one jukebox · code search · rear aisle ray · 205 arcade positions · walk through last row · gallery return · window seat',
    );
  },
  { viewport: { width: 1366, height: 810 } },
  false,
  false,
);
