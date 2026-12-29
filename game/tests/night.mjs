/**
 * Play night one via keyboard events, using the same speed, signal, door and
 * distance cues visible to a player. The only simulation shortcut is advancing
 * six normal 60 Hz ticks between decisions. No direct steering or bus placement.
 */
export function driveFromHud() {
  const text = (selector) => document.querySelector(selector)?.textContent ?? '';
  const held = new Set();
  const key = (code, down) => {
    if (held.has(code) === down) return;
    window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
    if (down) held.add(code);
    else held.delete(code);
  };
  const press = (code) => { key(code, true); key(code, false); };
  const pedals = (go, brake) => { key('KeyW', go); key('Space', brake); };
  const passengers = new Set();
  const stops = new Set();
  let peak = 0;
  let dark = false;
  for (let step = 0; step < 7500; step++) {
    waypoint.run(0.1);
    if (waypoint.game.autopilot) throw Error('The test driver must be disconnected');
    if (document.querySelector('.r-wrap')) {
      pedals(false, false);
      return {
        passengers: passengers.size, stops: stops.size, peak,
        figures: [...document.querySelectorAll('.r-figures span')].map((node) => node.textContent),
        rating: document.querySelector('.r-stars').getAttribute('aria-label'),
        next: text('.r-btns .primary'),
      };
    }
    if (document.querySelector('.dialog.on')) {
      passengers.add(text('.dialog.on h2'));
      press('Digit1');
      continue;
    }
    const prompt = text('.prompt.on');
    const name = text('.stop-name');
    const meta = text('.stop-meta');
    const cue = text('.cue');
    const riders = [...document.querySelectorAll('.t-name')].map((node) => node.textContent);
    const wantDark = riders.includes('The Count') && !riders.includes('Mothman');
    if (dark !== wantDark) {
      press('KeyL');
      dark = wantDark;
    }
    if (prompt.includes('Open doors')) {
      pedals(false, false);
      press('KeyE');
      stops.add(name);
      continue;
    }
    if (!/^\d+ m/.test(meta)) {
      pedals(false, false);
      if (/Auto-close|End shift|Close doors/.test(prompt)) press('KeyE');
      continue;
    }

    const speed = Number(text('.kmh'));
    peak = Math.max(peak, speed);
    const near = cue.match(/^Bay · ([0-9.]+) m/);
    const distance = near ? Number(near[1]) : parseInt(meta, 10);
    const light = cue.match(/^(?:Stop|Amber) · (\d+) m/);
    const gap = light ? Math.min(distance, Math.max(Number(light[1]) - 2, 0)) : distance;
    // Make a short sprint for the Professor, then hold 55 for the officer.
    const bridge = name === 'Lighthouse Point' && distance > 36;
    const cruise = bridge ? (distance > 235 ? 93 : 55) : 41;
    const stoppingSpeed = gap < 0.9 ? 0 : Math.max(4, Math.sqrt(4.3 * (gap - 0.7)) * 3.6);
    const target = Math.min(cruise, stoppingSpeed);
    pedals(speed + 1 < target, speed > target + 1 || target === 0);
  }
  throw Error(`Shift stalled at ${text('.stop-name')} · ${text('.stop-meta')} · ${text('.prompt')}`);
}
