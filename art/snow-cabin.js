/* "Snow Cabin" — a log cabin tucked between the pines on a winter night, windows glowing amber,
   coloured lights along the eaves and woodsmoke curling into the snowfall. Drag to push the wind; tap for a gust. */
ASCII.register('snow-cabin', (() => {
  const { clamp, mix, h01, noise, fbm } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 140, ROWS = 56, GROUND = 44;
  const CAB = { x: 74, w: 34, wallTop: 34, base: 45 };
  const BULBS = [[255, 60, 60], [80, 230, 110], [255, 200, 60], [80, 150, 255], [230, 90, 255]];
  const TREES = [[8, 46, 15], [20, 44, 18], [33, 46, 13], [50, 44, 16], [62, 47, 11], [118, 45, 15], [130, 44, 18], [112, 49, 9]];

  const hillA = new Float32Array(COLS), hillB = new Float32Array(COLS);
  for (let x = 0; x < COLS; x++) { hillA[x] = 30 + (fbm(x * 0.025, 3.1, 4) - 0.5) * 14; hillB[x] = GROUND + (fbm(x * 0.06, 8.3, 3) - 0.5) * 3; }

  function flake(any) { return { x: Math.random() * (COLS + 40) - 20, y: any ? Math.random() * ROWS : -1 - Math.random() * 5, z: Math.random(), ph: Math.random() * 6 }; }
  function init(S) { S.time = 0; S.wind = 0; S.gust = 0; S.f = []; S.smoke = []; for (let i = 0; i < 420; i++) S.f.push(flake(true)); }

  function tree(g, cx, by, h) {
    // stacked tiers of a pine, snow on the upper edge of each tier
    for (let r = 0; r < h; r++) {
      const y = by - h + r, tier = r % 4, w = Math.round((r / h) * (h * 0.45) + tier * 0.6 + 1);
      for (let i = -w; i <= w; i++) {
        const edge = Math.abs(i) >= w - 1;
        const snowy = tier === 0 || (edge && h01(cx + i, y) > 0.5);
        if (snowy) g.set(cx + i, y, h01(i, y) > 0.5 ? '*' : '^', 200, 215, 240, 4);
        else g.set(cx + i, y, i < 0 ? '/' : i > 0 ? '\\' : 'A', 20, 70 + 20 * h01(i, r), 50, 4);
      }
    }
    g.set(cx, by, '|', 90, 60, 40, 4); g.set(cx, by + 1, '|', 90, 60, 40, 4);
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.time == null) init(S);
    const dt = Math.min(I.dt, 0.1);
    S.time += dt; const T = S.time;
    if (I.down) S.wind += I.dx * 0.4;
    if (I.taps.length) S.gust = 1;
    S.gust = Math.max(0, S.gust - dt * 0.6);
    const baseWind = (noise(T * 0.15, 2) - 0.5) * 6;
    S.wind = mix(S.wind, baseWind, clamp(dt * 0.6));
    const wind = S.wind + S.gust * 22;

    // sky
    for (let y = 0; y < GROUND; y++) {
      const k = y / GROUND;
      for (let x = 0; x < COLS; x++) {
        const s = h01(x, y);
        if (s > 0.986 && y < 26) { const tw = 0.6 + 0.4 * Math.sin(T * 2 + s * 700); g.set(x, y, s > 0.996 ? '+' : '.', 200 * tw, 210 * tw, 255 * tw, 0); }
        else if (k > 0.4) g.set(x, y, ramp(0.02 + (k - 0.4) * 0.05), 30, 36, 70, -1);
      }
    }
    // moon
    for (let y = 2; y < 14; y++) for (let x = 14; x < 42; x++) {
      const d = Math.hypot((x - 28) * 0.5, y - 7);
      if (d < 3.6) g.set(x, y, ramp(0.7 + 0.2 * noise(x * 0.5, y * 0.5)), 240, 240, 225, 2);
      else if (d < 7) g.set(x, y, ramp(0.1 * (1 - (d - 3.6) / 3.4)), 150, 160, 190, 1);
    }
    // far snowy hills
    for (let x = 0; x < COLS; x++) {
      const top = Math.ceil(hillA[x]);
      for (let y = top; y < GROUND; y++) { const v = 0.18 - (y - top) * 0.006; g.set(x, y, ramp(clamp(v)), 120, 135, 175, 2); }
      g.set(x, top, '_', 190, 200, 235, 2);
    }
    // ground snow (with warm window spill)
    for (let x = 0; x < COLS; x++) for (let y = Math.ceil(hillB[x]); y < ROWS; y++) {
      const n = fbm(x * 0.08, y * 0.3, 3);
      let R = 215, G = 225, B = 252, v = 0.03 + n * 0.09 + (y - GROUND) * 0.003;
      for (const wx of [CAB.x + 7, CAB.x + CAB.w - 8]) {
        const d = Math.hypot((x - wx) * 0.35, (y - CAB.base - 2) * 1.1);
        const spill = clamp(1 - d / 5) * (0.8 + 0.2 * noise(T * 3, wx));
        R = mix(R, 255, spill); G = mix(G, 190, spill); B = mix(B, 110, spill); v += spill * 0.16;
      }
      g.set(x, y, ramp(clamp(v)), R, G, B, 3);
    }
    for (const [x, by, h] of TREES) tree(g, x, by, h);

    // cabin: snowy roof, log walls, door, glowing windows
    const { x: cx, w, wallTop, base } = CAB;
    for (let y = wallTop; y < base; y++) for (let i = 0; i < w; i++) {
      const log = (y - wallTop) % 2 === 0;
      g.set(cx + i, y, log ? '=' : (i % 6 === 0 ? '|' : '-'), log ? 130 : 95, log ? 78 : 55, log ? 44 : 32, 6);
    }
    const peak = wallTop - 9;
    for (let r = 0; r <= 9; r++) {
      const y = peak + r, half = r * 2 + 2;
      for (let i = -half; i <= half; i++) {
        const X = cx + w / 2 + i;
        const edge = Math.abs(i) >= half - 1;
        if (edge) g.set(X, y, i < 0 ? '/' : '\\', 235, 240, 255, 7);
        else g.set(X, y, r < 2 ? '*' : (r % 2 ? '=' : '~'), r < 3 ? 225 : 110, r < 3 ? 230 : 60, r < 3 ? 250 : 50, 7);
      }
    }
    for (let i = -22; i <= 22; i++) g.set(cx + w / 2 + i, peak + 10, '~', 230, 238, 255, 7);       // snow on the eave
    // chimney
    for (let y = peak - 1; y < peak + 5; y++) for (let i = 0; i < 4; i++) g.set(cx + w - 7 + i, y, '#', 120, 70, 60, 8);
    g.set(cx + w - 8, peak - 2, '_', 230, 235, 255, 8); for (let i = 0; i < 5; i++) g.set(cx + w - 8 + i, peak - 2, '~', 230, 235, 255, 8);
    // door
    for (let y = base - 7; y < base; y++) for (let i = 0; i < 6; i++) g.set(cx + 14 + i, y, i === 0 || i === 5 ? '|' : (y === base - 7 ? '_' : ':'), 80, 45, 25, 8);
    g.set(cx + 18, base - 4, 'o', 255, 210, 120, 9);
    // windows
    for (const wx of [cx + 4, cx + w - 11]) {
      const flick = 0.85 + 0.15 * noise(T * 4, wx);
      for (let y = wallTop + 2; y < wallTop + 7; y++) for (let i = 0; i < 7; i++) {
        const frameC = i === 0 || i === 6 || y === wallTop + 2 || y === wallTop + 6 || i === 3 || y === wallTop + 4;
        if (frameC) g.set(wx + i, y, i === 3 ? '|' : y === wallTop + 4 ? '-' : '#', 90, 50, 30, 9);
        else g.set(wx + i, y, ramp(0.8), 255 * flick, 190 * flick, 90 * flick, 9);
      }
    }
    // string lights along the eave
    for (let i = -20, n = 0; i <= 20; i += 3, n++) {
      const [R, G, B] = BULBS[n % BULBS.length], on = Math.sin(T * 3 + n * 1.7) > -0.3;
      g.set(cx + w / 2 + i, peak + 11, on ? 'o' : '.', on ? R : R * 0.3, on ? G : G * 0.3, on ? B : B * 0.3, 10);
    }

    // chimney smoke
    if (Math.random() < dt * 14) S.smoke.push({ x: cx + w - 5.5, y: peak - 3, life: 0 });
    S.smoke = S.smoke.filter((p) => (p.life += dt) < 5);
    for (const p of S.smoke) {
      p.x += (wind * 0.5 + 1 + (noise(p.life, p.x * 0.1) - 0.5) * 3) * dt;
      p.y -= (2.2 - p.life * 0.25) * dt;
      const f = 1 - p.life / 5;
      g.set(p.x, p.y, ramp(0.1 + 0.3 * f), 130 * f + 40, 135 * f + 40, 150 * f + 50, 5);
    }

    // snow, three depths
    for (const s of S.f) {
      s.ph += dt * 2;
      const sp = 2 + s.z * 6;
      s.x += (wind * (0.4 + s.z) + Math.sin(s.ph) * 0.8) * dt;
      s.y += sp * dt;
      if (s.y > ROWS || s.x < -25 || s.x > COLS + 25) Object.assign(s, flake(false));
      const ch = s.z > 0.75 ? '*' : s.z > 0.4 ? '+' : '.', b = 0.55 + s.z * 0.45;
      g.set(s.x, s.y, ch, 225 * b, 235 * b, 255 * b, s.z > 0.6 ? 11 : 1.5);
    }
  }

  return { cols: COLS, rows: ROWS, still: 4, sim: true, frame, weight: 'bold', wide: true, hint: 'drag to push the wind · tap for a gust',
    bloom: { strength: 1.25, knee: 0.38, weights: [0.6, 0.9, 0.82, 0.58], exposure: 1.1, spread: 1.2 } };
})());
