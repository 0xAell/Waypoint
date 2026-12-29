// Rehearse the public cut or capture press stills using the real game.
// Headless, silent, fresh storage. No system-wide audio settings change.
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { foley } from './foley.mjs';
import { quietPage } from '../tests/quiet.mjs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const mode = process.argv[2] ?? 'proof';
assert(['proof', 'stills', 'details', 'art', 'frames', 'sound'].includes(mode), 'Choose proof, stills, details, art, frames or sound');
const preview = mode === 'proof';
const fps = 30;
// A review can retake the clean and interface passes separately. The reel
// always advances by two fixed physics steps per exposed frame.
const root = fileURLToPath(new URL('../', import.meta.url));
const store = join(root, 'captures');
fs.mkdirSync(store, { recursive: true });
const dp = fs.mkdtempSync(join(store, mode + '-'));
console.log('Saving to', dp);
const server = await createServer({
  root,
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, strictPort: true, open: false, hmr: false, watch: null },
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    headless: true,
    args: [
      '--mute-audio',
      ...(process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : ['--enable-unsafe-swiftshader']),
    ],
  });
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  p.setDefaultTimeout(120000);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(quietPage);
  await p.addInitScript(() =>
    localStorage.setItem(
      'waypoint-profile-v1',
      JSON.stringify({ settings: { muted: true, radio: false, announce: false } }),
    ),
  );
  await p.goto(server.resolvedUrls.local[0] + '?manual', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => !!window.waypoint);
  await p.evaluate(() => document.fonts.ready.then(() => true));
  await p.evaluate(() => {
    waypoint.manual(true);
    window.g = waypoint.game;
    window.j = waypoint.journey;
    window.r = waypoint.run;
    window.a = (x) => j.act(x);
    window.e = waypoint.input;
    window.view = document.querySelector('canvas#view');
    window.hud = document.querySelector('#hud');
    window.sh = () => {
      g.updateCamera(0.22, { x: 0, y: 0 });
      waypoint.draw();
    };
    window.base = (stage = 0) => {
      if (g.tour) {
        g.tour.remove();
        g.tour = undefined;
      }
      g.freeCam = undefined;
      j.pass.reset();
      j.enter();
      a('skip');
      for (let i = 0; i < stage; i++) {
        for (let k = i * 3; k < i * 3 + 3; k++) j.pass.complete(k);
        j.arrive(3);
      }
      window.w = j.world;
      window.pip = j.driver;
    };
    window.walk = (x, z, yaw = 0, pitch = 0) => {
      a('walk');
      pip.reset({ x, z });
      w.snap = true;
      e.lookX = yaw;
      e.lookY = pitch;
      r(0.6);
    };
    window.ride = (stage) => {
      base(stage);
      for (let i = stage * 3; i <= stage * 3 + 2; i++) j.pass.complete(i);
      j.depart(stage);
      a('ride');
      r(1.25);
    };
    window.mail = (i) => {
      base(2);
      a('air');
      a('flight:' + i);
      a('pilot');
      r(1);
    };
    window.cam = (x, y, z, ax, ay, az, fov) => {
      g.freeCam = (cam, g) => {
        const b = g.bus,
          t = b.toWorld(x, y, z),
          at = b.toWorld(ax, ay, az);
        cam.fov = fov;
        cam.position.set(t.x, t.y, t.z);
        cam.up.set(0, 1, 0);
        cam.lookAt(at.x, at.y, at.z);
      };
    };
  });

  if (mode === 'details' || mode === 'stills' || mode === 'art') await gallery(p);
  else {
    if (mode !== 'sound') await record(p);
    await foley(p, join(dp, 'fx'));
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server.close();
}

async function record(p) {
  let n = 0;
  const arr = [];
  // [id, seconds, set, per frame, DOM layer]
  const scenes = [
    [
      'depot',
      3.2,
      () => {
        Object.defineProperty(g, 'mirrorOn', { get: () => false });
        r(1.21);
      },
      (u) => cam(-10.75 + u * 3.7, 1.8 - u * 0.63, -10.6 - u, 0, 1.68 - u * 0.13, -1.69, 35.4 - 2.2 * u),
    ],
    [
      'board',
      6.2,
      () => {
        g.freeCam = undefined;
        j.enter();
        window.w = j.world;
        window.pip = j.driver;
      },
    ],
    ['aisle', 5.7, () => {}],
    ['scarf', 5.5, () => {}],
    ['bend', 6.2, () => {}],
    ['market', 4, () => {}],
    [
      'walk',
      3.4,
      () => {
        a('skip');
        walk(0, 3.23);
        pip.go({ x: 4.8, z: -2.15 });
      },
    ],
    [
      'professor',
      3.5,
      () => {
        base();
        j.talk(0);
        r(0.38);
      },
    ],
    [
      'workbench',
      2.7,
      () => {
        j.play();
        r(0.34);
      },
      null,
      true,
    ],
    [
      'cat',
      2.3,
      () => {
        base();
        a('find:2');
        r(14, () => j.phase === 'reader');
        r(0.5);
      },
    ],
    [
      'page',
      3.2,
      () => {
        a('read:0');
        r(0.86);
        window.turn = false;
      },
      (u) => {
        if (u >= 0.34 && !turn) {
          a('read:1');
          window.turn = true;
        }
      },
    ],
    [
      'tea',
      1.9,
      () => {
        a('read:2');
        a('find:0');
        r(11, () => j.phase === 'reader');
        a('find:1');
        r(8, () => j.phase === 'reader');
        r(4.09);
      },
    ],
    [
      'moss',
      2.8,
      () => {
        base();
        walk(2.58, 20.24);
        a('moss');
        r(0.04);
        if (j.cue !== 'knees') throw Error(j.phase + ': Mrs Moss did not board');
      },
    ],
    [
      'half-fare',
      2.6,
      () => {
        for (let i = 0; i < 6 && j.phase === 'talk'; i++) a('next');
        if (j.phase !== 'tin') throw Error('No tram');
        a('tin:0');
        a('tin:2');
        r(0.8);
        a('tin:go');
        r(0.56);
      },
    ],
    [
      'finch',
      2.7,
      () => {
        base();
        walk(2.58, 23.46);
        a('gazette');
        if (j.phase !== 'gazette') throw Error('No newspaper');
        r(0.16);
        j.speak('finch', 'minute', false);
      },
    ],
    [
      'extra',
      2.6,
      () => {
        a('news:flip');
        r(0.44);
        window.flipAt = 0;
      },
      (u) => {
        if (flipAt === 0 && u > 0.15) {
          a('news:spot-1');
          window.flipAt = 1;
        }
        if (flipAt === 1 && u > 0.45) {
          a('news:key-0');
          window.flipAt = 2;
        }
      },
      true,
    ],
    [
      'linnet',
      4.3,
      () => {
        base();
        walk(2.58, 18.25);
        a('hatbox');
        if (j.phase !== 'hatbox') throw Error('No hat');
        r(0.12);
      },
    ],
    [
      'early-birds',
      2.7,
      () => {
        a('hat:punchCall');
        r(0.33);
      },
    ],
    [
      'prints',
      3.1,
      () => {
        base();
        walk(5.2, -5.45, -0.86);
        w.focus = j.npc = 10;
        w.set('talk');
        j.mode('talk');
        r(0.84);
        j.speak('nina', 'wonder', false);
      },
    ],
    [
      'climb',
      2.8,
      () => {
        base(3);
        walk(-8.99, 0.925, -0.29, 0.04);
        a('platform:0');
        r(7, () => j.phase === 'barrow');
        a('rail:paper');
        r(26, () => w.backStep?.phase === 'ride');
        r(0.22);
        if (w.backStep?.phase !== 'ride') throw Error('Departure missed');
      },
    ],
    [
      'paper-round',
      2.9,
      () => {
        if (w.backStep.paper.score !== 1) throw Error('First post missed');
      },
    ],
    [
      'pilot',
      2.4,
      () => {
        if (w.backStep.paper.score !== 2) throw Error('Second post missed');
        ride(0);
        g.view = 'cab';
        r(2.25);
      },
    ],
    [
      'road',
      3.1,
      () => {
        g.view = 'chase';
        r(0.55);
      },
    ],
    [
      'suitcase',
      3.9,
      () => {
        j.luggage();
        r(0.12);
        a('pursue');
      },
      (u) => {
        if (j.cargo.count === 1 && !j.cargo.moving && !j.cargo.chasing) a('pursue');
      },
      true,
    ],
    [
      'whales',
      2.6,
      () => {
        base(2);
        j.talk(5);
        j.play();
        r(0.93);
        j.workshop.shortcut('Digit1');
        r(0.51);
      },
    ],
    [
      'fly',
      4.4,
      () => {
        mail(0);
        r(8.18);
      },
    ],
    [
      'dawn',
      3.2,
      () => {
        ride(2);
        r(160, () => g.tour.remaining < 170);
      },
    ],
    [
      'home',
      3.6,
      () => {
        base(3);
        j.pass.complete(9);
        a('end:bridge');
        r(16.96);
      },
    ],
    [
      'title',
      4.8,
      () => {
        a('title');
        r(1.5);
      },
      null,
      true,
    ],
  ];
  await p.addStyleTag({
    content: `
 .story .story-tools,.story .subtitle,.story .toastline,.story .learn,.story .near, .story .kit,.story .mission,.story .points,.story .leap,.story .joystick,.story .puzzle-mute,.story .quit,.story .device footer,.story .device .machine-foot{display:none!important}
 .story .ink-column,.story .night-desk>.secondary{display:none!important}
 .hero-tools,.t-wrap>p,.t-wrap>button,.t-wrap>.t-buttons,.t-wrap>.other-modes,.t-wrap>div:not(.brand),.title .bottom{display:none!important}
 .t-wrap h1{margin-bottom:.16em}
 .t-wrap:after{content:"THE LONG AISLE";letter-spacing:.14em;color:#ffcb68;font-family:"Overpass Mono",monospace;font-weight:600;font-size:clamp(20px,1.53vw,28px)}
 `,
  });
  for (let [id, time, set, step, dom] of scenes) {
    const total = Math.round(time * fps);
    arr.push([id, n, total, n / fps]);
    await p.evaluate(set);
    const live = step || (() => {});
    await p.evaluate(live, 0);
    await p.evaluate(() => {
      g.camSnap = true;
      sh();
    });
    if (dom) await p.waitForTimeout(460);
    const who = await p.evaluate(() => [j.phase, j.role, j.cue].filter(Boolean).join('.'));
    console.log(id, n, total, who, new Date().toISOString().slice(11, 19));
    let k = 0;
    const indexes = preview ? [1, Math.round(total * 0.48), total] : Array.from({ length: total }, (_, i) => i + 1);
    for (const frame of indexes) {
      if (step) await p.evaluate(live, frame / total);
      const jpeg = await p.evaluate(
        ([dt, dom, name, progress]) => {
          if (name === 'climb' || name === 'paper-round') {
            for (let t = 0; t < Math.round(dt * 60); t++) {
              const delivery = w.backStep.paper;
              if (delivery.ready && delivery.gauge >= -0.29 && delivery.gauge < 0.1) a('rail:throw');
              r(1 / 60);
            }
          } else r(dt);
          g.updateCamera(dt, { x: 0, y: 0 });
          // The players' text panel normally occupies the right-hand third.
          // Move the optical centre back for a clean portrait with no UI.
          const amount = {
            moss: 0.119,
            'half-fare': 0.139,
            finch: 0.155,
            linnet: 0.167,
            'early-birds': 0.18,
            prints: 0.045,
          }[name];
          if (amount) {
            const c = j.world.camera,
              before = c.view?.enabled ? { ...c.view } : null;
            const baseX = before ? before.offsetX / before.fullWidth : 0;
            const baseY = before ? before.offsetY / before.fullHeight : 0;
            const ease = progress * progress * (3 - 2 * progress);
            const drift = name === 'early-birds' ? 0 : 0.015 * ease;
            const dx = (baseX - amount - drift) * 1920;
            c.setViewOffset(1920, 1080, dx, baseY * 1080, 1920, 1080);
            waypoint.draw();
            if (before)
              c.setViewOffset(
                before.fullWidth,
                before.fullHeight,
                before.offsetX,
                before.offsetY,
                before.width,
                before.height,
              );
            else c.clearViewOffset();
          } else waypoint.draw();
          if (!dom) return view.toDataURL('image/jpeg', 0.96).split(',')[1];
        },
        [(frame - k) / fps, !!dom, id, frame / total],
      );
      const file = preview
        ? join(dp, 'film-' + id + '-' + indexes.indexOf(frame) + '.jpg')
        : join(dp, String(n + frame - 1).padStart(4, '0') + '.jpg');
      if (jpeg) fs.writeFileSync(file, Buffer.from(jpeg, 'base64'));
      else await p.screenshot({ path: file, quality: 96, timeout: 70000 });
      k = frame;
    }
    n += total;
  }
  fs.writeFileSync(join(dp, 'cuts.json'), JSON.stringify(arr, null, 2) + '\n');
  assert.equal(n, 2202 + Math.round((2.8 + 2.6 + 2.7 + 2.6 + 4.3 + 2.7 + 3.1 + 2.8 + 2.9 + 2.4) * fps));
  console.log(preview ? 'Proofs' : 'Frames', preview ? arr.length * 3 : n, '· timeline', n / fps, 'seconds');
}

async function gallery(page) {
  const snap = async (id, fn = () => {}) => {
    await page.evaluate(fn);
    console.log(id);
    await page.evaluate(() => {
      g.camSnap = true;
      waypoint.hud.toasts.replaceChildren();
    });
    await page.evaluate(() => {
      g.updateCamera(1, { x: 0, y: 0 });
      waypoint.draw();
    });
    await page.waitForTimeout(245);
    await page.screenshot({ path: join(dp, id + '.jpg'), quality: 92 });
  };
  if (mode === 'art') {
    await snap('title');
    await snap('ticket', () => {
      j.enter();
      window.w = j.world;
      window.pip = j.driver;
      r(2.65);
    });
    await snap('aisle', () => r(5.67));
    await snap('alderwick', () => {
      a('skip');
      r(.62);
    });
    await snap('finch', () => {
      base();
      walk(2.58, 23.46);
      a('gazette');
      r(.62);
    });
    await snap('marigold', () => { mail(0);r(8.9); });
    return;
  }
  if (mode === 'details') {
    await snap('tock-scarf', () => {
      base();
      walk(-5.545, 3.68);
      j.pass.scarf = 1;
      j.talk(0);
      r(1.27);
      hud.style.visibility = 'hidden';
    });
    await snap('ducklings', () => {
      hud.style.visibility = '';
      base();
      walk(-5.78, -7.46);
      j.talk(2);
      j.play();
      w.fleet.reset(true);
      w.following.push(0, 1, 2);
      j.talk(2);
      r(.87);
    });
    await snap('keepsake', () => {
      base(2);
      a('book');
      a('gift:4');
      r(.86);
      if (j.phase !== 'pocket') throw Error('Pocket star not in the journal.');
    });
    await snap('porters', () => {
      base(2);
      walk(3.95, -10.84);
      j.pass.press.invited = true;
      a('photo-walk:1');
      r(30, () => j.phase === 'camera');
      if (j.phase !== 'camera') throw Error('The parcel carrier did not stop for the camera');
      r(5.42);
      hud.style.visibility = 'hidden';
    });
    await snap('baker', () => {
      hud.style.visibility = '';
      base();
      j.talk(1);
      j.play();
      r(.9);
    });
    await snap('sorting', () => {
      base(2);
      j.talk(8);
      j.play();
      r(.87);
    });
    await page.evaluate(() => {
      a('title');
      g.start(1, true, 'bridge');
      g.view = 'wheel';
    });
    await page.keyboard.down('w');
    await snap('crash-test', () => {
      r(18, () => g.strikeImpulse > 0);
      r(.104);
      if (!g.strikeImpulse) throw Error('No impact on the training track');
    });
    await page.keyboard.up('w');
    return;
  }
  await page.evaluate(() => {
    hud.style.visibility = 'hidden';
  });
  await snap('preview');
  await page.evaluate(() => {
    hud.style.visibility = '';
  });
  await snap('title');
  for (const [width, height] of [
    [960, 1800],
    [1200, 1440],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(() => Math.abs(g.camera.aspect - innerWidth / innerHeight) < 0.005);
    await page.evaluate(() => {
      hud.style.visibility = 'hidden';
      r(0.18);
    });
    await snap('cover' + width);
    await page.evaluate(() => {
      hud.style.visibility = '';
    });
    await snap('title' + width);
  }
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.waitForFunction(() => Math.abs(g.camera.aspect - innerWidth / innerHeight) < 0.005);
  await page.evaluate(() => {
    j.enter();
    window.w = j.world;
    window.pip = j.driver;
  });
  let last = 0;
  for (const [name, sec] of [
    ['board', 0.14],
    ['ticket', 3.25],
    ['punch', 3.8],
    ['aisle', 8.25],
    ['scarf', 13.58],
    ['tea', 18.95],
    ['bend', 20.26],
    ['quay', 22.65],
    ['town', 27.63],
  ]) {
    await page.evaluate((d) => r(d), sec - last);
    last = sec;
    await snap(name);
  }
  await snap('alderwick', () => {
    a('skip');
    r(0.62);
  });
  await snap('stroll', () => {
    a('go:0');
    r(1.2);
  });
  await snap('clocks', () => {
    r(8, () => j.phase === 'talk');
    r(0.72);
    j.play();
    r(0.6);
  });
  await snap('paper', () => {
    base();
    a('sheet');
    r(16, () => j.phase === 'sheet');
    r(0.91);
    a('station:1');
    r(0.22);
    return j.phase;
  });
  await snap('card', () => {
    a('turn-sheet');
    r(0.88);
  });
  await snap('cat', () => {
    a('find:2');
    r(9, () => j.phase === 'reader');
    r(1.2);
  });
  await snap('story', () => {
    a('read:0');
    r(1.42);
  });
  await snap('kettle', () => {
    a('read:1');
    r(1);
    a('read:2');
    a('find:0');
    r(8, () => j.phase === 'reader');
    a('find:1');
    r(6, () => j.phase === 'reader');
    r(7.89);
  });
  await snap('counter', () => {
    r(0.5);
    hud.style.visibility = 'hidden';
  });
  await page.evaluate(() => { hud.style.visibility = ''; });
  await snap('porch', () => {
    base(1);
    r(1);
  });
  await snap('whales', () => {
    j.talk(5);
    j.play();
    r(1.18);
    j.workshop.shortcut('Digit1');
    r(0.4);
  });
  await snap('hill', () => {
    base(2);
    a('walk');
    r(1);
  });
  await snap('station', () => {
    base(3);
    a('walk');
    r(1);
  });
  await snap('marigold', () => {
    mail(0);
    r(8.9);
  });
  await snap('delivery', () => {
    r(90, () => j.air?.flight?.end >= 4.67);
    if (!(j.air?.flight?.end >= 4.67)) throw Error('No delivery');
  });
  await snap('rooftops', () => {
    mail(1);
    r(13.85);
  });
  await snap('dispatch', () => {
    ride(0);
    r(13);
  });
  await snap('city-course', () => {
    ride(0);
    r(8.25);
  });
  await snap('lost-property', () => {
    j.luggage();
    r(0.13);
    a('pursue');
    r(0.93);
    return j.phase;
  });
  await snap('window-seat', () => {
    a('back');
    base();
    a('title');
    g.start(1, true);
    r(0.3);
    j.luggage();
    r(0.52);
    walk(2.5, 20.4, -1.23);
    return j.phase;
  });
  await snap('tock', () => {
    base();
    a('go:0');
    r(5, () => j.phase === 'talk');
    r(0.85);
  });
  await snap('album', async () => {
    base(1);
    j.talk(5);
    j.play();
    r(1.12);
    const f = j.workshop;
    for (let i = 0; i < 3; i++) {
      f.shortcut('Digit' + (i + 1));
      r(25, () => f.marked === i);
      f.shortcut('Space');
      waypoint.draw();
    }
    r(1.24);
    a('walk');
    a('book');
    a('tab:1');
    r(0.5);
    const images = [...document.querySelectorAll('[data-print]')];
    await Promise.all(images.map((el) => el.decode()));
    images[0].scrollIntoView({ block: 'center', behavior: 'instant' });
    return j.world.album.prints.map((f) => f.length);
  });
  await snap('clocktower', () => {
    a('title');
    g.start();
    g.autopilot = waypoint.makeAutopilot();
    r(38, () => g.leg === 1 && g.bus.kmh > 32);
    r(2.4);
    r(100, () => g.leg === 1 && g.phase === 'open');
    g.autopilot = null;
    r(30, () => g.mode === 'dialog');
    r(0.8);
    return g.mode;
  });
  await snap('cabin', () => {
    g.choose(true);
    g.autopilot = waypoint.makeAutopilot();
    r(200, () => g.leg === 5);
    g.autopilot = null;
    g.view = 'cabin';
    r(0.43);
    return [g.leg, g.mode];
  });
  await page.keyboard.down('w');
  await snap('long-bridge', () => {
    r(3.5);
    g.view = 'chase';
    r(1.08);
    return [g.leg, g.mode, g.view];
  });
  await snap('bridge', () => {
    g.view = 'cab';
    r(0.44);
  });
  await page.keyboard.up('w');
  await page.keyboard.press('p');
  await snap('route');
  await page.keyboard.press('p');
  await snap('central', () => {
    g.view = 'chase';
    g.autopilot = waypoint.makeAutopilot();
    r(255, () => g.leg === 11 && g.bus.kmh > 32);
    r(4.5);
    return [g.leg, g.mode];
  });
  await snap('moss', () => {
    g.autopilot = null;
    g.showTitle();
    base();
    walk(2.58, 20.24);
    a('moss');
    r(1.14);
  });
  await snap('tram', () => {
    for (let i = 0; i < 6 && j.phase === 'talk'; i++) a('next');
    if (j.phase !== 'tin') throw Error('No tin tram');
    a('tin:0');
    a('tin:2');
    r(0.8);
    a('tin:go');
    r(1.76);
  });
  await snap('finch', () => {
    base();
    walk(2.58, 23.46);
    a('gazette');
    r(0.62);
  });
  await snap('pressroom', () => {
    a('news:flip');
    r(0.78);
  });
  await snap('linnet', () => {
    base();
    walk(2.58, 18.25);
    a('hatbox');
    r(0.87);
    a('hat:punchCall');
    r(1.2);
  });
  await snap('trolley', () => {
    base(3);
    walk(-8.99, 0.925, -0.29, 0.04);
    a('platform:0');
    r(7, () => j.phase === 'barrow');
    a('rail:paper');
    r(26, () => w.backStep?.phase === 'ride');
    r(1.72);
  });
  await snap('post', () => {
    r(1, () => w.backStep.paper.ready && w.backStep.paper.gauge >= -0.29);
    a('rail:throw');
    r(0.83);
    if (w.backStep.paper.score !== 1) throw Error('Missed mail at the first box');
  });
  await snap('parcel', () => {
    a('rail:camera');
    r(1.12);
  });
  await snap('waybill', () => {
    base(2);
    a('book');
    r(0.83);
  });
}
