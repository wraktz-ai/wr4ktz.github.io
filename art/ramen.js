/* "Ramen" — a steaming bowl: broth, a soft egg, nori and chashu, chopsticks lifting a tangle of
   noodles while steam curls off the top. Drag the chopsticks up and down; tap to stir the steam. */
ASCII.register('ramen', (() => {
  const { clamp, mix, h01, noise } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 92, ROWS = 56, CX = COLS / 2;
  const RIM = Math.round(ROWS * 0.56), RW = 30;             // bowl rim y and half-width

  function init(S) { S.t = 0; S.lift = 0.3; S.stir = 0; }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.t == null) init(S);
    const dt = Math.min(I.dt, 0.1); S.t += dt; const T = S.t;
    S.lift = mix(S.lift, I.down ? clamp(1 - I.ny) : 0.3 + 0.15 * Math.sin(T * 0.8), clamp(dt * 4));
    if (I.taps.length) S.stir = 1;
    S.stir = Math.max(0, S.stir - dt * 0.6);

    // steam rising off the broth
    for (let i = 0; i < 5; i++) {
      const baseX = CX - 16 + i * 8;
      for (let y = RIM - 3; y > 4; y--) {
        const k = (RIM - 3 - y) / (RIM - 7);
        const sway = Math.sin(y * 0.4 - T * 2 + i) * (2 + 3 * k) + S.stir * Math.sin(y + T * 10) * 3;
        const a = clamp((0.6 - k) * (0.5 + 0.5 * noise(i, y * 0.2 - T)));
        if (a > 0.1 && h01(i * 9 + (baseX | 0), y) > 0.45) g.set(baseX + sway, y, a > 0.35 ? '(' : '.', 200 * a + 40, 210 * a + 40, 220 * a + 45, 3);
      }
    }

    // bowl body (below the rim), with a decorative band
    for (let y = RIM; y < ROWS; y++) {
      const k = (y - RIM) / (ROWS - RIM);
      const w = RW * (1 - k * k * 0.8);                     // rounded bowl
      for (let x = -w; x <= w; x++) {
        const edge = Math.abs(x) > w - 1.5;
        const band = (y === RIM + 2 || y === RIM + 3);
        const shade = clamp(0.45 + 0.4 * (1 - Math.abs(x) / w) - k * 0.2);
        const col = band ? [90, 150, 230] : [230, 236, 245];
        g.set(CX + x, y, edge ? '#' : band ? '~' : ramp(0.4 + shade * 0.4), col[0] * shade + 20, col[1] * shade + 20, col[2] * shade + 25, edge ? 4 : 2);
      }
    }
    // broth surface (ellipse) with toppings
    for (let yy = -3; yy <= 3; yy++) for (let xx = -RW + 1; xx <= RW - 1; xx++) {
      const px = xx / (RW - 1), py = yy / 3; if (px * px + py * py > 1) continue;
      let v = 0.45 + 0.1 * Math.sin(xx * 0.5 + T * 2);
      g.set(CX + xx, RIM + yy, ramp(0.4 + v * 0.3), mix(120, 200, v), mix(70, 130, v), mix(30, 60, v), 2);
    }
    // toppings: soft egg (left), nori sheet (right), chashu (front), scallions
    const egg = [CX - 14, RIM - 1];
    for (let yy = -2; yy <= 2; yy++) for (let xx = -4; xx <= 4; xx++) { const d = Math.hypot(xx / 2, yy); if (d < 2.3) { const yolk = d < 1.1; g.set(egg[0] + xx, egg[1] + yy, yolk ? '@' : '#', yolk ? 255 : 250, yolk ? 170 : 240, yolk ? 60 : 235, 3); } }
    for (let yy = -3; yy <= 1; yy++) for (let xx = -2; xx <= 3; xx++) g.set(CX + 12 + xx, RIM - 2 + yy, '#', 20, 60, 40, 3);   // nori
    for (let yy = -1; yy <= 1; yy++) for (let xx = -4; xx <= 4; xx++) { const d = Math.hypot(xx / 2, yy); if (d < 2.2) g.set(CX + 2 + xx, RIM + 1 + yy, ramp(0.6), 190, 120, 95, 3); }   // chashu
    for (let i = 0; i < 10; i++) g.set(CX - 8 + h01(i, 1) * 16, RIM - 1 + (h01(i, 2) - 0.5) * 4, 'o', 120, 220, 120, 3);        // scallions

    // chopsticks lifting noodles
    const lift = S.lift, tipY = RIM - 2 - lift * 16, tipX = CX + 4;
    for (const off of [-1.2, 1.2]) {
      for (let k = 0; k < 30; k++) { const kk = k / 29; g.set(tipX + off * 2 + kk * 16, tipY - kk * 14, '=', 200, 170, 120, 5); }
    }
    // noodles hanging from the chopstick tip
    for (let i = 0; i < 7; i++) {
      const nx = tipX + (i - 3) * 1.2;
      for (let k = 0; k < 10 + lift * 10; k++) { const y = tipY + k; const wob = Math.sin(k * 0.6 + i + T * 3) * 1.5 * (k / 10); g.set(nx + wob, y, '(', 245, 230, 170, 4); }
    }
  }

  return { cols: COLS, rows: ROWS, still: 1.4, sim: true, frame, weight: 'bold',
    hint: 'drag the chopsticks · tap to stir the steam',
    bloom: { strength: 1.2, knee: 0.4, weights: [0.6, 1.0, 0.8, 0.5], exposure: 1.06, spread: 1.1 } };
})());
