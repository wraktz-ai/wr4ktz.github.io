/* "Spiral Galaxy" — a tilted disc of violet light, concentric rings turning around a white-hot
   core while two faint arms sweep through. Move the pointer to tug the spin; tap to flare the core. */
ASCII.register('spiral-galaxy', (() => {
  const { clamp, rng } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 172, ROWS = 92;
  const CX = COLS / 2, CY = ROWS / 2;
  const AXX = 74, AXY = 30;              // elliptical disc (tilted, wide)
  const r = rng(9);
  // a scatter of star motes riding the disc, for sparkle on top of the ring field
  const stars = [];
  for (let i = 0; i < 240; i++) { const rr = Math.sqrt(r()), a = r() * 6.2832; stars.push({ rr, a, seed: r(), ph: r() * 6.2832 }); }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.flare == null) S.flare = 0;
    const dt = Math.min(I.dt || 1 / 30, 0.05);
    for (const _ of I.taps) S.flare = 1;
    S.flare = Math.max(0, S.flare - dt * 0.7);
    const spin = t * 0.5 + (I.over ? (I.nx - 0.5) * 3 : 0);

    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const dx = (x - CX) / AXX, dy = (y - CY) / AXY;
      const rr = Math.hypot(dx, dy);
      if (rr > 1.12) continue;
      const ang = Math.atan2(dy, dx);
      // concentric rings pushing outward + two spiral arms
      const rings = 0.5 + 0.5 * Math.sin(rr * 26 - t * 2.2);
      const arms = 0.5 + 0.5 * Math.sin(2 * ang + rr * 9 - spin * 2);
      const falloff = clamp(1 - rr) ** 1.3;
      let v = (rings * 0.72 + arms * 0.5) * falloff;
      // core
      const core = clamp(1 - rr / 0.16);
      v = Math.max(v, core * (1 + S.flare));
      if (v < 0.08) continue;
      // violet body -> magenta highs -> white core
      let R_, G_, B_;
      if (rr < 0.14) { const h = clamp(core + S.flare); R_ = 230 + h * 25; G_ = 190 + h * 60; B_ = 250; }
      else { R_ = 70 + v * 150; G_ = 20 + v * 70; B_ = 110 + v * 130; }
      const b = clamp(v) ** 0.9;
      g.set(x, y, ramp(clamp(v * 1.1)), R_ * b, G_ * b, B_ * b, 0);
    }

    // star motes
    for (const s of stars) {
      const a = s.a + spin * (0.6 + s.rr * 0.8);
      const rr = s.rr;
      const x = CX + Math.cos(a) * rr * AXX, y = CY + Math.sin(a) * rr * AXY;
      const tw = 0.5 + 0.5 * Math.sin(t * 4 + s.ph);
      if (tw < 0.35) continue;
      const b = tw * clamp(1 - rr * 0.7);
      g.set(x, y, tw > 0.8 ? '*' : '·', 220 * b, 180 * b, 255 * b, 2);
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2.4, frame, weight: 'bold', wide: true,
    hint: 'move to tug the spin · tap to flare the core',
    bloom: { strength: 1.1, knee: 0.38, weights: [0.5, 0.85, 0.8, 0.6], exposure: 1.1, spread: 1.25 },
  };
})());
