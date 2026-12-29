// A stills and motion-picture unit for the actual running game. Only active
// in development. The initial shift and every take advance identical 60 Hz
// inputs, with the existing sightline, shadow, water, lighting and lens passes.
import { shift } from '../../tests/through-harness.mjs';
import { mount } from '../../tests/album-soundstage.mjs';

export async function studio(width, height, doWork, deviceScaleFactor = 1, fixedBuild = true) {
  await shift(
    async (page, url) => {
      await mount(page);
      await page.addInitScript(() => {
        try {
          localStorage.setItem(
            'waypoint-profile-v1',
            JSON.stringify({
              settings: { muted: true, radio: false, touch: false, announce: false, eco: false, reduced: false },
            }),
          );
        } catch {}
      });
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.waypoint);
      await page.evaluate(async () => {
        await document.fonts.ready;
        const { city: c, THREE: T, renderer: m, run, input, composer } = window.waypoint;
        const original = c.start.bind(c);
        const print = composer.passes.at(-1);
        const optics = print.frame.bind(print);
        let seed = 7,
          d,
          anchor,
          eye;
        c.training = c.steering = true;
        c.start = (...args) => {
          args[2] ??= seed;
          return original(...args);
        };
        print.frame = (camera, focus, iris, vig) =>
          optics(camera, eye?.focus ?? focus, eye?.iris ?? iris, eye?.vignette ?? vig);
        const set = () => {
          const view = d.sightlines.view.bind(d.sightlines);
          d.sightlines.view = (cam, len) => {
            const lens = eye?.lens;
            if (lens) {
              const { model: m } = c.street;
              const [x, y, z, a, b, f, fov, roll = 0] = lens;
              const position = (x, y, z, mode) => {
                const out = new T.Vector3(x, y, z);
                if (mode === 'keepsake' || mode === 'face') {
                  // One fixed position in the cabin, with a focus pull to a
                  // real moving prop or face. Offset in metres along coach axes.
                  const guest = d.coach.extra?.passenger.fig;
                  const node = mode === 'keepsake' ? guest?.extras.item : guest?.head;
                  if (!node) throw Error('Missing passenger lens target ' + mode);
                  m.cabin.updateWorldMatrix(true, false);
                  const base = node.getWorldPosition(new T.Vector3());
                  return out.add(m.cabin.worldToLocal(base)).applyMatrix4(m.cabin.matrixWorld);
                }
                if (mode === 'bird') {
                  // The lead bird is the only adult with this span in the
                  // east pool. Never assume a fixed GPU instance index.
                  const flock = d.voyage.performance?.worlds?.world?.site.root.getObjectByName('White flight');
                  const pose = new T.Matrix4();
                  const point = new T.Vector3();
                  for (let i = 0; flock && i < flock.count; i++) {
                    flock.getMatrixAt(i, pose);
                    point.setFromMatrixPosition(pose);
                    if (point.x > 4 && point.x < 37 && Math.abs(pose.getMaxScaleOnAxis() - 1.08) < 0.001)
                      return out.add(point);
                  }
                  throw Error(`No egret in view at ${c.night.frame?.time}s`);
                }
                if (mode === 'seed') {
                  const node = c.night.wish?.subject;
                  if (!node) throw Error('Missing seed lens target');
                  const base = node.localToWorld(new T.Vector3(0, 0.038, 0));
                  return out.add(m.cabin.worldToLocal(base)).applyMatrix4(m.cabin.matrixWorld);
                }
                if (mode === 'stage') return out;
                if (mode === 'origin') return out.add(anchor);
                if (mode === 'fixed') return out.add(new T.Vector3(d.bus.x, d.bus.y, d.bus.z));
                const node =
                  mode === 'driver'
                    ? m.attendant.root
                    : mode === 'body'
                      ? m.body
                      : mode === 'cabin'
                        ? m.cabin
                        : m.root;
                node.updateWorldMatrix(true, false);
                return out.applyMatrix4(node.matrixWorld);
              };
              cam.position.copy(position(x, y, z, eye.space));
              cam.up.set(0, 1, 0);
              cam.lookAt(position(a, b, f, eye.targetSpace ?? eye.space));
              if (roll) cam.rotateZ(roll);
              cam.fov = fov;
              cam.layers.set(0);
              cam.updateProjectionMatrix();
              cam.updateMatrixWorld(true);
              m.setDriverView(eye.cockpit ?? eye.space === 'driver');
              len = eye.clearance ?? 0;
            }
            view(cam, len);
          };
        };
        function state() {
          const f = c.night?.frame,
            p = c.night.conductor;
          return {
            id: f?.number,
            name: f?.destination,
            preview: f?.preview,
            t: f?.time,
            duration: f?.duration,
            blend: f?.blend,
            fps: [m.domElement.width, m.domElement.height],
            operations: m.info.render.calls,
            x: d.bus.x,
            y: d.bus.y,
            z: d.bus.z,
            yaw: d.bus.yaw,
            clock: d.time,
            road: d.roadTime,
            speed: d.bus.v,
            index: d.index,
            line: d.line?.code,
            live: c.live,
            warning: p?.warning,
            people: d.coach.people.length,
            wheel: d.relief.position,
            carried: !!c.night.saloon?.seated,
          };
        }
        async function board(s) {
          seed = s.seed ?? 7;
          eye = null;
          if (c.night.shelf.open) c.night.shelf.hide();
          if (c.active) c.quit();
          input.stick.forward = input.stick.right = input.stick.back = input.lookX = input.lookY = 0;
          if (s.record) {
            c.night.board({
              route: s.line ?? 0,
              sky: s.sky ?? 2,
              role: s.ride === false ? 'drive' : 'seat',
              number: s.record,
              mode: 'once',
              from: s.from ?? 0,
            });
            await c.night.conductor.ready;
          } else {
            c.start(
              s.line ?? 0,
              s.sky ?? 2,
              seed,
              undefined,
              false,
              s.ticket ?? 'local',
              false,
              s.pattern ?? 'local',
            );
            c.act(s.action ?? 'bags');
          }
          d = c.duty;
          set();
          c.minimal = true;
          c.view = 2;
          if (s.actions) {
            let last = 0;
            for (const [time, op] of s.actions ?? []) {
              if (time < last || time > s.at) throw Error('Invalid blocking');
              run(time - last);
              if (op.startsWith('input ')) Object.assign(input.stick, JSON.parse(op.slice(6)));
              else if (op.startsWith('night ')) c.night.command(op.slice(6));
              else c.act(op);
              last = time;
            }
            run(s.at - last);
          } else run(s.at ?? 31);
          if (s.seek !== undefined) {
            const p = c.night.conductor;
            p.seek(s.seek < 1 ? s.seek * p.frame.duration : s.seek);
            run(1 / 60);
          }
          if (s.look) c.night.saloon.look(s.look);
          if (s.prep)
            s.prep.forEach(([k, t]) => {
              if (typeof k === 'string') c.act(k);
              else Object.assign(input.stick, k);
              run(t);
            });
          anchor = new T.Vector3(d.bus.x, d.bus.y, d.bus.z);
          if (!c.live || (s.record && s.at > 9 && c.night.frame?.number !== s.record))
            throw Error('Could not start take ' + JSON.stringify(state()));
          return state();
        }
        async function switchTo(record, seek) {
          const p = c.night.conductor;
          p.select(record, 'once');
          await p.ready;
          run(2);
          const f = p.frame;
          if (!f || f.number !== record) throw Error('no frame ' + record);
          p.seek(seek < 1 ? seek * f.duration : seek);
          run(1 / 60);
          return state();
        }
        function take(options = {}, frames = 0, format = 'image/webp', quality = 0.86) {
          eye = options;
          c.view = eye.view ?? (eye.lens ? 2 : 0);
          if (eye.look) [input.lookX, input.lookY] = eye.look;
          if (frames) run(frames / 60);
          window.waypoint.draw();
          if (!format) return state();
          const image = m.domElement.toDataURL(format, quality);
          if (!image.startsWith('data:' + format + ';')) throw Error('Unsupported output ' + format);
          return image.slice(image.indexOf(',') + 1);
        }
        Object.assign(window, { film: { board, take, switchTo, state } });
      });
      await doWork(page);
    },
    { viewport: { width, height }, deviceScaleFactor },
    fixedBuild,
  );
}
