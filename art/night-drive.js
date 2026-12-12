/* "Night Drive" — a red coupe tearing down an endless highway after midnight. Streetlights strobe past,
   the road snakes through the dark and a city glitters on the horizon. Drag to steer; tap to boost. */
ASCII.register('night-drive', (() => {
  const { clamp, noise, h01, mix } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 160, ROWS = 60, HOR = 24, DEPTH = ROWS - HOR;

  // rear view of the car, centred per line
  const CAR = [
    '______________',
    "_.-'  ________  '-._",
    ".'    .'        '.    '.",
    '/______/__________\\______\\',
    '|[######]   [WR4KTZ]   [######]|',
    '|=========\\__________/=========|',
    ' \\__/                    \\__/ ',
  ];

  // city skyline: per-column building heights (static, wraps horizontally)
  const SKY_W = 480, SKY = new Float32Array(SKY_W);
  for (let x = 0, h = 0; x < SKY_W; x++) { if (x % 7 === 0) h = 2 + h01(x, 3) * 9 + (h01(x, 9) > 0.86 ? 6 : 0); SKY[x] = h; }

  function init(S) {
    S.pos = 0; S.speed = 38; S.px = 0; S.curve = 0; S.boost = 0; S.time = 0;
    S.cars = Array.from({ length: 4 }, (_, i) => ({ z: 12 + i * 14, lane: i % 2 ? 0.45 : -0.45, v: 20 + Math.random() * 8, col: i }));
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.pos == null) init(S);
    const dt = Math.min(I.dt, 0.1);
    S.time += dt;
    if (I.taps.length) S.boost = 1;
    S.boost = Math.max(0, S.boost - dt * 0.5);
    const speed = S.speed * (1 + S.boost * 0.9);
    S.pos += speed * dt;
    const curveT = (noise(S.pos * 0.004, 1.7) - 0.5) * 2.6;
    S.curve = mix(S.curve, curveT, clamp(dt * 1.5));
    // lateral control: drag steers, otherwise the driver holds the lane
    if (I.down) S.px += I.dx * 0.025;
    else S.px = mix(S.px, -S.curve * 0.12, clamp(dt * 1.2));
    S.px -= S.curve * dt * 0.25 * (speed / 38);           // the bend pushes you outward
    S.px = clamp(S.px, -1.3, 1.3);

    const cxAt = (dy) => { const k = dy / DEPTH; return COLS / 2 + S.curve * (1 - k) * (1 - k) * 70 - S.px * k * 62; };
    const hwAt = (dy) => dy * 2.1;
    const skyShift = S.pos * 0.02 + S.curve * 20;

    // sky
    for (let y = 0; y < HOR; y++) {
      const k = y / HOR;
      const R = mix(4, 46, k * k), G = mix(6, 18, k), B = mix(26, 70, k);
      for (let x = 0; x < COLS; x++) {
        const s = h01(x, y);
        if (s > 0.985 && y < HOR - 8) { const tw = 0.5 + 0.5 * Math.sin(S.time * 3 + s * 900); g.set(x, y, s > 0.995 ? '+' : '.', 180 + 75 * tw, 180 + 75 * tw, 255, 0); }
        else if (k > 0.55) g.set(x, y, ramp(0.03 + (k - 0.55) * 0.18), R, G, B, -1);
      }
    }
    // moon
    const MX = 128 - S.curve * 6, MY = 6;
    for (let y = 0; y < 14; y++) for (let x = (MX - 22) | 0; x < MX + 22; x++) {
      const d = Math.hypot((x - MX) * 0.5, y - MY);
      if (d < 4.2) { const c = 0.75 + 0.25 * noise(x * 0.4, y * 0.6); g.set(x, y, ramp(0.55 + 0.4 * c), 240 * c, 235 * c, 215 * c, 2); }
      else if (d < 9) g.set(x, y, ramp(0.12 * (1 - (d - 4.2) / 4.8)), 120, 120, 150, 1);
    }
    // skyline with lit windows
    for (let x = 0; x < COLS; x++) {
      const sx = ((((x + skyShift) | 0) % SKY_W) + SKY_W) % SKY_W, h = SKY[sx];
      for (let k = 0; k < h; k++) {
        const y = HOR - 1 - k;
        const win = h01(sx, k * 7) > 0.72 && k < h - 1 && sx % 7 !== 0;
        const on = win && Math.sin(S.time * 0.7 + h01(sx, k) * 40) > -0.6;
        if (on) { const warm = h01(sx, k + 50) > 0.4; g.set(x, y, "'", warm ? 255 : 120, warm ? 200 : 220, warm ? 110 : 255, 3); }
        else g.set(x, y, k === (h | 0) - 1 ? '_' : ':', 26, 22, 44, 2);
      }
    }

    // road + ground
    for (let y = HOR; y < ROWS; y++) {
      const dy = y - HOR + 0.5, z = 60 / dy, cx = cxAt(dy), hw = hwAt(dy);
      const fog = Math.pow(clamp(dy / DEPTH), 0.55);
      const stripe = (((z + S.pos) / 3.2) | 0) & 1;
      for (let x = 0; x < COLS; x++) {
        const rel = (x - cx) / hw, ar = Math.abs(rel);
        let ch, R, G, B;
        if (ar < 0.035 && stripe) { ch = '|'; R = 255; G = 245; B = 210; }
        else if (ar > 0.9 && ar < 0.97) { ch = rel < 0 ? '/' : '\\'; R = 235; G = 235; B = 245; }
        else if (ar < 1) { const n = h01(x, (y + (S.pos * 3 | 0)) | 0); ch = ramp(0.08 + n * 0.1); R = 60; G = 64; B = 86; }
        else if (ar < 1.08) { ch = '#'; [R, G, B] = stripe ? [230, 40, 50] : [235, 235, 240]; }
        else { ch = ramp(0.05 + (stripe ? 0.05 : 0.02)); R = 30; G = 50; B = 60; }
        g.set(x, y, ch, R * fog, G * fog, B * fog, 0);
      }
    }
    // streetlights
    const GAP = 14;
    for (let k = 0; k < 6; k++) {
      const z = GAP * k + GAP - (S.pos % GAP);
      if (z < 1.8 || z > 60) continue;
      const dy = 60 / z, y = HOR + dy, cx = cxAt(dy), hw = hwAt(dy);
      const tall = Math.max(2, dy * 0.95), fog = Math.pow(clamp(dy / DEPTH), 0.4);
      for (const side of [-1, 1]) {
        const x = cx + side * hw * 1.32;
        for (let j = 0; j < tall; j++) g.set(x, y - j, '|', 90 * fog, 95 * fog, 120 * fog, 4);
        const arm = Math.max(1, dy * 0.18) | 0;
        for (let j = 1; j <= arm; j++) g.set(x - side * j, y - tall, '-', 110 * fog, 110 * fog, 130 * fog, 4);
        const lx = x - side * arm, ly = y - tall;
        g.set(lx, ly, '@', 255, 200 * fog + 40, 110 * fog, 6);
        const rr = Math.max(1, dy * 0.12);
        for (let j = -rr * 2; j <= rr * 2; j++) for (let i = 1; i <= rr; i++) {
          const d = Math.hypot(j * 0.5, i) / rr;
          if (d < 1) g.set(lx + j, ly + i, ramp(0.25 * (1 - d)), 255 * fog, 170 * fog, 80 * fog, 3);
        }
      }
    }
    // traffic ahead
    for (const c of S.cars) {
      c.z -= (speed - c.v) * dt * 0.35;
      if (c.z < 2.2) { c.z = 55 + Math.random() * 10; c.lane = Math.random() < 0.5 ? -0.45 : 0.45; c.v = 18 + Math.random() * 10; }
      if (c.z > 58) c.z = 3;
      const dy = 60 / c.z, y = HOR + dy, cx = cxAt(dy), hw = hwAt(dy);
      const x = cx + c.lane * hw, w = Math.max(1, hw * 0.13), fog = Math.pow(clamp(dy / DEPTH), 0.35);
      const hgt = Math.max(1, (w * 0.5) | 0);
      for (let j = -w; j <= w; j++) for (let i = 0; i < hgt; i++) g.set(x + j, y - 1 - i, i === 0 ? '=' : '_', 50 * fog, 50 * fog, 70 * fog, 5);
      g.set(x - w, y - 1, '@', 255 * fog + 30, 30, 30, 6); g.set(x + w, y - 1, '@', 255 * fog + 30, 30, 30, 6);
    }
    // speed streaks while boosting
    if (S.boost > 0.05) for (let k = 0; k < 40 * S.boost; k++) {
      const y = HOR + 2 + (h01(k, (S.time * 30) | 0) * DEPTH) | 0, x = (h01(k + 9, (S.time * 30) | 0) * COLS) | 0;
      const len = 3 + (h01(k, 3) * 6) | 0;
      for (let j = 0; j < len; j++) g.set(x + j * (x < COLS / 2 ? -1 : 1), y, '-', 200, 220, 255, 7);
    }
    // the car
    const bob = (noise(S.pos * 0.6, 4) > 0.62) ? 1 : 0;
    const carX = COLS / 2 - S.curve * 3, carY = ROWS - CAR.length - 1 - bob;
    const lean = S.curve > 0.6 ? -1 : S.curve < -0.6 ? 1 : 0;
    for (let r = 0; r < CAR.length; r++) {
      const s = CAR[r], x0 = Math.round(carX - s.length / 2 + (r < 3 ? lean : 0));
      for (let i = 0; i < s.length; i++) {
        const c = s[i]; if (c === ' ') continue;
        let R = 215, G = 38, B = 52;
        if (c === '#') { const p = 0.8 + 0.2 * Math.sin(S.time * 6); R = 255; G = 50 * p; B = 40 * p; }
        else if (c === '=') { R = 175; G = 180; B = 200; }
        else if (/[A-Z0-9]/.test(c)) { R = 240; G = 240; B = 230; }
        else if (r === 6) { R = 70; G = 70; B = 80; }
        else if (c === '[' || c === ']') { R = 120; G = 30; B = 40; }
        g.set(x0 + i, carY + r, c, R, G, B, 9);
      }
    }
    // taillight glow on the asphalt
    for (let j = -15; j <= 15; j++) g.set(carX + j, ROWS - 1, ramp(0.14 * (1 - Math.abs(j) / 16)), 255, 40, 40, 8);
  }

  return { cols: COLS, rows: ROWS, still: 3, sim: true, frame, weight: 'bold', wide: true, hint: 'drag to steer · tap to boost',
    bloom: { strength: 1.3, knee: 0.36, weights: [0.6, 0.95, 0.85, 0.6], exposure: 1.12, spread: 1.2 } };
})());
