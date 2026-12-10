/* "Cherry Blossom" — a pink bloom gathers out of a single drifting mote, opens into five
   petals, then lets the wind pull them apart and begins again. Move the pointer to stir the
   petals; tap to scatter the whole bloom at once. */
ASCII.register('cherry-blossom', (() => {
  const { clamp, ease, easeInOut, rng } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 120, ROWS = 104;
  const CX = COLS / 2, CY = ROWS * 0.47, AX = 1.9;   // x-stretch so the round bloom reads round
  const R = 34;                                       // bloom radius in grid-y units
  const N = 1500;
  const CYCLE = 11;                                    // seconds per loop
  const r = rng(1337);

  // home points: a five-petal rose (r = |cos 2.5θ|) plus a gold stamen cluster
  const pts = [];
  for (let i = 0; i < N; i++) {
    const center = r() < 0.12;
    let rr, th, kind;
    if (center) { rr = R * 0.17 * Math.sqrt(r()); th = r() * 6.2832; kind = 2; }
    else {
      th = r() * 6.2832;
      const lobe = Math.abs(Math.cos(2.5 * th));       // five petals
      rr = R * (0.16 + 0.84 * lobe) * Math.sqrt(r());
      kind = rr > R * 0.55 * (0.4 + lobe) ? 1 : 0;      // outer petal vs inner
    }
    const hx = CX + Math.cos(th) * rr * AX;
    const hy = CY + Math.sin(th) * rr;
    const sa = th + (r() - 0.5) * 1.1, sp = 0.5 + r() * 1.5;   // scatter direction
    pts.push({ hx, hy, th, rr, kind, vx: Math.cos(sa) * sp, vy: Math.sin(sa) * sp - 0.35 + r() * 0.4, ph: r() * 6.2832, seed: r() });
  }

  function petalColor(f, tw) {                          // f=0 center .. 1 edge
    return [232 - f * 26 + tw * 22, 64 + f * 104, 128 + f * 78];
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.burst == null) S.burst = 0;
    const dt = Math.min(I.dt || 1 / 30, 0.05);
    for (const _ of I.taps) S.burst = 1;
    S.burst = Math.max(0, S.burst - dt * 0.5);

    const c = (t % CYCLE) / CYCLE;
    const assemble = easeInOut(clamp(c / 0.22));
    const fallE = ease(clamp((c - 0.62) / 0.28));
    const sway = Math.sin(t * 0.8) * 1.3;
    const breath = 0.97 + 0.03 * Math.sin(t * 1.3);

    for (const p of pts) {
      let x = CX + (p.hx - CX) * assemble * breath + sway * (p.rr / R);
      let y = CY + (p.hy - CY) * assemble * breath;
      let alpha = assemble;
      // shimmer
      x += Math.sin(t * 3 + p.ph) * 0.5;
      y += Math.cos(t * 2.6 + p.ph) * 0.35;
      // pointer stir
      if (I.over) { const dx = x - I.x, dy = y - I.y, dd = dx * dx * 0.3 + dy * dy; if (dd < 130) { const f = (130 - dd) / 130; x += dx * 0.05 * f; y += dy * 0.05 * f; } }
      // scatter on the wind (cycle fall + pointer burst)
      const fx = Math.max(fallE, S.burst);
      if (fx > 0) {
        const sp = fx * (0.6 + p.seed);
        x += p.vx * sp * 26;
        y += (p.vy * sp * 22 + fx * fx * 18);
        alpha *= (1 - fx);
      }
      if (alpha <= 0.03) continue;
      const tw = 0.5 + 0.5 * Math.sin(t * 4 + p.ph);
      const b = alpha * (0.7 + 0.3 * tw);
      let col, z;
      if (p.kind === 2) { col = [255, 206 + tw * 34, 92]; z = 3; }
      else { col = petalColor(clamp(p.rr / R), tw); z = p.kind === 1 ? 2 : 1; }
      const gv = 0.42 + 0.48 * (p.rr / R) + tw * 0.08;
      g.set(x, y, p.kind === 2 ? '✦' : ramp(gv), col[0] * b, col[1] * b, col[2] * b, z);
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: CYCLE, still: CYCLE * 0.4, frame, weight: 'bold',
    hint: 'move to stir the petals · tap to scatter the bloom',
    bloom: { strength: 0.95, knee: 0.4, weights: [0.5, 0.8, 0.7, 0.5], exposure: 1.05, spread: 1.15 },
  };
})());
