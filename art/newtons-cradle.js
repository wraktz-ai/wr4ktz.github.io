/* "Newton's Cradle" — five steel balls on a frame, the click of momentum passing end to end while
   the middle hangs dead still. Drag a ball aside and let go; tap to feed it more energy. */
ASCII.register('newtons-cradle', (() => {
  const { clamp, mix } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 108, ROWS = 50, N = 5;
  const TOPY = 7, LEN = 24, SPACE = 10, CX = COLS / 2;
  const BX = i => CX + (i - (N - 1) / 2) * SPACE * 2;          // x-centre of ball i anchor (cell*2 space)

  function init(S) { S.t = 0; S.amp = 0.9; S.om = Math.sqrt(9.8 / LEN) * 2.2; S.drag = 0; }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.t == null) init(S);
    const dt = Math.min(I.dt, 0.1); S.t += dt;
    // pointer: pull a ball aside (sets amplitude), tap to boost
    if (I.down) { S.drag = clamp(Math.abs((I.x / 2 - CX / 1) / (COLS)) * 3); S.amp = clamp(0.2 + Math.abs(I.nx - 0.5) * 2.2); S.t = 0; }
    if (I.taps.length) S.amp = clamp(S.amp + 0.3);
    S.amp = Math.max(0, S.amp - dt * 0.02);                    // near-frictionless

    const swing = S.amp * Math.cos(S.t * S.om);                // + => right end out, - => left end out
    const rightLift = Math.max(0, swing), leftLift = Math.max(0, -swing);

    // frame: top beam + side posts, sized to the outer balls
    const fx0 = Math.max(1, BX(0) - 5), fx1 = Math.min(COLS - 2, BX(N - 1) + 5), fby = Math.min(ROWS - 2, TOPY + LEN + 4);
    for (let x = fx0; x <= fx1; x += 1) { g.set(x, TOPY - 1, '=', 150, 155, 170, 4); g.set(x, fby, '=', 90, 94, 108, 2); }
    for (const sx of [fx0, fx1]) for (let y = TOPY - 1; y <= fby; y++) g.set(sx, y, '|', 120, 124, 140, 3);

    for (let i = 0; i < N; i++) {
      const ax = BX(i);
      let ang = 0;
      if (i === N - 1) ang = rightLift;                        // outer-right swings on +swing
      else if (i === 0) ang = -leftLift;                       // outer-left swings on -swing
      const bx = ax + Math.sin(ang) * LEN * 2;
      const by = TOPY + Math.cos(ang) * LEN;
      // string
      const steps = 20; for (let k = 1; k < steps; k++) { const t2 = k / steps; g.set(mix(ax, bx, t2), mix(TOPY, by, t2), '.', 110, 114, 130, 2); }
      // ball with a little specular highlight
      for (let dy = -1; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) {
        const d = Math.hypot(dx / 2, dy); if (d > 1.2) continue;
        const spec = clamp(1 - Math.hypot((dx + 0.8) / 2, dy + 0.5) / 1.3);
        const v = clamp(0.4 + 0.6 * spec);
        g.set(bx + dx, by + dy, spec > 0.6 ? '@' : ramp(0.5 + v * 0.4), mix(120, 255, v), mix(130, 255, v), mix(150, 255, v), 6);
      }
    }
  }

  return { cols: COLS, rows: ROWS, still: 0.9, sim: true, frame, weight: 'bold',
    hint: 'drag a ball aside · tap to add energy',
    bloom: { strength: 1.15, knee: 0.4, weights: [0.6, 1.0, 0.8, 0.5], exposure: 1.04, spread: 1.05 } };
})());
