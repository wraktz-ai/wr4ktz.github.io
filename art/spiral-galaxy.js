/* "Spiral Galaxy" — a tilted violet disc: two luminous arms wind out of a white-hot core through
   dark dust lanes, dusted with pink star-forming clusters. Move the pointer to tug the spin;
   tap to flare the core. */
ASCII.register('spiral-galaxy', (() => {
  const { clamp, rng, smooth } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 224, ROWS = 120;
  const CX = COLS / 2, CY = ROWS / 2, AXX = 98, AXY = 41;
  const r = rng(9);
  // star motes + pink HII clusters riding the disc
  const stars = [];
  for (let i = 0; i < 420; i++) {
    const rr = Math.pow(r(), 0.7), a = r() * 6.2832;
    stars.push({ rr, a, seed: r(), ph: r() * 6.2832, hii: r() < 0.22 });
  }

  function discColor(rr, v) {
    // white-hot core -> hot pink -> violet -> deep indigo rim
    let R_, G_, B_;
    if (rr < 0.17) { const h = clamp(1 - rr / 0.17); R_ = 180 + h * 75; G_ = 120 + h * 120; B_ = 220 + h * 35; }
    else if (rr < 0.45) { const f = (rr - 0.17) / 0.28; R_ = 210 - f * 70; G_ = 70 + f * 10; B_ = 210 + f * 30; }
    else { const f = clamp((rr - 0.45) / 0.65); R_ = 140 - f * 70; G_ = 50 - f * 24; B_ = 200 - f * 70; }
    const b = clamp(v) ** 0.9;
    return [R_ * b, G_ * b, B_ * b];
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.flare == null) S.flare = 0;
    const dt = Math.min(I.dt || 1 / 30, 0.05);
    for (const _ of I.taps) S.flare = 1;
    S.flare = Math.max(0, S.flare - dt * 0.7);
    const spin = t * 0.4 + (I.over ? (I.nx - 0.5) * 3 : 0);

    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const dx = (x - CX) / AXX, dy = (y - CY) / AXY;
      const rr = Math.hypot(dx, dy);
      if (rr > 1.12) continue;
      const ang = Math.atan2(dy, dx);
      const logr = Math.log(rr + 0.12);
      const arm = 0.5 + 0.5 * Math.cos(2 * ang + logr * 6.5 - spin * 2);   // two winding arms
      const rings = 0.5 + 0.5 * Math.sin(rr * 30 - t * 1.6);
      const fall = clamp(1 - rr) ** 1.3;
      let v = (arm * 0.82 + rings * 0.16) * fall * (0.42 + 0.58 * arm);     // light rides the arms
      // dust lane: darken the trailing edge of each arm
      const dust = smooth(0.18, 0.5, 0.5 - 0.5 * Math.cos(2 * ang + logr * 6.5 - spin * 2 + 0.9));
      v *= (0.45 + 0.55 * dust);
      const core = clamp(1 - rr / 0.15);
      v = Math.max(v, core * (1 + S.flare));
      if (v < 0.08) continue;
      const col = discColor(rr, v);
      g.set(x, y, ramp(clamp(v * 1.08)), col[0], col[1], col[2], 0);
    }

    // star motes + pink star-forming clusters
    for (const s of stars) {
      const a = s.a + spin * (0.5 + s.rr * 0.9);
      const x = CX + Math.cos(a) * s.rr * AXX, y = CY + Math.sin(a) * s.rr * AXY;
      const tw = 0.5 + 0.5 * Math.sin(t * 4 + s.ph);
      if (tw < 0.32) continue;
      const b = tw * clamp(1 - s.rr * 0.6);
      if (s.hii) g.set(x, y, tw > 0.75 ? '∗' : '·', 255 * b, 120 * b, 190 * b, 2);
      else g.set(x, y, tw > 0.8 ? '*' : '·', 225 * b, 195 * b, 255 * b, 2);
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2.4, frame, weight: 'bold', wide: true,
    hint: 'move to tug the spin · tap to flare the core',
    bloom: { strength: 1.1, knee: 0.38, weights: [0.5, 0.85, 0.8, 0.6], exposure: 1.1, spread: 1.25 },
  };
})());
