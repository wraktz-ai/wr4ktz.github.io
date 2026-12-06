/* "Fireflies" — a summer meadow at dusk, fireflies wandering and blinking,
   with a faint grassy silhouette and a scatter of stars.
   Move the pointer and they drift toward your light; tap to make them all flash at once. */
ASCII.register('fireflies', (() => {
  const { rng, clamp, mix, noise } = ASCII.util;
  const COLS = 150, ROWS = 72, A = 0.5;
  const r = rng(321);
  const N = 95;
  const mk = () => ({ x: r() * COLS, y: r() * ROWS * 0.9, a: r() * 6.28, ph: r() * 6.28, sp: 2 + r() * 2.5, bl: 0.6 + r() * 1.2 });

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.f ??= Array.from({ length: N }, mk); S.flash ??= 0;
    const dt = Math.min(I.dt, 0.05);
    for (const _ of I.taps) S.flash = 1;
    S.flash = Math.max(0, S.flash - dt * 0.8);

    // night sky gradient + a few stars
    for (let y = 0; y < ROWS; y++) {
      const v = y / ROWS, b = mix(16, 3, v);
      for (let x = 0; x < COLS; x++) {
        if ((x * 13 + y * 7) % 23 === 0 && y < ROWS * 0.6 && ((x * 7 + y * 5) % 5 === 0)) {
          const tw = 0.5 + 0.5 * Math.sin(t * 2 + x + y);
          g.setI(y * COLS + x, ASCII.gi('.'), 120 * tw + 20, 130 * tw + 20, 160 * tw + 30);
        } else if (b > 2) g.setI(y * COLS + x, ASCII.gi('·'), b * 0.5, b * 0.6, b);
      }
    }
    // grass silhouette along the bottom
    for (let x = 0; x < COLS; x++) {
      const hgt = 3 + (noise(x * 0.3, 7) * 7 | 0);
      const bend = Math.sin(t * 1.1 + x * 0.2) * 1.2;
      for (let k = 0; k < hgt; k++) {
        const y = ROWS - 1 - k; const bx = x + bend * (k / hgt);
        g.set(bx, y, k > hgt - 2 ? '\\' : '|', 12, 40 + k * 3, 16, 4);
      }
    }
    // fireflies
    for (const f of S.f) {
      // wander via steering noise
      f.a += (noise(f.x * 0.05 + t * 0.2, f.y * 0.05) - 0.5) * 2.2 * dt * 6;
      let vx = Math.cos(f.a) * f.sp, vy = Math.sin(f.a) * f.sp * 0.7 - 0.4;
      if (I.over) { const dx = I.x - f.x, dy = I.y - f.y, d = Math.hypot(dx, dy) + 1e-3; const pull = clamp(1 - d / 60) * 10; vx += dx / d * pull; vy += dy / d * pull; }
      f.x += vx * dt; f.y += vy * dt;
      if (f.x < 0) f.x += COLS; if (f.x >= COLS) f.x -= COLS;
      if (f.y < 2) f.y = 2; if (f.y > ROWS - 2) f.y = ROWS - 4;
      const blink = clamp(Math.sin(t * f.bl + f.ph) * 0.32 + 0.64 + S.flash);
      const b = blink * blink;
      if (b < 0.08) continue;
      const R = mix(150, 240, b), G = 255 * b + 45, B = mix(30, 120, b) * 0.4;
      g.set(f.x, f.y, b > 0.6 ? '✦' : '•', R, G, B, 6);
      if (b > 0.5) { const h = (b - 0.5) * 2;             // soft glow halo
        g.set(f.x + 1, f.y, '·', R * 0.4 * h, G * 0.4 * h, B, 5); g.set(f.x - 1, f.y, '·', R * 0.4 * h, G * 0.4 * h, B, 5);
        g.set(f.x, f.y - 1, '·', R * 0.4 * h, G * 0.4 * h, B, 5); g.set(f.x, f.y + 1, '·', R * 0.4 * h, G * 0.4 * h, B, 5);
      }
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 3, sim: true, frame, weight: 'bold',
    hint: 'move to gather them · tap to make them flash',
    bloom: { strength: 1.5, knee: 0.3, weights: [0.7, 1.0, 0.85, 0.6], exposure: 1.1, spread: 1.4 },
  };
})());
