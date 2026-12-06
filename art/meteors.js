/* "Meteors" — a meteor shower raking across the night sky over a dark mountain ridge,
   stars twinkling, the odd fireball flaring and breaking up.
   Tap to call down a meteor toward your pointer; they keep falling on their own. */
ASCII.register('meteors', (() => {
  const { rng, clamp, mix, fbm, noise } = ASCII.util;
  const COLS = 172, ROWS = 82, A = 0.5;
  const r = rng(88);
  const STARS = Array.from({ length: 220 }, () => ({ x: r() * COLS, y: r() * ROWS * 0.82, b: 0.35 + r() * 0.65 }));

  function spawn(S, tx, ty) {
    const fromX = -10 + r() * COLS * 0.8, big = r() < 0.14;
    const ang = tx != null ? Math.atan2(ty - 2, tx - fromX) : (0.5 + r() * 0.35);
    S.m.push({ x: tx != null ? fromX : r() * COLS, y: -2, a: tx != null ? ang : 0.5 + r() * 0.3, sp: (big ? 34 : 46) + r() * 24, len: big ? 16 : 7 + r() * 6, big, life: 1, col: big ? [255, 200, 120] : [200, 225, 255] });
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.m ??= []; S.next ??= 0.2;
    const dt = Math.min(I.dt, 0.05);
    for (const tp of I.taps) spawn(S, tp.x, tp.y);
    S.next -= dt; if (S.next <= 0) { S.next = 0.22 + r() * 0.45; spawn(S); }

    // sky gradient + faint milky-way band
    for (let y = 0; y < ROWS; y++) { const v = y / ROWS; for (let x = 0; x < COLS; x++) {
      const mw = clamp(fbm(x * 0.03 + 2, (y - x * 0.3) * 0.08, 3) - 0.45) * clamp(1 - v * 1.3);
      const b = mix(14, 2, v) + mw * 60;
      if (b > 2) g.setI(y * COLS + x, ASCII.gi(mw > 0.1 ? '·' : '·'), b * 0.7 + mw * 20, b * 0.8 + mw * 25, b + 10 + mw * 40);
    } }
    // stars
    for (const s of STARS) { const tw = 0.45 + 0.55 * Math.sin(t * 2 + s.x * 0.5 + s.y); const v = s.b * (0.65 + tw * 0.6); g.set(s.x, s.y, s.b > 0.8 ? '✦' : '·', 220 * v + 30, 228 * v + 30, 255 * v + 35, 2); }
    // mountain ridges (two layers)
    for (let layer = 0; layer < 2; layer++) {
      const baseY = ROWS - 1 - layer * 6, amp = 10 - layer * 3, sh = layer ? 26 : 10;
      for (let x = 0; x < COLS; x++) {
        const h = baseY - (noise(x * 0.05 + layer * 10, layer) * amp + noise(x * 0.17, layer) * 4);
        for (let y = h | 0; y < ROWS; y++) g.set(x, y, '█', sh, sh + 6, sh + 14, 4 + layer);
      }
    }
    // meteors
    for (const m of S.m) {
      m.x += Math.cos(m.a) * m.sp * dt; m.y += Math.sin(m.a) * m.sp * dt;
      if (m.y > ROWS + 4 || m.x > COLS + 20 || m.x < -20) { m.done = true; continue; }
      const dx = Math.cos(m.a), dy = Math.sin(m.a);
      for (let k = 0; k < m.len; k++) {
        const f = 1 - k / m.len;
        const flick = m.big ? 0.7 + 0.3 * Math.sin(t * 40 + k) : 1;
        const v = f * flick;
        const ch = k === 0 ? (m.big ? '◆' : '●') : f > 0.4 ? '*' : '·';
        g.set(m.x - dx * k, m.y - dy * k, ch, m.col[0] * v + 20, m.col[1] * v + 20, m.col[2] * v, 7);
      }
      if (m.big && r() < 0.3) g.set(m.x + (r() - 0.5) * 3, m.y + (r() - 0.5) * 3, '·', 255, 180, 90, 7); // sparks
    }
    S.m = S.m.filter((m) => !m.done);
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, wide: true, sim: true, frame, weight: 'bold',
    hint: 'tap to call down a meteor',
    bloom: { strength: 1.4, knee: 0.32, weights: [0.7, 0.95, 0.85, 0.65], exposure: 1.1, spread: 1.35 },
  };
})());
