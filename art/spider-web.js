/* "Spider Web" — a dew-beaded orb web strung between the dark, a spider waiting at the hub, the
   silk trembling in the night air. Tap to pluck a thread and send a ripple out; drag to tug the web. */
ASCII.register('spider-web', (() => {
  const { clamp, mix, h01 } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 104, ROWS = 54, CX = COLS / 2, CY = ROWS / 2;
  const SPOKES = 12, RINGS = 8, RMAX = 24;

  function init(S) { S.t = 0; S.ripples = []; S.tug = { x: 0, y: 0 }; S.dew = []; for (let i = 0; i < 46; i++) S.dew.push({ sp: (Math.random() * SPOKES) | 0, ring: 1 + Math.random() * RINGS, k: Math.random() }); }
  const pt = (sp, r, S, T) => {                                // a point on the web (spoke sp, radius r)
    const a = sp / SPOKES * Math.PI * 2;
    let x = Math.cos(a) * r, y = Math.sin(a) * r * 0.82;
    // sway + ripple displacement along the radial
    const base = 0.5 * Math.sin(T * 1.2 + r * 0.1);
    let disp = base;
    for (const rp of S.ripples) { const d = Math.abs(r - rp.rad); if (d < 4) disp += rp.amp * Math.cos(d * 0.8) * (1 - d / 4); }
    const nx = Math.cos(a), ny = Math.sin(a);
    x += nx * disp + S.tug.x * (r / RMAX); y += ny * disp + S.tug.y * (r / RMAX);
    return [CX + x * 2, CY + y];
  };

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.t == null) init(S);
    const dt = Math.min(I.dt, 0.1); S.t += dt; const T = S.t;
    S.tug.x = mix(S.tug.x, I.down ? (I.nx - 0.5) * 8 : 0, clamp(dt * 3));
    S.tug.y = mix(S.tug.y, I.down ? (I.ny - 0.5) * 8 : 0, clamp(dt * 3));
    if (I.taps.length) S.ripples.push({ rad: 0, amp: 2.4 });
    // idle: a faint ripple now and then so the still looks alive
    if (!I.over && Math.sin(T * 0.7) > 0.995) S.ripples.push({ rad: 0, amp: 1.4 });
    S.ripples = S.ripples.filter((r) => { r.rad += dt * 26; r.amp *= (1 - dt * 0.9); return r.rad < RMAX + 4 && r.amp > 0.05; });

    // radial spokes
    for (let sp = 0; sp < SPOKES; sp++) {
      let prev = pt(sp, 0.4, S, T);
      for (let r = 1; r <= RMAX; r += 1) {
        const p = pt(sp, r, S, T);
        g.set(p[0], p[1], '.', 90, 110, 130, 2);
        prev = p;
      }
    }
    // spiral capture threads between spokes
    for (let ring = 1; ring <= RINGS; ring++) {
      const rad = ring / RINGS * RMAX;
      for (let sp = 0; sp < SPOKES; sp++) {
        const a = pt(sp, rad, S, T), b = pt((sp + 1) % SPOKES, rad, S, T);
        const steps = 6;
        for (let k = 0; k <= steps; k++) { const kk = k / steps; const x = mix(a[0], b[0], kk), y = mix(a[1], b[1], kk); g.set(x, y, '-', 70, 92, 120, 2); }
      }
    }
    // dew drops catching light
    for (const d of S.dew) { const p = pt(d.sp, d.ring / RINGS * RMAX, S, T); const tw = 0.5 + 0.5 * Math.sin(T * 2 + d.k * 6.28); g.set(p[0], p[1], d.k > 0.7 ? 'o' : '.', mix(120, 220, tw), mix(150, 235, tw), mix(190, 255, tw), 5); }

    // the spider at the hub
    const hub = pt(0, 0, S, T);
    for (let yy = -1; yy <= 1; yy++) for (let xx = -1; xx <= 1; xx++) g.set(CX + xx, CY + yy, '#', 40, 40, 48, 6);
    g.set(CX, CY, '@', 70, 60, 70, 7);
    for (let L = 0; L < 8; L++) { const a = (L / 8) * Math.PI * 2 + 0.2 * Math.sin(T * 3 + L); const legx = CX + Math.cos(a) * 5, legy = CY + Math.sin(a) * 2.6; g.set((CX + legx) / 2, (CY + legy) / 2, '/', 50, 48, 56, 6); g.set(legx, legy, '.', 40, 38, 46, 6); }
  }

  return { cols: COLS, rows: ROWS, still: 1.5, sim: true, frame, weight: 'bold',
    hint: 'tap to pluck a thread · drag to tug the web',
    bloom: { strength: 1.15, knee: 0.4, weights: [0.6, 1.0, 0.8, 0.5], exposure: 1.05, spread: 1.1 } };
})());
