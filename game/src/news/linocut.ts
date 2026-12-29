// An impression is 180 × 110 points. Cut one block per district and
// use the same impression in Finch's hands and on the player's copy.
const ink = '#212932',
  tint = '#477277',
  rub = '#b94b32',
  page = '#f4dfb5';
const blocks: HTMLCanvasElement[] = [];
const urls: string[] = [];
export function engraving(n: number, s = 3) {
  if (s === 3 && blocks[n]) return blocks[n];
  const canvas = document.createElement('canvas');
  canvas.width = 180 * s;
  canvas.height = 110 * s;
  const c = canvas.getContext('2d')!;
  c.scale(s, s);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const path = (d: string, colour = ink, width = 0) => {
    const p = new Path2D(d);
    if (width) {
      c.lineWidth = width;
      c.strokeStyle = colour;
      c.stroke(p);
    } else {
      c.fillStyle = colour;
      c.fill(p);
    }
  };
  const box = (x: number, y: number, w: number, h: number, f = ink) => {
    c.fillStyle = f;
    c.fillRect(x, y, w, h);
  };
  const oval = (x: number, y: number, r: number, h = r, f = ink, a = 0) => {
    c.fillStyle = f;
    c.beginPath();
    c.ellipse(x, y, r, h, a, 0, 2 * Math.PI);
    c.fill();
  };
  const translated = (x: number, y: number, f: () => void, a = 0, k = 1) => {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(k, k);
    f();
    c.restore();
  };
  const bird = (x: number, y: number) => translated(x, y, () => path('M-8 -1Q-4 -3 0 1Q4 -4 8 -3Q3 -3 0 4Q-4 0 -8 -1'));
  const { sin, cos } = Math;
  box(0, 0, 180, 110, page);
  box(1, 1, 178, 108, ink);
  box(2, 2, 176, 106, page);
  c.save();
  c.beginPath();
  c.rect(4, 4, 172, 102);
  c.clip();
  // The sky is cut away in narrow rows. No gradients in a two-pass print.
  for (let i = 0; i < 28; i++) {
    const y = i * 2.5,
      a = 6 * cos(i * 2.84);
    path(`M${a} ${y}l180 -1l4 ${2.4 - 0.069 * i}l-160 .4z`, tint);
  }
  oval(n === 1 || n === 3 ? 44 : 129, 32, 22, 22, page);
  oval(n === 1 || n === 3 ? 44 : 129, 32, 19, 19, rub);
  for (let i = 0; i < 4; i++) {
    const x = 29 + i * 43,
      y = 12 + cos(13.54 * i) * 8;
    translated(x, y, () => path('M-21 1 Q-12 -2 -6 -1 Q-2 -8 5 -4 L8 -2 Q16 -3 20 1 L-21 2', page));
  }
  path('M-2 68L25 36L40 55L66 44L91 62L110 44L154 27L184 47V89H0Z', tint);
  for (let i = 0; i < 19; i++) {
    const x = i * 10,
      y = 62 + 8 * sin(i * 1.8);
    translated(x, y, () => {
      path('M-5 12V-2L-8 -1L-1 -10L8 -2L5 -2V15Z');
      box(-3, -2, 3, 5, page);
      box(0, 6, 2, 4, page);
      box(2, -12, 2, 7);
    });
  }
  box(0, 72, 180, 35, ink);
  for (let i = 0; i < 85; i++) {
    const x = 88 + 92 * sin(i * 8.87),
      y = 73 + ((i * 7.379) % 31);
    path(`M${x} ${y}l${(i % 4) + 5} -.8 l4 .9l-6 .4Z`, i % 4 === 0 ? page : tint);
  }
  if (n === 0) {
    path('M5 18 Q67 53 176 40', ink, 1.2);
    for (let i = 0; i < 12; i++) {
      const x = i * 16;
      path(`M${x} ${16 + 0.521 * x - 0.00213 * x * x}l10 1l-5 10z`, i % 2 ? ink : rub);
    }
    bird(118, 26);
    bird(140, 18);
    translated(78, 55, () => {
      path('M-31 57L-31 10L-45 -12L-28 -14L-26 -27L0 -48L24 -27L27 -13L43 -11L29 10L33 55Z');
      path('M-36 -11L0 -44L35 -11L18 -20L0 -31Z', rub);
      box(-2, -59, 3, 25);
      path('M0 -56H18L13 -52L19 -49H0Z', rub);
      box(-27, 20, 55, 38, tint);
      for (let i = -2; i <= 2; i++) {
        const x = i * 11;
        box(x - 3, 18, 5, 41);
        oval(x - 0.5, 26, 1.8, 3, page);
        box(x - 2, 26, 3, 8, page);
      }
      oval(0, 3, 29, 28, page);
      oval(0, 3, 27, 26);
      oval(0, 3, 24, 23, page);
      for (let i = 0; i < 12; i++) translated(0, 3, () => box(-1, -22, 2, 4), (i * Math.PI) / 6);
      path('M2 3L-15 -3L-1 6L17 -9Z');
      oval(0, 3, 3.4, 3.4, rub);
    });
    translated(
      138,
      65,
      () => {
        box(-16, -4, 33, 20, page);
        box(-15, -3, 31, 18, ink);
        box(-12, 1, 25, 10, page);
        path('M-17 -3L-10 -15H10L17 -3Z', rub);
        path('M-13 -3L-8 -12H8L13 -3Z', page);
        c.fillStyle = ink;
        c.font = 'bold 9px Georgia, serif';
        c.fillText('60 s', -8, 9);
      },
      0.127,
    );
  } else if (n === 1) {
    bird(28, 31);
    bird(65, 22);
    bird(35, 11);
    translated(142, 37, () => {
      path('M-16 41L-7 -4H7L17 41Z');
      path('M-12 31L-4 -3H4L8 37Z', page);
      path('M-9 15L6 11L9 21L-11 26Z', rub);
      box(-9, -17, 18, 14);
      box(-6, -14, 12, 8, page);
      box(-12, -5, 24, 3);
      path('M-10 -17L1 -25L11 -17Z');
      path('M-7 -14L-100 -5L-100 8L-6 -7Z', page);
    });
    translated(73, 72, () => {
      path(
        'M-57 -5Q-41 -34 -4 -26C22 -22 31 3 53 2Q51 -9 41 -11Q55 -14 60 -5Q66 -15 76 -13Q69 -6 67 1Q55 19 11 21L-42 22Q-63 18 -57 -5Z',
        page,
      );
      path(
        'M-55 -5Q-41 -31 -5 -24C23 -20 31 5 56 4Q51 -9 47 -10Q55 -11 60 -2Q64 -11 73 -12L65 1Q46 20 10 19L-42 20Q-60 15 -55 -5Z',
      );
      path('M-55 4Q-38 -10 -21 5Q-15 10 0 9Q-9 22 -41 18Q-51 15 -55 4Z', page);
      for (let i = 0; i < 6; i++) path(`M${-49 + i * 5} ${i < 4 ? 3 : 5}q0 6 9 14`, ink, 1.1);
      oval(-12, -4, 4, 4, page);
      oval(-11, -4, 2);
      path('M-28 -23Q-25 -41 -35 -44Q-25 -46 -25 -34Q-24 -44 -12 -43Q-23 -40 -24 -23', tint);
      path('M-5 4Q12 22 23 10Q8 7 4 0', tint);
    });
  } else if (n === 2) {
    bird(138, 42);
    bird(159, 21);
    translated(
      89,
      61,
      () => {
        path('M-8 -26C10 -48 -40 -42 -37 -57Q-21 -47 -10 -48Q11 -41 -2 -26Z', ink);
        path('M-29 -8C-42 2 -57 -45 -70 -24L-76 -26C-63 -19 -67 18 -34 15Z');
        path('M21 -7C68 -44 75 12 33 16L27 9C55 6 61 -25 26 -1Z');
        path('M-15 15Q-13 37 -35 32L-45 20L-47 24Q-65 44 -44 42L-39 41L-37 46L-10 46L-9 22Z');
        path('M7 13L13 41L42 35L39 30L48 29Q61 27 40 19L22 27L18 12Z');
        oval(0, 2, 39, 29);
        oval(-2, 1, 35, 26, rub);
        path('M-36 -16L-16 -29L-11 -31V-37H9V-30L35 -16ZM-39 -15H38L28 -11H-37Z');
        path('M-27 -20Q-5 -34 18 -22L-12 -24Z', page);
        for (const x of [-21, -6, 10]) {
          box(x, -6, 11, 15);
          box(x + 2, -5, 7, 12, page);
          box(x + 5, -5, 1, 12);
          box(x, 0, 10, 1);
        }
        path('M-32 12Q0 29 33 12L27 19Q0 32 -28 18Z', ink);
      },
      -0.166,
    );
  } else if (n === 3) {
    bird(27, 13);
    bird(36, 23);
    path('M125 102V8H128V102ZM104 19L143 9L156 22H151L145 43H109Z');
    path('M110 21L148 19L142 39H115Z', page);
    box(128, 19, 2, 22);
    path('M132 101L161 73L178 71V105ZM120 74H178V80H119Z');
    translated(
      82,
      65,
      () => {
        for (let i = 0; i < 6; i++) box(-71, 4 * i - 10, 43 - 2 * i, 1.6, i % 2 ? page : ink);
        box(-39, -23, 79, 47);
        box(-36, -21, 73, 42, page);
        path('M-35 -18L0 6L36 -18L0 10Z');
        path('M-36 21L-12 1M36 21L12 1', ink, 2);
        oval(0, 6, 7, 7, rub);
        oval(0, 6, 4, 4, page);
        oval(0, 6, 3, 3, rub);
      },
      -0.242,
    );
  } else {
    // The extra carries a woodcut of the paper's newest member.
    translated(87, 50, () => {
      path('M-52 58L-45 38L-16 24H15L39 36L44 58Z');
      path('M-26 -23H26Q40 -23 40 -10V14Q40 28 26 28H-26Q-40 28 -40 14V-10Q-40 -23 -26 -23Z');
      path('M-26 -20H26Q37 -20 37 -10V14Q37 25 26 25H-26Q-37 25 -37 14V-10Q-37 -20 -26 -20Z', page);
      path('M-25 -17H25Q34 -17 34 -9V13Q34 22 25 22H-25Q-34 22 -34 13V-9Q-34 -17 -25 -17Z', tint);
      for (const d of [-1, 1]) {
        oval(d * 14, 3, 8, 11, ink);
        oval(d * 14, 3, 5.5, 8, page);
        box(d * 27 - 1.5, 13, 3, 2);
      }
      path('M-26 -30L-5 -44L28 -34L24 -14H-24Z');
      path('M-24 -28L-4 -41L25 -33L23 -20H-22Z', tint);
      oval(0, -15, 29, 4);
      path('M-9 14Q0 18 9 14Q0 23 -9 14Z', page);
      path('M-18 -31L18 -31L15 -29L-15 -29ZM-13 -27H13L10 -25H-10Z', page);
      oval(0, -29, 7, 7);
      oval(0, -29, 5, 5, page);
      path('M-3 -32L0 -30L4 -33L1 -28H-1Z');
      path('M-20 28H24L-3 52Z', tint);
      path('M-22 34L25 28L21 39L-19 42Z', rub);
      path('M4 49L58 -17L65 -17L68 -8L12 54L0 58Z', page);
      path('M9 49L57 -12L63 -7L13 54L1 57Z');
      oval(39, 23, 11, 8);
    });
  }
  c.restore();
  if (s === 3) blocks[n] = canvas;
  return canvas;
}
export const blockPrint = (n: number) => (urls[n] ??= engraving(n).toDataURL('image/png'));
