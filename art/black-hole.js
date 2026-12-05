/* "Black Hole" — a Schwarzschild black hole with real gravitational lensing.
   Light rays are integrated as geodesics, so the far side of the accretion disk bends up
   and over the shadow (the Interstellar look), a photon ring circles the event horizon,
   and background stars smear into an Einstein ring.
   Drag to orbit the camera around it; tap to throw a flare of matter spiralling in. */
ASCII.register('black-hole', (() => {
  const { rng, clamp, mix, smooth, h01, fbm } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 164, ROWS = 72, A = 0.5, LOOP = 1e9;
  const ASPECT = (COLS * A) / ROWS;

  const RS = 1.0, RS2 = RS * RS;              // event horizon
  const RIN = 2.7 * RS, ROUT = 8.6 * RS;      // accretion disk
  const CAMR = 13 * RS;                        // camera distance
  const ESC2 = (CAMR * 1.7) * (CAMR * 1.7);
  const COEF = 1.4;                            // lensing strength (tuned)
  const FOV = 0.62;                            // half-fov tangent
  const MAXS = 90;

  // accretion-disk color modes (inner = hot, outer = cool), cycled by tapping
  const PALS = [
    { name: 'Gargantua', inner: [255, 240, 230], outer: [255, 120, 30], ring: [255, 225, 170] },
    { name: 'Blue Quasar', inner: [235, 245, 255], outer: [40, 110, 255], ring: [180, 220, 255] },
    { name: 'Inferno', inner: [255, 245, 190], outer: [220, 24, 20], ring: [255, 180, 90] },
    { name: 'Emerald', inner: [235, 255, 245], outer: [20, 210, 150], ring: [150, 255, 210] },
    { name: 'Amethyst', inner: [255, 235, 255], outer: [150, 40, 230], ring: [230, 170, 255] },
  ];
  let PAL = PALS[0];

  // cache of the per-pixel geodesic trace (rebuilt only when the camera moves)
  const STR = 9;
  let cache = new Float32Array(COLS * ROWS * STR);
  let haveCache = false, cacheKey = '';

  function trace(incl, az) {
    const ci = Math.cos(incl), si = Math.sin(incl), ca = Math.cos(az), sa = Math.sin(az);
    const horiz = CAMR * ci;
    const camx = horiz * ca, camy = CAMR * si, camz = horiz * sa;
    // camera basis: forward toward origin, right, up
    let fx = -camx, fy = -camy, fz = -camz; const fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
    // right = forward × worldUp(0,1,0) = (-fz, 0, fx)
    let rx = -fz, ry = 0, rz = fx;
    let rl = Math.hypot(rx, ry, rz); rx /= rl; ry /= rl; rz /= rl;
    // up = right x forward
    const ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx;

    for (let py = 0; py < ROWS; py++) {
      const v = -(((py + 0.5) / ROWS) * 2 - 1);
      for (let px = 0; px < COLS; px++) {
        const u = (((px + 0.5) / COLS) * 2 - 1) * ASPECT;
        let dx = fx + (u * FOV) * rx + (v * FOV) * ux;
        let dy = fy + (u * FOV) * ry + (v * FOV) * uy;
        let dz = fz + (u * FOV) * rz + (v * FOV) * uz;
        let dl = Math.hypot(dx, dy, dz); dx /= dl; dy /= dl; dz /= dl;

        let x = camx, y = camy, z = camz;
        // conserved angular momentum squared: |pos × dir|²
        const Lx = y * dz - z * dy, Ly = z * dx - x * dz, Lz = x * dy - y * dx;
        const h2 = Lx * Lx + Ly * Ly + Lz * Lz;

        let horizon = 0, cN = 0, r1 = 0, p1 = 0, r2c = 0, p2 = 0, minR = 1e9;
        let sdx = dx, sdy = dy, sdz = dz;
        for (let k = 0; k < MAXS; k++) {
          const R2 = x * x + y * y + z * z, R = Math.sqrt(R2);
          if (R < minR) minR = R;
          if (R2 < RS2) { horizon = 1; break; }
          const dt = clamp(0.13 * R, 0.1, 0.9);
          const px0 = x, py0 = y, pz0 = z;
          const fac = -COEF * h2 / (R2 * R2 * R);        // accel = -1.5 h²/r⁵ · pos
          dx += x * fac * dt; dy += y * fac * dt; dz += z * fac * dt;
          x += dx * dt; y += dy * dt; z += dz * dt;
          if (py0 * y < 0 && cN < 2) {                    // crossed the equatorial plane
            const tt = py0 / (py0 - y);
            const hx = px0 + (x - px0) * tt, hz = pz0 + (z - pz0) * tt;
            const rr = Math.hypot(hx, hz);
            if (rr >= RIN && rr <= ROUT) { const ph = Math.atan2(hz, hx); if (cN === 0) { r1 = rr; p1 = ph; } else { r2c = rr; p2 = ph; } cN++; }
          }
          const nR2 = x * x + y * y + z * z;
          if (nR2 > ESC2 && (x * dx + y * dy + z * dz) > 0) { const l = Math.sqrt(dx * dx + dy * dy + dz * dz); sdx = dx / l; sdy = dy / l; sdz = dz / l; break; }
        }
        const i = (py * COLS + px) * STR;
        cache[i] = horizon; cache[i + 1] = r1; cache[i + 2] = p1; cache[i + 3] = r2c; cache[i + 4] = p2; cache[i + 5] = minR; cache[i + 6] = sdx; cache[i + 7] = sdy; cache[i + 8] = sdz;
      }
    }
    // remember where the camera was (for the disk's doppler beaming)
    trace.cam = [camx, camy, camz];
    haveCache = true;
  }

  // accretion-disk emission at (radius, azimuth), rotating over time, with doppler beaming
  function disk(rr, ph, t, cam, flares, out) {
    const u = (rr - RIN) / (ROUT - RIN);                 // 0 inner … 1 outer
    const omega = 1 / Math.pow(rr, 1.5);                 // Keplerian: inner spins faster
    const a = ph - t * omega * 5.5;
    const turb = fbm(Math.cos(a) * rr * 0.55 + 3, Math.sin(a) * rr * 0.55, 4);
    const arms = 0.55 + 0.45 * Math.sin(a * 2 + (1 - u) * 5 + turb * 3);
    let bright = (Math.pow(1 - u, 1.4) * (0.55 + 0.7 * arms * turb) + 0.18) * 1.5;
    bright *= smooth(0, 0.08, u) * smooth(0, 0.12, 1 - u);   // soft inner & outer edges
    // doppler beaming: the side orbiting toward the camera is brighter & bluer
    const dpx = rr * Math.cos(ph), dpz = rr * Math.sin(ph);
    let vx = -Math.sin(ph), vz = Math.cos(ph);
    let wx = cam[0] - dpx, wz = cam[2] - dpz; const wl = Math.hypot(wx, wz) || 1; wx /= wl; wz /= wl;
    const beam = clamp(1 + 0.95 * (vx * wx + vz * wz));
    const b2 = Math.pow(beam, 1.6);
    bright *= b2;
    // infalling flares
    let flare = 0;
    for (const f of flares) {
      const age = t - f.t; if (age < 0 || age > 2.2) continue;
      const rf = mix(ROUT, RIN + 0.2, clamp(age / 2.2));
      const pf = f.ph + age * 2.4;
      const dph = Math.abs(((ph - pf + Math.PI) % (2 * Math.PI)) - Math.PI);
      flare += Math.exp(-((rr - rf) * (rr - rf)) / 0.5 - dph * dph * 6) * (1 - age / 2.2) * 2.4;
    }
    const hot = clamp((1 - u) * 1.15 + (beam - 1) * 0.7);   // temperature
    const B = bright;
    out[0] += B * mix(PAL.outer[0], PAL.inner[0], hot) + flare * 255;
    out[1] += B * mix(PAL.outer[1], PAL.inner[1], hot) + flare * 245;
    out[2] += B * mix(PAL.outer[2], PAL.inner[2], hot) + flare * 255;
  }

  function stars(dx, dy, dz, out) {
    const l = Math.hypot(dx, dy, dz) || 1;
    const lon = Math.atan2(dz / l, dx / l), lat = Math.asin(clamp(dy / l, -1, 1));
    const sx = Math.round(lon * 42), sy = Math.round(lat * 42);
    const hh = h01(sx * 131 + 7, sy * 197 + 3);
    if (hh > 0.984) { const v = (hh - 0.984) / 0.016; out[0] += v * 180; out[1] += v * 195; out[2] += v * 255; }
    const neb = fbm(lon * 2.5 + 11, lat * 2.5, 3);
    const n = Math.pow(clamp(neb - 0.55) / 0.45, 2) * 16;
    out[0] += n * 0.5; out[1] += n * 0.3; out[2] += n;
  }

  const col = [0, 0, 0];
  function frame(t0, g, I = ASCII.newInput(), S = {}) {
    S.incl ??= 0.19; S.az ??= 0; S.flares ??= []; S.pidx ??= 0;
    // drag orbits the camera
    if (I.down && (I.dx || I.dy)) {
      S.az += I.dx * 0.012;
      S.incl = clamp(S.incl - I.dy * 0.008, 0.04, 1.35);
    }
    // tap cycles the disk's color mode and feeds it a flare
    for (const _ of I.taps) {
      S.pidx = (S.pidx + 1) % PALS.length;
      S.flares.push({ ph: Math.random() * 6.283, t: t0 }); if (S.flares.length > 6) S.flares.shift();
    }
    PAL = PALS[S.pidx];

    const key = Math.round(S.incl * 60) + '_' + Math.round(S.az * 60);
    if (!haveCache || key !== cacheKey) { trace(S.incl, S.az); cacheKey = key; }
    const cam = trace.cam, flares = S.flares;

    for (let py = 0; py < ROWS; py++) {
      for (let px = 0; px < COLS; px++) {
        const i = (py * COLS + px) * STR;
        col[0] = col[1] = col[2] = 0;
        const horizon = cache[i], r1 = cache[i + 1], r2c = cache[i + 3], minR = cache[i + 5];
        if (r1 > 0) disk(r1, cache[i + 2], t0, cam, flares, col);
        if (r2c > 0) disk(r2c, cache[i + 4], t0, cam, flares, col);
        // photon ring hugging the shadow
        const ring = Math.exp(-((minR - 1.5 * RS) * (minR - 1.5 * RS)) / 0.05);
        if (ring > 0.01) { col[0] += ring * PAL.ring[0]; col[1] += ring * PAL.ring[1]; col[2] += ring * PAL.ring[2]; }
        if (!horizon) stars(cache[i + 6], cache[i + 7], cache[i + 8], col);
        const m = Math.max(col[0], col[1], col[2]);
        if (m < 7) continue;                               // event-horizon shadow stays black
        g.setI(py * COLS + px, ramp(clamp(m / 230)), col[0], col[1], col[2]);
      }
    }
  }

  return { cols: COLS, rows: ROWS, loop: 30, still: 1.5, frame, weight: 'bold', hint: 'drag to orbit · tap to change the disk',
    bloom: { strength: 1.5, knee: 0.3, weights: [0.7, 1.0, 0.95, 0.75], exposure: 1.1, spread: 1.35 } };
})());
