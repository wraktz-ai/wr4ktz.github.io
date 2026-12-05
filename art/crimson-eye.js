/* "Eye - Crimson" — remake of the crimson_eye.py TikTok.
   A 3D eyeball under almond lids: gray striated iris, red bloodshot halo around a huge pupil,
   veined sclera, smoky crimson skin, floating white glyph dust. It glances around and blinks. */
ASCII.register('crimson-eye', (() => {
  const { rng, h01, hash2, clamp, mix, smooth, easeInOut, fbm, noise } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 272, ROWS = 88, A = 0.52, LOOP = 10;
  const HALF = ROWS / 2;

  // eye geometry (Y down, units of half the window height)
  const CY = 0.2, W = 1.06, HU = 0.68, HL = 0.5;      // lid corners / half-width / upper & lower lid heights
  const SC = [0.0, 0.17], RS = 1.25;                   // eyeball center & radius
  const AI = Math.asin(0.75 / RS), AP0 = Math.asin(0.29 / RS);

  // gaze keyframes [t, yaw, pitch] — sampled from the video
  const KEYS = [[0, -0.15, 0], [0.7, -0.3, -0.05], [1.3, -0.62, 0.12], [2.1, -0.62, 0.12], [2.7, -0.45, 0.02], [3.3, -0.72, 0.0],
    [4.0, -0.35, 0.0], [4.7, 0.02, 0.02], [5.4, 0.12, 0.0], [6.0, 0.0, 0.03], [6.7, -0.1, 0.0], [8.0, 0.0, -0.24], [8.7, 0.0, 0.0], [9.4, -0.12, 0.0], [10, -0.15, 0]];
  function gaze(t) {
    let k = 0;
    while (k < KEYS.length - 2 && t >= KEYS[k + 1][0]) k++;
    const [t0, y0, p0] = KEYS[k], [t1, y1, p1] = KEYS[k + 1];
    const e = easeInOut((t - t0) / Math.min(0.32, t1 - t0));   // quick saccade, then hold
    const jit = 0.012 * Math.sin(t * 23) * Math.sin(t * 7.7);  // micro tremor
    return [mix(y0, y1, e) + jit, mix(p0, p1, e) + jit * 0.6];
  }
  const openness = (t) => {
    const b = (c, w) => Math.max(0, 1 - Math.abs(t - c) / w);
    return clamp(1 - 0.7 * smooth(0, 1, b(7.3, 0.32)) - 0.15 * smooth(0, 1, b(3.3, 0.5)));
  };

  // floating white glyph dust (static, like the video)
  const r = rng(77);
  const dust = [];
  const cluster = (n, f) => { for (let i = 0; i < n; i++) { const p = f(r(), r()); if (p) dust.push(p); } };
  const toCell = (X, Y) => [Math.round(X * HALF / A + COLS / 2 - 0.5), Math.round(Y * HALF + HALF - 0.5)];
  cluster(260, (a, b) => { const ang = a * 6.283, rr = Math.sqrt(b); const X = -1.3 + Math.cos(ang) * rr * 0.2, Y = -0.72 + Math.sin(ang) * rr * 0.21 + (X + 1.3) * 0.3; return toCell(X, Y); });
  cluster(260, (a, b) => { const X = 0.8 + a * 0.72, Y = -0.28 + a * 0.5 + (b - 0.5) * 0.16 * (1.2 - a); return toCell(X, Y); });
  cluster(420, (a, b) => { const X = -1.25 + a * 0.98, Y = 0.55 + b * 0.33 * (1 - Math.abs(a - 0.45)) + a * 0.05; return toCell(X, Y); });
  const DUST = ASCII.idx('abcdefghijklmnopqrstuvwxyz*#%:;=+-0123456789');

  // static noise fields, computed once (the smoke and veins barely move in the original)
  let bgN, bgP, vein, blot;
  function cache() {
    const n = COLS * ROWS;
    bgN = new Float32Array(n); bgP = new Float32Array(n); vein = new Float32Array(n); blot = new Float32Array(n);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const X = (x + 0.5 - COLS / 2) * A / HALF, Y = (y + 0.5 - HALF) / HALF, i = y * COLS + x;
      bgN[i] = fbm(X * 1.4, Y * 1.4, 4);
      bgP[i] = smooth(0.6, 0.8, fbm(X * 0.9 + 20, Y * 0.9, 3));
      vein[i] = Math.pow(clamp(1 - Math.abs(2 * fbm(X * 3.2 + 4, Y * 3.2, 4) - 1)), 9);
      blot[i] = smooth(0.52, 0.75, fbm(X * 1.6 + 9, Y * 1.6 + 3, 3)) * (0.5 + 0.5 * smooth(0.2, 1.0, Math.abs(X)));
    }
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    t %= LOOP;
    if (!bgN) cache();
    let [yaw, pitch] = gaze(t);
    // --- interaction: the eye tracks the pointer; pupil constricts near it; tap to blink
    S.fy ??= yaw; S.fp ??= pitch; S.con ??= 0; S.blink ??= -1e9;
    for (const _ of I.taps) S.blink = t;
    const live = I.over && I.idle < 2 && I.x >= 0;
    if (live) {
      const px = (I.x + 0.5 - COLS / 2) * A / HALF, py = (I.y + 0.5 - HALF) / HALF;
      const ty = clamp(px * 0.72, -0.8, 0.38), tp = clamp((py - 0.17) * 0.6, -0.26, 0.2);
      const k = 1 - Math.pow(0.0008, I.dt);
      S.fy += (ty - S.fy) * k; S.fp += (tp - S.fp) * k;
      yaw = S.fy; pitch = S.fp;
    } else { S.fy = yaw; S.fp = pitch; }
    const gx = Math.sin(yaw) * Math.cos(pitch), gy = Math.sin(pitch), gz = Math.cos(yaw) * Math.cos(pitch);
    // iris basis
    let rx = gz, rz = -gx; const rl = Math.hypot(rx, rz); rx /= rl; rz /= rl;   // right = up x g
    const ux = -gy * rz, uy = gz * rx - gx * rz, uz = gy * rx;                 // up' = g x right (approx)
    const pupDist = live ? Math.hypot((I.x + 0.5 - COLS / 2) * A / HALF - (SC[0] + RS * Math.sin(yaw)), (I.y + 0.5 - HALF) / HALF - (SC[1] + RS * Math.sin(pitch))) : 9;
    const conT = clamp(1 - pupDist / 0.6);
    S.con += (conT - S.con) * (1 - Math.pow(0.02, I.dt));
    const AP = AP0 * (1 + 0.06 * Math.sin(t * 1.7)) * (1 - 0.4 * S.con);
    let op = openness(t);
    { const d = t - S.blink; if (d >= 0 && d < 0.34) op *= clamp(1 - 0.85 * Math.max(0, 1 - Math.abs(d - 0.16) / 0.16)); }
    const pcx = SC[0] + RS * gx, pcy = SC[1] + RS * gy;                       // pupil center on screen
    const rp = RS * Math.sin(AP);
    const drift = t * 0.04;

    for (let y = 0; y < ROWS; y++) {
      const Y = (y + 0.5 - HALF) / HALF;
      for (let x = 0; x < COLS; x++) {
        const X = (x + 0.5 - COLS / 2) * A / HALF;
        const i = y * COLS + x;
        // lid curves
        const q = clamp(1 - (X / W) * (X / W));
        const yu = CY - HU * op * Math.pow(q, 0.72) - 0.04 * (1 - op);
        const yl = CY + HL * op * Math.pow(q, 0.85) - 0.04 * (1 - op);
        const inside = q > 0 && Y > yu && Y < yl;
        let R, G, B;
        if (inside) {
          const dx = X - SC[0], dy = Y - SC[1], d2 = dx * dx + dy * dy;
          const z = Math.sqrt(Math.max(0, RS * RS - d2));
          const nx = dx / RS, ny = dy / RS, nz = z / RS;
          const ca = nx * gx + ny * gy + nz * gz;
          const al = Math.acos(clamp(ca, -1, 1));
          const edgeD = Math.min(Y - yu, yl - Y);
          const ao = smooth(0.0, 0.2, edgeD) * (0.55 + 0.45 * smooth(-0.1, 0.25, Y - yu));
          if (al < AI * 1.04) {
            const rho = al / AI;
            const lx = nx * rx + nz * rz, ly = nx * ux + ny * uy + nz * uz;
            const ang = Math.atan2(ly, lx);
            if (al < AP) {                                                    // pupil
              const rim = smooth(0.75, 1, al / AP);
              R = 70 * rim; G = 4 * rim; B = 6 * rim;
              // specular highlights ride with the pupil
              for (const [ox, oy, rr, k] of [[-0.55, -0.2, 0.17, 150], [0.3, 0.72, 0.11, 110]]) {
                const hx = (X - (pcx + ox * rp)) / (rr * rp), hy = (Y - (pcy + oy * rp)) / (rr * rp);
                const hv = Math.exp(-(hx * hx + hy * hy) * 1.6) * k;
                R += hv; G += hv; B += hv;
              }
            } else if (rho > 0.93) {                                          // limbal ring
              const k = 18 * (1 - smooth(0.93, 1.04, rho));
              R = k; G = k * 0.5; B = k * 0.5;
            } else {                                                          // iris
              const n1 = noise(ang * 3 + 11, rho * 4);
              const fib = 0.5 + 0.5 * Math.sin(ang * 34 + (noise(ang * 12, rho * 9) - 0.5) * 2.8);
              let v = (0.6 + 0.16 * fib + 0.14 * (n1 - 0.5)) * (1 - 0.18 * rho);
              const flame = fbm(Math.cos(ang) * 2.4 + 5, Math.sin(ang) * 2.4 + rho * 1.5 + drift, 4);
              const red = smooth(0.58, 0.3, rho - 0.55 * (flame - 0.45) - 0.12 * Math.pow(Math.max(0, Math.sin(ang * 3 + 2)), 3)) * (0.75 + 0.25 * smooth(0.3, 0.7, flame));
              R = v * 190; G = v * 190; B = v * 196;
              R = mix(R, 215, red); G = mix(G, 12, red); B = mix(B, 20, red);
            }
            const ai = (0.55 + 0.45 * ao) * 1.08;
            R *= ai; G *= ai; B *= ai;
          } else {                                                            // sclera
            const sh = (0.45 + 0.55 * nz) * ao;
            const red = clamp(vein[i] * 1.4 + blot[i] * 0.8);
            R = mix(210, 190, red) * sh; G = mix(208, 18, red) * sh; B = mix(212, 24, red) * sh;
          }
        } else {
          // skin + lid margins + smoky crimson background
          const du = yu - Y, dl = Y - yl;
          const near = q > 0 ? Math.min(du > 0 ? du : 9, dl > 0 ? dl : 9) : 9;
          const n = bgN[i] + 0.04 * Math.sin(t * 0.6 + X * 2 + Y);
          let v = Math.pow(n, 2.6) * 0.62 + 0.015;
          const crease = q > 0 ? Math.exp(-Math.pow((Y - (yu - 0.17 * Math.pow(q, 0.6))) / 0.05, 2)) * 0.6 : 0;
          v *= (1 - crease) * smooth(0.0, 0.11, near) * (0.6 + 0.4 * smooth(0, 0.4, near));
          const patch = bgP[i];
          R = 150 * v + 90 * patch * v; G = 8 * v; B = 12 * v;
        }
        const m = Math.max(R, G, B);
        if (m < 7) continue;
        g.setI(i, ramp(clamp(m / 235)), R * 1.08, G * 1.08, B * 1.08);
      }
    }
    // dust
    for (let k = 0; k < dust.length; k++) {
      const [x, y] = dust[k];
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
      const v = 0.75 + 0.25 * h01(k, Math.floor(t * 2));
      g.setI(y * COLS + x, DUST[hash2(k, 3) % DUST.length], 235 * v, 232 * v, 232 * v);
    }
  }

  return { cols: COLS, rows: ROWS, loop: LOOP, still: 0.4, frame, weight: 'bold', hint: 'move to meet its gaze · tap to blink',
    bloom: { strength: 0.9, knee: 0.25, weights: [0.7, 0.8, 0.7, 0.5], exposure: 1.05, spread: 1.2 } };
})());
