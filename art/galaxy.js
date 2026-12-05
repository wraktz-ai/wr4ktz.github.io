/* "Galaxy" — a tour of real galaxies, each rendered from its own structure.
   Tap to cycle: Milky Way · Andromeda · Whirlpool · Pinwheel · Black Eye · Sombrero · Cartwheel.
   Drag to tilt and turn it in your hands. */
ASCII.register('galaxy', (() => {
  const { clamp, mix, smooth, h01, fbm } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 162, ROWS = 72, A = 0.5, LOOP = 1e9;
  const CX = COLS / 2, CY = ROWS / 2, SCALE = ROWS * 0.46;

  const P = [
    { name: 'Milky Way', type: 'spiral', incl: 0.52, pa: 0.3, arms: 2, bar: 0.6, twist: 5.2, scale: 0.42, coreSize: 0.12, coreAmp: 1.5,
      core: [255, 206, 120], arm: [175, 195, 255], knot: [255, 120, 165], dust: 0.55, spin: 0.22, knotAmt: 1.0 },
    { name: 'Andromeda', type: 'spiral', incl: 1.12, pa: 0.5, arms: 2, bar: 0, twist: 7.5, scale: 0.52, coreSize: 0.17, coreAmp: 1.7,
      core: [255, 223, 150], arm: [150, 180, 255], knot: [255, 150, 150], dust: 0.75, spin: 0.16, knotAmt: 0.8 },
    { name: 'Whirlpool', type: 'spiral', incl: 0.33, pa: 0.0, arms: 2, bar: 0, twist: 3.8, scale: 0.4, coreSize: 0.11, coreAmp: 1.4,
      core: [255, 225, 160], arm: [120, 170, 255], knot: [255, 105, 185], dust: 0.5, spin: 0.28, knotAmt: 1.4,
      companion: { r: 1.18, ang: 1.5, size: 0.17, col: [255, 214, 150] } },
    { name: 'Pinwheel', type: 'spiral', incl: 0.26, pa: 0.2, arms: 5, bar: 0, twist: 2.8, scale: 0.47, coreSize: 0.08, coreAmp: 0.85,
      core: [255, 236, 185], arm: [160, 200, 255], knot: [255, 125, 190], dust: 0.32, spin: 0.24, knotAmt: 1.9 },
    { name: 'Black Eye', type: 'spiral', incl: 0.58, pa: 0.8, arms: 2, bar: 0, twist: 6.2, scale: 0.4, coreSize: 0.14, coreAmp: 1.6,
      core: [255, 232, 192], arm: [232, 165, 140], knot: [255, 150, 140], dust: 0.45, spin: 0.2, knotAmt: 0.7, eye: 0.92 },
    { name: 'Sombrero', type: 'edge', incl: 1.45, pa: 0.08, scale: 0.52, coreSize: 0.2, coreAmp: 2.1,
      core: [255, 240, 212], arm: [210, 216, 236], knot: [255, 205, 170], dust: 0.97, spin: 0.1, thick: 0.055, lane: -0.03 },
    { name: 'Cartwheel', type: 'ring', incl: 0.42, pa: 0.3, scale: 0.52, ringR: 0.8, ringW: 0.012, coreSize: 0.1, coreAmp: 0.7,
      core: [255, 210, 150], arm: [150, 200, 255], knot: [255, 120, 205], dust: 0.2, spin: 0.18, knotAmt: 1.6 },
  ];

  const out = [0, 0, 0];
  // armK: arm strength for knot placement; bulge + armDisk = total density
  function shade(p, r, th, armK, bulge, armDisk, spin, flash, o) {
    const warm = clamp(bulge * 1.3);
    const b = bulge + armDisk;
    let kr = 0, kg = 0, kb = 0;
    if (p.knotAmt && armK > 0.35 && r > 0.12 && r < 1.0) {
      const kn = h01(Math.floor((th - spin) * 9 + 50), Math.floor(r * 22));
      if (kn > 0.82) { const kv = (kn - 0.82) / 0.18 * p.knotAmt * armK; kr = p.knot[0] * kv; kg = p.knot[1] * kv; kb = p.knot[2] * kv; }
    }
    const cr = mix(p.arm[0], p.core[0], warm), cg = mix(p.arm[1], p.core[1], warm), cb = mix(p.arm[2], p.core[2], warm);
    const inten = clamp(b * 1.2) * (0.85 + flash * 1.4);
    o[0] += inten * cr + kr; o[1] += inten * cg + kg; o[2] += inten * cb + kb;
  }

  function frame(t0, g, I = ASCII.newInput(), S = {}) {
    S.idx ??= 0; S.flash ??= -9; S.paOff ??= 0; S.inclOff ??= 0;
    for (const _ of I.taps) { S.idx = (S.idx + 1) % P.length; S.flash = t0; S.paOff = 0; S.inclOff = 0; }
    if (I.down) { S.paOff += I.dx * 0.012; S.inclOff = clamp(S.inclOff - I.dy * 0.012, -0.5, 0.95); }
    const p = P[S.idx];
    const pa = p.pa + S.paOff, incl = clamp(p.incl + S.inclOff, 0.02, 1.5);
    const ci = Math.max(Math.cos(incl), 0.09), cpa = Math.cos(pa), spa = Math.sin(pa);
    const spin = t0 * p.spin * 6;
    const flash = clamp(1 - (t0 - S.flash) / 0.6);

    for (let py = 0; py < ROWS; py++) {
      for (let px = 0; px < COLS; px++) {
        const sx = (px + 0.5 - CX) * A, sy = (py + 0.5 - CY);
        const rx = sx * cpa + sy * spa, ry = -sx * spa + sy * cpa;   // major / minor axes (screen units)
        out[0] = out[1] = out[2] = 0;

        if (p.type === 'edge') {
          // edge-on disk + bright bulge + dark dust lane (Sombrero)
          const X = rx / SCALE, Yr = ry / SCALE;
          const bulge = p.coreAmp * Math.exp(-Math.hypot(X, Yr / 0.85) / p.coreSize) + 1.6 * Math.exp(-Math.hypot(X, Yr) / 0.04);
          let disk = Math.exp(-Math.abs(X) / p.scale) * Math.exp(-(Yr * Yr) / (p.thick * p.thick));
          const lane = Math.exp(-((Yr - p.lane) * (Yr - p.lane)) / (0.012 * 0.012)) * smooth(p.scale * 1.6, 0.2, Math.abs(X));
          disk *= 1 - p.dust * lane;
          const b = bulge + disk * 1.3;
          const warm = clamp(bulge * 1.2);
          const inten = clamp(b * 1.0) * (0.85 + flash * 1.4);
          out[0] = inten * mix(p.arm[0], p.core[0], warm); out[1] = inten * mix(p.arm[1], p.core[1], warm); out[2] = inten * mix(p.arm[2], p.core[2], warm);
        } else {
          const X = rx / SCALE, Y = (ry / ci) / SCALE;             // deproject the inclination
          const r = Math.hypot(X, Y), th = Math.atan2(Y, X);
          if (r < 1.3) {
            const armPhase = p.arms * th - Math.log(r + 0.08) * p.twist - spin;
            let arm = Math.pow(0.5 + 0.5 * Math.cos(armPhase), 3.2);
            const disk = Math.exp(-r / p.scale);
            const nuc = 1.8 * Math.exp(-r / 0.035);                  // bright nucleus
            const bulge = p.coreAmp * Math.exp(-r / p.coreSize) + nuc;
            if (p.type === 'ring') {                                // Cartwheel: bright ring + spokes
              const ring = Math.exp(-((r - p.ringR) * (r - p.ringR)) / p.ringW);
              const spoke = 0.5 + 0.5 * Math.cos(th * 9 - spin * 0.3);
              arm = ring * (0.7 + 0.3 * spoke);
              shade(p, r, th, arm, bulge * 0.5, ring * 1.3, spin, flash, out);
            } else {
              // dust lanes hug the inner edge of each arm
              const dustPhase = Math.pow(0.5 + 0.5 * Math.cos(armPhase - 0.7), 4);
              let d = disk * (0.12 + 1.5 * arm);
              d *= 1 - p.dust * dustPhase * smooth(0.12, 0.4, r) * smooth(1.15, 0.6, r);
              // bar through the core (Milky Way)
              let bar = 0;
              if (p.bar) bar = p.bar * Math.exp(-(Y * Y) / 0.012) * Math.exp(-Math.abs(X) / 0.28) * smooth(0.0, 0.05, 0.3 - r);
              // Black Eye: a dark dust shroud over one side
              if (p.eye) d *= 1 - p.eye * smooth(-0.1, 0.5, Y) * Math.exp(-((r - 0.32) * (r - 0.32)) / 0.06);
              shade(p, r, th, arm, bulge + bar, d, spin, flash, out);
            }
          }
          // companion galaxy (Whirlpool)
          if (p.companion) {
            const c = p.companion, cxw = Math.cos(c.ang) * c.r, cyw = Math.sin(c.ang) * c.r;
            const dc = Math.hypot(X - cxw, Y - cyw);
            const cb = Math.exp(-dc / c.size) * 1.3;
            out[0] += cb * c.col[0]; out[1] += cb * c.col[1]; out[2] += cb * c.col[2];
          }
        }

        // faint lensed-free background stars
        const hs = h01(px * 71 + 13, py * 59 + 7);
        if (hs > 0.992) { const v = (hs - 0.992) / 0.008 * 150; out[0] += v; out[1] += v; out[2] += v * 1.2; }

        const m = Math.max(out[0], out[1], out[2]);
        if (m < 8) continue;
        g.setI(py * COLS + px, ramp(clamp(m / 235)), out[0], out[1], out[2]);
      }
    }
  }

  return { cols: COLS, rows: ROWS, loop: 60, still: 1, frame, weight: 'bold', hint: 'tap to change galaxy · drag to tilt it',
    bloom: { strength: 1.4, knee: 0.3, weights: [0.7, 0.9, 0.85, 0.7], exposure: 1.1, spread: 1.3 } };
})());
