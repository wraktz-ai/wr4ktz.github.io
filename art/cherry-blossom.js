/* "Cherry Blossom" — a layered pink bloom spins out of a single mote, opens into two whorls of
   petals around a gold stamen, breathes, then peels apart on the wind and begins again.
   Move the pointer to stir the petals; tap to scatter the whole bloom. */
ASCII.register('cherry-blossom', (() => {
  const { clamp, ease, easeInOut, rng } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 150, ROWS = 128;
  const CX = COLS / 2, CY = ROWS * 0.46, AX = 1.9;
  const ROUT = 42, RIN = 25, OFF = Math.PI / 5;    // inner whorl rotated half a petal
  const N = 2600, CYCLE = 12;
  const r = rng(1337);
  const HW = Math.PI / 2.5;                          // petal angular half-pitch

  const pts = [];
  for (let i = 0; i < N; i++) {
    const q = r();
    let layer, Rl, off;
    if (q < 0.10) { layer = 2; Rl = 8; off = 0; }
    else if (q < 0.44) { layer = 1; Rl = RIN; off = OFF; }
    else { layer = 0; Rl = ROUT; off = 0; }
    const th = r() * 6.2832;
    let rr, u = 0, w = 0;
    if (layer === 2) { rr = Rl * Math.sqrt(r()); }
    else {
      const lobe = Math.abs(Math.cos(2.5 * (th - off)));
      rr = Rl * (0.16 + 0.84 * lobe) * Math.sqrt(r());
      u = clamp(rr / Rl);                              // base .. tip
      const ph = (th - off) / HW; w = (ph - Math.round(ph)) * 2;  // -1..1 across petal
    }
    pts.push({ th, rr, layer, u, w, seed: r(), ph: r() * 6.2832, spin: (r() - 0.5) * 2.4, drift: 26 + r() * 46 });
  }

  function petalCol(u, w, layer, tw) {
    const edge = Math.abs(w);
    let R_ = 206 + u * 34 + edge * 16 + tw * 16;
    let G_ = 52 + u * 128 + edge * 26;
    let B_ = 118 + u * 76 + edge * 44;
    if (edge < 0.14) { R_ += 20; G_ *= 0.86; B_ *= 0.9; }       // midrib, a touch deeper
    if (layer === 1) { R_ += 10; G_ += 16; B_ += 10; }          // inner whorl brighter
    return [R_, G_, B_];
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.burst == null) S.burst = 0;
    const dt = Math.min(I.dt || 1 / 30, 0.05);
    for (const _ of I.taps) S.burst = 1;
    S.burst = Math.max(0, S.burst - dt * 0.5);

    const c = (t % CYCLE) / CYCLE;
    const a = easeInOut(clamp(c / 0.24));
    const twist = (1 - a) * 1.35;                       // unwinds as it opens
    const rot = Math.sin(t * 0.26) * 0.14 + t * 0.06;  // gentle drift
    const breath = 0.975 + 0.025 * Math.sin(t * 1.1);
    const startFall = (L) => 0.58 + (2 - L) * 0.05;     // outer whorl peels first

    for (const p of pts) {
      const ang0 = p.th + twist + rot;
      let rad = p.rr * a * breath;
      let ang = ang0;
      let alpha = a;
      // scatter (cycle fall staggered by layer, or pointer burst)
      const fx = Math.max(ease(clamp((c - startFall(p.layer)) / 0.3)), S.burst);
      if (fx > 0) { ang += fx * p.spin; rad += fx * p.drift * (0.6 + p.seed); alpha *= (1 - fx); }
      let x = CX + Math.cos(ang) * rad * AX;
      let y = CY + Math.sin(ang) * rad + fx * fx * 20;
      // petal flutter + shimmer
      x += Math.sin(t * 1.8 + p.ph) * (0.5 + p.u * 0.7);
      y += Math.cos(t * 1.5 + p.ph) * (0.4 + p.u * 0.5);
      // pointer stir
      if (I.over) { const dx = x - I.x, dy = y - I.y, dd = dx * dx * 0.3 + dy * dy; if (dd < 150) { const f = (150 - dd) / 150; x += dx * 0.05 * f; y += dy * 0.05 * f; } }
      if (alpha <= 0.03) continue;
      const tw = 0.5 + 0.5 * Math.sin(t * 3.4 + p.ph);
      const b = alpha * (0.68 + 0.32 * tw);
      let col, z, ch;
      if (p.layer === 2) { col = [255, 206 + tw * 34, 92]; z = 4; ch = p.seed > 0.6 ? '✦' : '★'; }
      else { col = petalCol(p.u, p.w, p.layer, tw); z = p.layer === 1 ? 3 : 1 + (p.u > 0.6 ? 1 : 0); ch = ramp(0.42 + 0.48 * p.u + tw * 0.08); }
      g.set(x, y, ch, col[0] * b, col[1] * b, col[2] * b, z);
    }
    // gold filaments radiating from the stamen
    for (let k = 0; k < 14; k++) {
      const an = k / 14 * 6.2832 + rot, len = (6 + Math.sin(t * 2 + k) * 1.5) * a;
      g.set(CX + Math.cos(an) * len * AX, CY + Math.sin(an) * len, '·', 255, 220, 120, 3);
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: CYCLE, still: CYCLE * 0.42, frame, weight: 'bold',
    hint: 'move to stir the petals · tap to scatter the bloom',
    bloom: { strength: 0.95, knee: 0.4, weights: [0.5, 0.8, 0.7, 0.5], exposure: 1.05, spread: 1.15 },
  };
})());
