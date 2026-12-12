/* "Moon Slash" — a lone swordsman on a ridge under a giant moon, cherry petals riding the wind.
   Every few beats the blade flashes and cuts the air clean — petals and all. Tap to strike. */
ASCII.register('moon-slash', (() => {
  const { clamp, mix, h01, noise, fbm } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 140, ROWS = 56, MX = 102, MY = 15, MR = 11;
  // cloaked swordsman (outline is rim-lit, interior occludes what's behind); blade drawn separately
  const FIG = [
    '        .--.        ',
    '       /    \\       ',
    '   SSSS\\____/       ',
    '        /  \\        ',
    '       /|  |\\       ',
    '      / |  | \\      ',
    '     /  |  |  \\     ',
    '    /   |  |   \\    ',
    '   /    |__|    \\   ',
    '  /____/    \\____\\  ',
    '      /      \\      ',
    '     /        \\     ',
    '    /          \\    ',
    "   '            '   ",
  ];
  const FX = 18, FY = 30, HAND = [15, 6];
  const PET = ['*', '`', ',', "'", '~', '.'];

  // static layers (computed once)
  const ridgeA = new Float32Array(COLS), ridgeB = new Float32Array(COLS), hill = new Float32Array(COLS);
  for (let x = 0; x < COLS; x++) {
    ridgeA[x] = 31 + (fbm(x * 0.03, 1.2, 5) - 0.5) * 46;
    ridgeB[x] = 39 + (fbm(x * 0.05, 7.7, 4) - 0.5) * 28;
    const d = (x - 28) / 34; hill[x] = 44 + d * d * 9;
  }

  function petal(edge) {
    return { x: edge ? -2 - Math.random() * 20 : Math.random() * COLS, y: Math.random() * ROWS, z: 0.4 + Math.random() * 0.8,
      ph: Math.random() * 6, vx: 0, vy: 0, cut: 0 };
  }
  function init(S) { S.time = 0; S.next = 1.5; S.slash = null; S.flash = 0; S.p = []; for (let i = 0; i < 170; i++) S.p.push(petal(false)); }

  function strike(S, px, py) {
    const ang = (Math.random() - 0.5) * 0.7 + (Math.random() < 0.5 ? 0.22 : -0.22);
    const dx = Math.cos(ang), dy = Math.sin(ang) * 0.5;
    S.slash = { x: px, y: py, dx, dy, t: 0 };
    S.flash = 1;
    for (const p of S.p) {
      // distance from petal to the line (in row units, columns squashed)
      const ox = (p.x - px) * 0.5, oy = p.y - py, nx = -dy, ny = dx * 0.5, nl = Math.hypot(nx, ny);
      const dist = (ox * nx + oy * ny) / nl;
      if (Math.abs(dist) < 2.2 && !p.cut) { p.cut = 1.4; p.vy += Math.sign(dist || 1) * 9; p.vx += 6; }
    }
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.time == null) init(S);
    const dt = Math.min(I.dt, 0.1);
    S.time += dt; const T = S.time;
    if (I.taps.length) { const tp = I.taps[0]; strike(S, tp.x, tp.y); S.next = T + 4; }
    else if (T > S.next) { strike(S, 40 + Math.random() * 60, 14 + Math.random() * 26); S.next = T + 3.5 + Math.random() * 1.5; }
    S.flash = Math.max(0, S.flash - dt * 3.5);
    const fl = S.flash;

    // sky
    for (let y = 0; y < ROWS; y++) {
      const k = y / ROWS;
      const R = mix(6, 44, k) + fl * 40, G = mix(6, 22, k) + fl * 40, B = mix(28, 70, k) + fl * 50;
      for (let x = 0; x < COLS; x++) {
        const s = h01(x, y);
        if (s > 0.988 && y < 30) g.set(x, y, s > 0.997 ? '+' : '.', 200, 200, 255, 0);
        else if (k > 0.35) g.set(x, y, ramp(0.03 + (k - 0.35) * 0.06), R, G, B, -1);
      }
    }
    // moon + halo
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const d = Math.hypot((x - MX) * 0.5, y - MY);
      if (d < MR) {
        const cr = fbm(x * 0.09, y * 0.16, 4), limb = Math.sqrt(1 - (d / MR) ** 2);
        const v = clamp(0.5 + 0.35 * limb - (cr - 0.5) * 0.9);
        g.set(x, y, ramp(0.45 + v * 0.5), 255 * v + 20, 236 * v + 18, 210 * v + 10, 2);
      } else if (d < MR + 9) {
        const v = Math.pow(1 - (d - MR) / 9, 2) * 0.32;
        g.set(x, y, ramp(v * 0.5), 250, 230, 210, 1);
      }
    }
    // far ridge, near ridge, foreground hill
    for (let x = 0; x < COLS; x++) {
      for (let y = Math.ceil(ridgeA[x]); y < ROWS; y++) g.set(x, y, ramp(0.06), 34, 26, 60, 3);
      g.set(x, Math.ceil(ridgeA[x]), '_', 70, 60, 110, 3);
      for (let y = Math.ceil(ridgeB[x]); y < ROWS; y++) g.set(x, y, ramp(0.04), 20, 14, 36, 4);
      g.set(x, Math.ceil(ridgeB[x]), '-', 60, 46, 90, 4);
      for (let y = Math.ceil(hill[x]); y < ROWS; y++) g.set(x, y, ' ', 0, 0, 0, 5);
      g.set(x, Math.ceil(hill[x]), x % 3 ? '"' : "'", 90, 70, 120, 5);
    }
    // swordsman, rim-lit by the moon; scarf streams in the wind, blade catches the flash
    for (let r = 0; r < FIG.length; r++) {
      const row = FIG[r], a = row.search(/\S/), b = row.length - 1 - [...row].reverse().join('').search(/\S/);
      for (let i = a; i <= b; i++) g.set(FX + i, FY + r, ' ', 0, 0, 0, 8);          // occlude
      for (let i = 0; i < row.length; i++) {
        const c = row[i]; if (c === ' ') continue;
        if (c === 'S') { const w = Math.sin(T * 9 - i * 0.9); g.set(FX + i - (w > 0.3 ? 1 : 0), FY + r + (w < -0.5 ? 1 : 0), w > 0 ? '~' : '-', 200, 60, 80, 9); continue; }
        const lit = i > row.length / 2 ? 1 : 0.6;                                   // moon is to the right
        g.set(FX + i, FY + r, c, 190 * lit + 40, 170 * lit + 30, 230 * lit + 25, 9);
      }
    }
    {
      const hx = FX + HAND[0], hy = FY + HAND[1], v = 0.7 + 0.3 * Math.sin(T * 2) + fl * 0.6;
      g.set(hx, hy, '=', 160, 140, 120, 10); g.set(hx + 1, hy, '=', 160, 140, 120, 10);
      for (let k = 2; k < 32; k++) {
        const y = hy + Math.round(k * 0.14), glint = Math.exp(-((k - ((T * 14) % 60)) ** 2) / 6);
        const b = Math.min(1, v + glint);
        g.set(hx + k, y, k === 31 ? '>' : (Math.round((k - 1) * 0.14) !== Math.round(k * 0.14) ? '\\' : '-'), 200 * b + 40, 215 * b + 35, 255, 10);
      }
    }
    // petals
    const wind = 7 + 5 * noise(T * 0.25, 0.3);
    for (const p of S.p) {
      p.ph += dt * (2 + p.z * 2);
      if (p.cut > 0) { p.cut -= dt; p.vy *= 0.92; p.vx *= 0.95; }
      p.x += (wind * p.z + Math.sin(p.ph) * 2 + p.vx) * dt;
      p.y += (1.4 * p.z + Math.cos(p.ph * 0.7) * 0.8 + p.vy * 0.5) * dt;
      p.vy *= 0.97;
      if (p.x > COLS + 2 || p.y > ROWS + 1 || (p.cut < 0 && p.cut > -1)) Object.assign(p, petal(true), { y: Math.random() * ROWS * 0.8 });
      const ch = p.cut > 0 ? (p.vy > 0 ? ',' : '`') : PET[(p.ph | 0) % PET.length];
      const b = 0.5 + p.z * 0.5;
      g.set(p.x, p.y, ch, 255 * b, 150 * b + 30, 190 * b + 20, p.z > 0.9 ? 9 : 6);
      if (p.cut > 0) g.set(p.x - 1, p.y - Math.sign(p.vy), "'", 255 * b, 160 * b, 200 * b, 6);
    }
    // the slash: draws out fast, then lingers and fades
    if (S.slash) {
      const s = S.slash; s.t += dt;
      const grow = clamp(s.t / 0.09), fade = clamp(1 - (s.t - 0.09) / 0.7);
      if (fade <= 0) S.slash = null;
      else {
        const L = 170 * grow, ch = Math.abs(s.dy) < 0.08 ? '-' : s.dy > 0 ? '\\' : '/';
        for (let k = -L / 2; k < L / 2; k += 0.5) {
          const x = s.x + s.dx * k, y = s.y + s.dy * k;
          const edge = 1 - Math.abs(k) / (L / 2 + 1);
          g.set(x, y, ch, 230 * fade + 25, 245 * fade + 10, 255 * fade, 10);
          if (edge > 0.3) { g.set(x, y - 1, ramp(0.2 * fade * edge), 160, 200, 255, 9); g.set(x, y + 1, ramp(0.2 * fade * edge), 160, 200, 255, 9); }
        }
      }
    }
  }

  return { cols: COLS, rows: ROWS, still: 1.62, sim: true, frame, weight: 'bold', wide: true, hint: 'tap to strike',
    bloom: { strength: 1.35, knee: 0.34, weights: [0.65, 0.95, 0.85, 0.6], exposure: 1.1, spread: 1.25 } };
})());
