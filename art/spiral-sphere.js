/* "Spiral Sphere" — a howling ball of compressed wind spun up in an open palm, bands of energy
   winding into a white-hot core. Hold to charge it; let go to release the blast. */
ASCII.register('spiral-sphere', (() => {
  const { clamp, mix, h01, noise } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 120, ROWS = 56, CX = COLS / 2, CY = ROWS / 2 - 1, R0 = 10.5;

  function init(S) { S.c = 0; S.time = 0; S.waves = []; S.held = false; S.parts = []; S.auto = 0;
    for (let i = 0; i < 160; i++) S.parts.push(spawn()); }
  function spawn() { const a = Math.random() * Math.PI * 2, r = 18 + Math.random() * 16; return { a, r, s: 0.6 + Math.random() * 1.2, k: Math.random() }; }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.c == null) init(S);
    const dt = Math.min(I.dt, 0.1);
    S.time += dt;
    const T = S.time;
    // charge: held pointer, or a self-running cycle when nobody's touching it
    const user = I.down || I.idle < 4;
    if (I.down) { S.c = Math.min(1, S.c + dt * 0.6); S.held = true; }
    else if (S.held) { S.held = false; if (S.c > 0.25) S.waves.push({ r: 0, p: S.c }); S.c = 0.15; }
    else if (!user) {
      S.auto += dt; const ph = S.auto % 5.5;
      if (ph < 4) S.c = mix(S.c, ph / 4, clamp(dt * 4));
      else if (S.c > 0.8) { S.waves.push({ r: 0, p: S.c }); S.c = 0.1; }
      else S.c = Math.max(0.1, S.c - dt);
    } else S.c = Math.max(0.1, S.c - dt * 0.4);
    if (I.taps.length) S.waves.push({ r: 0, p: Math.max(0.5, S.c) });

    const c = S.c, R = R0 * (1 + 0.38 * c);
    const shake = c > 0.55 ? (c - 0.55) * 2.2 : 0;
    const cx = CX + (Math.random() - 0.5) * shake * 2, cy = CY + (Math.random() - 0.5) * shake;
    const spin = T * (7 + 9 * c);

    // background: dark radial energy lines
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const X = (x - cx) * 0.5, Y = y - cy, r = Math.hypot(X, Y), th = Math.atan2(Y, X);
      if (r < R) {
        // the orb: sphere shading + two counter-wound spiral bands + hot core
        const q = r / R, nz = Math.sqrt(1 - q * q);
        const b1 = Math.sin(th * 5 + q * 9 - spin), b2 = Math.sin(th * 3 - q * 7 + spin * 0.7);
        const core = Math.exp(-q * q * 3.2);
        let v = 0.18 + 0.32 * nz + 0.22 * b1 * (0.4 + q) + 0.12 * b2 + 0.55 * core * (0.7 + 0.5 * c);
        v = clamp(v);
        const w = clamp(core * 1.3 + (v - 0.6) * 1.2);
        g.set(x, y, ramp(clamp(0.35 + v * 0.65)), mix(70, 255, w), mix(150, 255, w), 255, 5);
      } else {
        const d = r - R;
        const halo = Math.exp(-d / (2.2 + 2 * c)) * (0.55 + 0.4 * c);
        const swirl = Math.sin(th * 6 - Math.log(r + 1) * 9 + spin * 1.3);
        const lines = swirl > 0.86 && r < R * 2.6 ? (swirl - 0.86) * 6 * clamp(1 - d / (R * 1.7)) : 0;
        const v = halo + lines * (0.5 + 0.6 * c);
        if (v > 0.04) {
          const ch = lines > halo ? (Math.abs(Math.cos(th)) > 0.6 ? '|' : Math.abs(Math.sin(th)) > 0.6 ? '-' : Math.sin(th) * Math.cos(th) > 0 ? '\\' : '/') : ramp(clamp(v * 0.6));
          g.set(x, y, ch, 60 * v + 30, 160 * v + 40, 255 * Math.min(1, v + 0.3), 2);
        } else if (h01(x, y) > 0.993) g.set(x, y, '.', 40, 60, 110, 0);
      }
    }
    // tilted orbiting rings (in front of / behind the orb)
    for (let k = 0; k < 3; k++) {
      const tilt = k * 1.05 + T * 0.35, rr = R * (1.35 + k * 0.22), sq = 0.32 + 0.1 * k, ct = Math.cos(tilt), st = Math.sin(tilt);
      for (let i = 0; i < 260; i++) {
        const a = i / 260 * Math.PI * 2 + spin * (0.5 + k * 0.15) * (k % 2 ? -1 : 1);
        const ex = Math.cos(a) * rr, ey = Math.sin(a) * rr * sq;
        const X = ex * ct - ey * st, Y = ex * st + ey * ct, front = Math.sin(a) > 0;
        if (!front && Math.hypot(X, Y) < R) continue;
        const bright = 0.45 + 0.55 * Math.max(0, Math.sin(a * 3 + T * 5));
        g.set(cx + X * 2, cy + Y, bright > 0.8 ? '*' : '~', 140 * bright + 60, 210 * bright + 40, 255, front ? 7 : 3);
      }
    }
    // particles spiralling inward
    for (const p of S.parts) {
      p.a += dt * p.s * (2 + 3 * c) * (8 / (p.r + 2));
      p.r -= dt * (5 + 14 * c) * p.s;
      if (p.r < R * 0.9) Object.assign(p, spawn());
      const X = Math.cos(p.a) * p.r, Y = Math.sin(p.a) * p.r * 0.85;
      const f = clamp(1 - (p.r - R) / 30);
      g.set(cx + X * 2, cy + Y, p.k > 0.7 ? '+' : '.', 120 * f + 60, 200 * f + 50, 255, 4);
    }
    // shockwaves
    S.waves = S.waves.filter((w) => (w.r += dt * 55) < 90);
    for (const w of S.waves) {
      const fade = clamp(1 - w.r / 90) * w.p;
      for (let i = 0; i < 360; i++) {
        const a = i / 360 * Math.PI * 2, x = cx + Math.cos(a) * w.r * 2, y = cy + Math.sin(a) * w.r;
        const n = noise(i * 0.15, w.r * 0.1);
        if (n > 0.35) g.set(x, y, n > 0.6 ? '#' : '*', 180 * fade + 60, 230 * fade + 25, 255 * fade, 8);
      }
    }
    // charge meter
    const bars = Math.round(c * 30);
    for (let i = 0; i < 30; i++) g.set(CX - 15 + i, ROWS - 2, i < bars ? '|' : '.', i < bars ? 120 + i * 4 : 30, i < bars ? 200 : 40, 255, 6);
  }

  return { cols: COLS, rows: ROWS, still: 3.2, sim: true, frame, weight: 'bold', hint: 'hold to charge · release to blast',
    bloom: { strength: 1.55, knee: 0.3, weights: [0.75, 1.0, 0.95, 0.7], exposure: 1.12, spread: 1.35 } };
})());
