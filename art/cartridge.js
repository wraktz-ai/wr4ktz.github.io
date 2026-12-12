/* "Cartridge" — three rifle rounds stood on end, raymarched in glyphs: rimmed brass cases, extractor
   grooves, necked shoulders and copper-jacketed bullets under a sweeping key light. Drag to turn them. */
ASCII.register('cartridge', (() => {
  const { clamp, mix, h01 } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 132, ROWS = 56, FLOOR = -1.75, SPACING = 1.4;

  // radius of the revolved profile at height y (base -1.75, tip 1.95)
  function prof(y) {
    if (y < -1.62) return 0.5;                                   // rim
    if (y < -1.5) return 0.41;                                   // extractor groove
    if (y < -1.44) return mix(0.41, 0.485, (y + 1.5) / 0.06);
    if (y < 0.55) return mix(0.485, 0.465, (y + 1.44) / 1.99);   // body taper
    if (y < 0.8) return mix(0.465, 0.3, (y - 0.55) / 0.25);      // shoulder
    if (y < 1.12) return 0.3;                                    // neck
    const u = (y - 1.12) / 0.83;                                 // ogive
    return 0.3 * Math.sqrt(Math.max(0, 1 - Math.pow(u, 1.7))) + 0.004;
  }
  function round1(x, y, z) {
    const q = Math.hypot(x, z);
    if (q > 0.9) return q - 0.55;                                // cheap far-field bound
    const side = y < -1.75 || y > 1.95 ? 0.6 : (q - prof(y)) * 0.8;
    return Math.max(side, -1.75 - y, y - 1.95);
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.yaw == null) { S.yaw = 0.4; S.vy = 0.35; }
    const dt = Math.min(I.dt, 0.1);
    if (I.down) S.vy = clamp(I.dx / Math.max(dt, 0.016) * 0.03, -4, 4);
    else S.vy = mix(S.vy, 0.35, clamp(dt * 0.7));
    S.yaw += S.vy * dt;
    const cy = Math.cos(S.yaw), sy = Math.sin(S.yaw);
    // three rounds on a turntable
    const P = [-1, 0, 1].map((k) => [k * SPACING * cy, k * SPACING * sy]);
    const p0x = P[0][0], p0z = P[0][1], p1x = P[1][0], p1z = P[1][1], p2x = P[2][0], p2z = P[2][1];
    const sd = (x, y, z) => Math.min(round1(x - p0x, y, z - p0z), round1(x - p1x, y, z - p1z), round1(x - p2x, y, z - p2z));
    // key light orbits; cool fill from the other side
    const la = t * 0.45, L = [Math.cos(la) * 0.75, 0.6, -0.55 + Math.sin(la) * 0.35];
    { const l = Math.hypot(...L); L[0] /= l; L[1] /= l; L[2] /= l; }
    const F = [-0.6, 0.2, -0.77];
    // camera slightly above, looking down
    const CP = 0.16, ccp = Math.cos(CP), scp = Math.sin(CP), oy = 0.15 + 6.4 * scp, oz = -6.4 * ccp;

    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const u = (x + 0.5 - COLS / 2) * 0.5 / (ROWS / 2), v = (ROWS / 2 - y - 0.5) / (ROWS / 2);
      // ray in camera space, pitched down by CP
      let dx = u, dy0 = v, dz0 = 2.1;
      let dy = dy0 * ccp - dz0 * scp, dz = dy0 * scp + dz0 * ccp;
      const dl = Math.hypot(dx, dy, dz); dx /= dl; dy /= dl; dz /= dl;
      // floor intersection (for shading misses)
      const tFloor = dy < 0 ? (FLOOR - oy) / dy : Infinity;
      // ray vs the turntable's bounding box: skip marching for rays that can't hit a round
      let t0 = 0, t1 = Math.min(12, tFloor);
      for (const [o, d, lo, hi] of [[0, dx, -2.0, 2.0], [oy, dy, FLOOR, 1.96], [oz, dz, -2.0, 2.0]]) {
        if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) t1 = -1; continue; }
        let a = (lo - o) / d, b = (hi - o) / d; if (a > b) [a, b] = [b, a];
        t0 = Math.max(t0, a); t1 = Math.min(t1, b);
      }
      let tt = Math.max(0, t0), hit = false;
      if (t1 > t0) for (let i = 0; i < 72; i++) {
        const d = sd(dx * tt, oy + dy * tt, oz + dz * tt);
        if (d < 0.003) { hit = true; break; }
        tt += d; if (tt > t1 + 0.01) break;
      }
      if (!hit) {
        if (tFloor < 14) {
          // floor: soft falloff, contact shadows under each round, key-light shadow streak
          const fx = dx * tFloor, fz = oz + dz * tFloor;
          let shade = clamp(0.5 - Math.hypot(fx * 0.18, fz * 0.3) * 0.4);
          for (const [px, pz] of P) {
            const r = Math.hypot(fx - px, fz - pz);
            shade *= 0.35 + 0.65 * clamp((r - 0.45) / 0.55);
            // long shadow away from the key light
            const ax = fx - px, az = fz - pz, along = -(ax * L[0] + az * L[2]), perp = Math.abs(ax * L[2] - az * L[0]);
            if (along > 0 && along < 3) shade *= 0.55 + 0.45 * clamp((perp - 0.35 + along * 0.05) / 0.3);
          }
          if (shade > 0.03) g.set(x, y, ramp(shade * 0.26), 120 * shade + 20, 96 * shade + 16, 70 * shade + 12, 0);
        } else if (h01(x, y) > 0.993) {
          const tw = 0.5 + 0.5 * Math.sin(t * 2 + h01(y, x) * 50);
          g.set(x, y, '.', 140 * tw + 30, 110 * tw + 25, 70 * tw + 15, 0);
        }
        continue;
      }
      const px = dx * tt, py = oy + dy * tt, pz = oz + dz * tt, e = 0.002;
      let nx = sd(px + e, py, pz) - sd(px - e, py, pz), ny = sd(px, py + e, pz) - sd(px, py - e, pz), nz = sd(px, py, pz + e) - sd(px, py, pz - e);
      const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      const diff = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
      const fill = Math.max(0, nx * F[0] + ny * F[1] + nz * F[2]) * 0.3;
      let hx = L[0] - dx, hy = L[1] - dy, hz = L[2] - dz; const hl = Math.hypot(hx, hy, hz); hx /= hl; hy /= hl; hz /= hl;
      const spec = Math.pow(Math.max(0, nx * hx + ny * hy + nz * hz), 42);
      const rim = Math.pow(1 - Math.max(0, -(nx * dx + ny * dy + nz * dz)), 3) * 0.3;
      const ao = clamp(0.55 + (py - FLOOR) * 0.6);              // darker near the floor
      const bullet = py > 1.12, groove = py > -1.62 && py < -1.44;
      let [bR, bG, bB] = bullet ? [0.86, 0.46, 0.28] : [0.92, 0.7, 0.32];
      if (groove) { bR *= 0.6; bG *= 0.6; bB *= 0.6; }
      const light = (0.14 + diff * 0.78 + fill + rim) * ao;
      // filmic-ish tone map keeps brass from blowing out
      const tm = (c) => 255 * (1 - Math.exp(-c * 1.6));
      const R = tm(bR * light + spec * 0.9), G = tm(bG * light + spec * 0.85), B = tm(bB * light + spec * 0.7);
      const lum = clamp(light * 0.75 + spec * 0.6);
      g.set(x, y, ramp(clamp(0.22 + lum * 0.75)), R, G, B, 2);
    }
  }

  return { cols: COLS, rows: ROWS, still: 2.2, frame, weight: 'bold', wide: true, hint: 'drag to turn them',
    bloom: { strength: 1.0, knee: 0.5, weights: [0.5, 0.78, 0.7, 0.5], exposure: 1.06, spread: 1.1 } };
})());
