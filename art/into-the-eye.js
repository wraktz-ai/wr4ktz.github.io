/* "Into the Eye" — remake of the eye-zoom TikTok.
   A terminal-style ASCII eye (classic 70-char density ramp, every glyph colored) opens, looks around,
   then the camera dives through the amber iris into the pupil: a starfield with a glowing pink orb. */
ASCII.register('into-the-eye', (() => {
  const { rng, h01, hash2, clamp, mix, smooth, easeInOut, ease, fbm, noise } = ASCII.util;
  const ramp = ASCII.ramp, gi = ASCII.gi;
  const COLS = 120, ROWS = 35, A = 0.52, LH = 1.3, LOOP = 28;
  const ASP = (COLS * A) / (ROWS * LH);           // window aspect in "half-height" units
  const T_ON = 1.2, T_OPEN0 = 2.3, T_OPEN1 = 3.3, T_ZOOM = 11.5;

  // eye model (world units; window half-height = 1 at zoom 1)
  const EC = [0, 0.04], EW = 1.48, EU = 0.5, EL = 0.44;
  const IR = 0.36, PR0 = 0.13;

  const GAZE = [[0, 0, 0], [3.5, 0, 0], [5.0, -0.34, 0.03], [6.7, 0.3, -0.02], [8.3, 0, 0], [10.0, -0.16, -0.06], [11.4, 0, 0], [28, 0, 0]];
  function gaze(t) {
    let k = 0;
    while (k < GAZE.length - 2 && t >= GAZE[k + 1][0]) k++;
    const [t0, x0, y0] = GAZE[k], [t1, x1, y1] = GAZE[k + 1];
    const e = easeInOut((t - t0) / Math.min(0.45, t1 - t0));
    return [mix(x0, x1, e), mix(y0, y1, e)];
  }
  function openness(t) {
    if (t < T_OPEN0) return 0;
    let o = easeInOut((t - T_OPEN0) / (T_OPEN1 - T_OPEN0));
    const b = Math.max(0, 1 - Math.abs(t - 9.2) / 0.22);
    return o * (1 - smooth(0, 1, b));
  }
  const zoomAt = (t) => t < T_ZOOM ? 1 : Math.exp(0.215 * (t - T_ZOOM) * smooth(T_ZOOM, T_ZOOM + 2.5, t) + 0.0);

  // space layer: cross sparkles + dots
  const r = rng(909);
  const spark = Array.from({ length: 150 }, () => ({ x: (r() * 2 - 1) * 1.6, y: (r() * 2 - 1) * 1.1, d: 0.3 + r() * 0.9, len: 1 + ((r() * 4) | 0), p: r() * 6.28, big: r() < 0.35 }));
  const dots = Array.from({ length: 320 }, () => ({ x: (r() * 2 - 1) * 1.7, y: (r() * 2 - 1) * 1.15, d: 0.2 + r(), p: r() * 6.28 }));
  const ORB = ASCII.idx('{}[]()<>|\\/?!jfteaQ0OZmwqpdbkho');

  function eyeColor(X, Y, t, gx, gy, pr, op) {
    // returns [R,G,B] for world point (X,Y)
    const dx = X - EC[0], q = clamp(1 - (dx / EW) * (dx / EW));
    const yu = EC[1] - EU * op * Math.pow(q, 0.75), yl = EC[1] + EL * op * Math.pow(q, 0.9);
    const lid = EC[1] + 0.02;                                  // closed-lid line
    if (!(q > 0 && Y > yu && Y < yl)) {
      // skin: pink, darker crease + lashes along the upper lid edge
      const up = Y < (op > 0.02 ? yu : lid);
      const dEdge = up ? (op > 0.02 ? yu : lid) - Y : Y - (op > 0.02 ? yl : lid);
      const tex = fbm(X * 3 + 7, Y * 6, 3);
      let v = 0.78 + 0.18 * tex;
      v *= smooth(0.0, up ? 0.16 : 0.08, dEdge);
      const crease = up ? Math.exp(-Math.pow((dEdge - 0.2) / 0.05, 2)) * 0.35 : 0;
      v *= 1 - crease;
      let R = 245 * v, G = 150 * v, B = 150 * v;
      if (Y < -0.75 || Y > 0.78) { R = mix(R, 250, 0.2); G = mix(G, 175, 0.2); B = mix(B, 185, 0.2); }
      // lashes
      if (up && dEdge < 0.07 && q > 0.05) { const l = 0.18 + 0.2 * noise(X * 40, 1); R = 90 * l; G = 50 * l; B = 50 * l; }
      return [R, G, B, 0.5 + 0.22 * v];
    }
    const edge = Math.min(Y - yu, yl - Y);
    const ao = smooth(0.0, 0.14, edge);
    const icx = EC[0] + gx, icy = EC[1] + gy;
    const ix = X - icx, iy = Y - icy, ir = Math.hypot(ix, iy);
    // highlight (white blob, top-right of the pupil)
    const hx = (X - (icx + pr * 0.75)) / (pr * 0.55), hy = (Y - (icy - pr * 0.7)) / (pr * 0.55);
    const hl = Math.exp(-(hx * hx + hy * hy) * 2.2);
    let R, G, B;
    if (ir < pr) { R = G = B = 0; }
    else if (ir < IR) {
      const rho = (ir - pr) / (IR - pr), ang = Math.atan2(iy, ix);
      const fib = 0.5 + 0.5 * Math.sin(ang * 38 + noise(ang * 6, rho * 5) * 4);
      const n = fbm(Math.cos(ang) * 3 + rho * 2, Math.sin(ang) * 3, 3);
      let v = Math.min(1.15, (0.8 + 0.3 * fib) * (0.8 + 0.42 * n));
      const inner = smooth(0.45, 0.0, rho);
      const outer = smooth(0.82, 1.0, rho);
      R = mix(255, 255, inner) * v; G = mix(150, 215, inner) * v; B = mix(25, 80, inner) * v;
      R *= 1 - 0.8 * outer; G *= 1 - 0.85 * outer; B *= 1 - 0.85 * outer;
      if (rho < 0.06) { const k = rho / 0.06; R *= k; G *= k; B *= k; }
    } else {
      // sclera: periwinkle/blue-white, brighter near the iris
      const near = smooth(0.9, IR, ir);
      const v = (0.62 + 0.38 * near) * (0.85 + 0.15 * fbm(X * 4, Y * 4, 2));
      R = 135 * v + 70 * near; G = 160 * v + 60 * near; B = 255 * v;
      const corner = smooth(0.85, 1.0, Math.abs(dx) / EW);
      R = mix(R, 230, corner * 0.35); G = mix(G, 150, corner * 0.35); B = mix(B, 170, corner * 0.35);
    }
    R = R * ao + hl * 255; G = G * ao + hl * 255; B = B * ao + hl * 255;
    return [R, G, B, -1];
  }

  function frame(t0, g, I = ASCII.newInput(), S = {}) {
    S.off ??= 0; S.gx ??= 0; S.gy ??= 0; S.bursts ??= [];
    let t = (t0 + S.off) % LOOP;
    // --- interaction: tap dives through / bursts; the eye tracks the pointer; pointer parallaxes the stars
    for (const tp of I.taps) {
      if (t > T_OPEN1 && t < T_ZOOM - 0.4) { S.off += (T_ZOOM - t); t = (t0 + S.off) % LOOP; }
      else { S.bursts.push({ x: tp.x, y: tp.y, t0 }); if (S.bursts.length > 7) S.bursts.shift(); }
    }
    if (t < T_ON) return;                                       // empty terminal
    const op = openness(t);
    let [gx, gy] = gaze(t);
    const parX = I.over ? (I.nx - 0.5) : 0, parY = I.over ? (I.ny - 0.5) : 0;
    if (I.over && t > T_OPEN1 && t < T_ZOOM && I.x >= 0) {       // track the pointer during the open-eye phase
      const px = (((I.x + 0.5) / COLS) * 2 - 1) * ASP, py = ((I.y + 0.5) / ROWS) * 2 - 1;
      const ty = clamp(px * 0.34, -0.36, 0.36), tp = clamp((py - EC[1]) * 0.3, -0.12, 0.12);
      const k = 1 - Math.pow(0.004, I.dt);
      S.gx += (ty - S.gx) * k; S.gy += (tp - S.gy) * k;
      gx += S.gx; gy += S.gy;
    } else { S.gx *= 0.9; S.gy *= 0.9; }
    const z = zoomAt(t);
    const pr = PR0 * (1 + 0.07 * Math.sin(t * 1.3)) * (t > T_ZOOM ? 1 + 0.15 * smooth(T_ZOOM, T_ZOOM + 4, t) : 1);
    // camera drifts onto the pupil while zooming
    const zf = smooth(T_ZOOM, T_ZOOM + 3, t);
    const camX = mix(0, EC[0] + gx, zf), camY = mix(0, EC[1] + gy, zf);
    const pcx = (EC[0] + gx - camX) * z, pcy = (EC[1] + gy - camY) * z;  // pupil center on screen
    const pR = pr * z;                                                    // pupil radius on screen
    const space = clamp((t - T_ZOOM - 3) / 4);                          // space fades in inside the pupil
    const orbR = Math.min(pR * 0.36, 0.22 + 0.045 * Math.max(0, t - 21.5));
    const orbOn = smooth(T_ZOOM + 4, T_ZOOM + 8, t);
    const fade = 1 - smooth(LOOP - 0.6, LOOP, t);

    for (let y = 0; y < ROWS; y++) {
      const Y = ((y + 0.5) / ROWS) * 2 - 1;
      for (let x = 0; x < COLS; x++) {
        const X = (((x + 0.5) / COLS) * 2 - 1) * ASP;
        const dP = Math.hypot(X - pcx, Y - pcy);
        let R, G, B;
        if (dP < pR && op > 0.5) {
          // inside the pupil: deep space + pink orb
          const ox = (X - pcx), oy = (Y - pcy);
          const od = Math.hypot(ox, oy * 1.05) / Math.max(0.01, orbR);
          R = G = B = 0;
          if (orbOn > 0 && od < 1.9) {
            if (od < 1) {
              const s = Math.sqrt(1 - od * od);
              const band = 0.9 + 0.1 * Math.sin(oy / orbR * 9 + t);
              R = mix(225, 255, s) * band; G = mix(30, 190, s * s) * band; B = mix(150, 255, s) * band;
            } else {
              const k = Math.exp(-(od - 1) * 4.5) * 0.6;
              R = 230 * k; G = 25 * k; B = 150 * k;
            }
            R *= orbOn; G *= orbOn; B *= orbOn;
          }
          const edge = smooth(pR * 0.9, pR, dP);                         // iris rim seen from inside
          R = mix(R, 230, edge * 0.5); G = mix(G, 120, edge * 0.5); B = mix(B, 20, edge * 0.5);
          const m = Math.max(R, G, B);
          if (m > 8) {
            const c = od < 1.9 && orbOn > 0 ? (od > 0.85 ? ORB[hash2(x, y) % 12] : ramp(clamp(m / 255))) : ramp(clamp(m / 255));
            g.set(x, y, c, R * fade, G * fade, B * fade, 0);
          }
          continue;
        }
        let dens;
        [R, G, B, dens] = eyeColor(camX + X / z, camY + Y / z, t, gx, gy, pr, op);
        const m = Math.max(R, G, B);
        if (m < 10) continue;
        const v = clamp(m / 255);
        const jit = (h01(x, y) - 0.5) * 0.16;                       // per-cell grain, like camera-captured text
        const d = dens >= 0 ? dens * (0.35 + 0.65 * v) : 0.18 + 0.82 * v;
        g.set(x, y, ramp(clamp(d + jit)), R * 1.05 * fade, G * 1.05 * fade, B * 1.05 * fade, 0);
      }
    }

    // sparkles live inside the pupil (and everywhere once it covers the window)
    if (space > 0) {
      const inP = (sx, sy) => Math.hypot(sx - pcx, sy - pcy) < pR * 0.97;
      const toCell = (sx, sy) => [Math.round(((sx / ASP) + 1) / 2 * COLS - 0.5), Math.round((sy + 1) / 2 * ROWS - 0.5)];
      const warp = Math.max(1, pR * 0.9);
      for (const d of dots) {
        const sx = pcx + d.x * warp * (0.6 + 0.4 * d.d) + parX * warp * 0.5 * d.d, sy = pcy + d.y * warp * (0.6 + 0.4 * d.d) + parY * warp * 0.35 * d.d;
        if (!inP(sx, sy)) continue;
        const [cx, cy] = toCell(sx, sy);
        const v = (0.6 + 0.4 * Math.abs(Math.sin(t * 1.5 + d.p))) * space * fade;
        g.set(cx, cy, d.d > 0.85 ? '*' : '.', 190 * v + 40, 215 * v + 30, 255 * v, 1);
      }
      for (const s of spark) {
        const sx = pcx + s.x * warp * (0.55 + 0.45 * s.d) + parX * warp * 0.6 * s.d, sy = pcy + s.y * warp * (0.55 + 0.45 * s.d) + parY * warp * 0.42 * s.d;
        if (!inP(sx, sy)) continue;
        const [cx, cy] = toCell(sx, sy);
        const tw = 0.75 + 0.25 * Math.sin(t * 2.2 + s.p);
        const v = tw * space * fade;
        g.set(cx, cy, s.big ? '+' : '*', 245 * v, 248 * v, 255 * v, 3);
        const L = s.big ? s.len + 1 : s.len;
        for (let k = 1; k <= L; k++) {
          const a = v * (1 - k / (L + 1));
          g.set(cx - k, cy, '-', 150 * a + 30, 195 * a + 25, 255 * a, 2); g.set(cx + k, cy, '-', 150 * a + 30, 195 * a + 25, 255 * a, 2);
        }
        for (let k = 1; k <= Math.ceil(L / 2); k++) {
          const a = v * (1 - k / (L / 2 + 1));
          g.set(cx, cy - k, '|', 150 * a + 30, 195 * a + 25, 255 * a, 2); g.set(cx, cy + k, '|', 150 * a + 30, 195 * a + 25, 255 * a, 2);
        }
      }
      // tap bursts: expanding sparkle rings
      for (const b of S.bursts) {
        const age = t0 - b.t0; if (age < 0 || age > 1.1) continue;
        const rad = age * 26, aa = (1 - age / 1.1) * fade;
        for (let a = 0; a < 6.283; a += 0.5) {
          const cx = Math.round(b.x + Math.cos(a) * rad / A), cy = Math.round(b.y + Math.sin(a) * rad);
          g.set(cx, cy, '*', 255 * aa, 200 * aa, 255 * aa, 4);
        }
      }
    }
  }

  return { cols: COLS, rows: ROWS, loop: LOOP, still: 6.0, lineHeight: LH, frame, weight: 'bold', hint: 'tap to dive in · move to look around',
    bloom: { strength: 1.25, knee: 0.25, weights: [0.8, 0.8, 0.7, 0.5], exposure: 1.0, spread: 1.1 } };
})());
