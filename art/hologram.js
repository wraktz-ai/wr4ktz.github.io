/* "Hologram" — a wireframe model turning in a projected cone of light, flickering with
   scanlines and the odd glitch, beamed up from an emitter base.
   Drag to rotate it; tap to switch the model. */
ASCII.register('hologram', (() => {
  const { clamp, mix, noise, h01 } = ASCII.util;
  const COLS = 122, ROWS = 86, A = 0.5;
  const CX = COLS / 2, CY = ROWS * 0.44, SC = Math.min(CX * A, CY) * 0.62;
  const D = Math.PI / 180;
  const globe = () => { const P = []; for (let la = -60; la <= 60; la += 30) { const l = []; for (let lo = 0; lo <= 360; lo += 18) { const rl = Math.cos(la * D); l.push([rl * Math.cos(lo * D), Math.sin(la * D), rl * Math.sin(lo * D)]); } P.push(l); } for (let lo = 0; lo < 180; lo += 30) { const l = []; for (let la = -90; la <= 90; la += 18) { l.push([Math.cos(la * D) * Math.cos(lo * D), Math.sin(la * D), Math.cos(la * D) * Math.sin(lo * D)]); } P.push(l); } return P; };
  const octa = () => { const e = [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]], T = [0, 1, 0], B = [0, -1, 0]; const P = [[...e, e[0]]]; for (const v of e) P.push([T, v, B]); return P; };
  const pyr = () => { const b = [[-.8, -.6, -.8], [.8, -.6, -.8], [.8, -.6, .8], [-.8, -.6, .8]], a = [0, .95, 0]; const P = [[...b, b[0]]]; for (const v of b) P.push([v, a]); P.push([b[0], b[2]], [b[1], b[3]]); return P; };
  const MODELS = [globe(), octa(), pyr()];

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.rot ??= 0; S.vel ??= 0.5; S.tilt ??= -0.25; S.model ??= 0;
    const dt = Math.min(I.dt, 0.05);
    for (const _ of I.taps) S.model = (S.model + 1) % MODELS.length;
    if (I.down && I.over) { S.vel = clamp(-I.dx * 0.03, -3, 3); S.tilt = clamp(S.tilt + I.dy * 0.01, -1.1, 1.1); }
    else S.vel = mix(S.vel, 0.5, 0.02);
    S.rot += S.vel * dt;
    const cr = Math.cos(S.rot), sr = Math.sin(S.rot), ct = Math.cos(S.tilt), st = Math.sin(S.tilt);
    const flick = 0.78 + 0.22 * noise(t * 5, 0) + (h01(t * 60 | 0, 3) > 0.96 ? -0.4 : 0);   // flicker + dropout
    const glitchY = h01(t * 40 | 0, 9) > 0.9 ? (((t * 7) | 0) % ROWS) : -1, glitchDx = (h01(t * 40 | 0, 11) - 0.5) * 10;

    const proj = (p) => {
      let x = p[0], y = p[1], z = p[2];
      let x1 = x * cr + z * sr, z1 = -x * sr + z * cr;        // rotate Y
      let y1 = y * ct - z1 * st, z2 = y * st + z1 * ct;       // rotate X
      return [CX + x1 * SC / A, CY - y1 * SC, z2];
    };

    // projector base + light cone
    for (let dx = -5; dx <= 5; dx++) g.set(CX + dx, ROWS - 3, '▀', 60, 180, 210, 2);
    for (let dx = -3; dx <= 3; dx++) g.set(CX + dx, ROWS - 2, '█', 40, 120, 150, 2);
    for (let y = CY; y < ROWS - 3; y++) { const f = (y - CY) / (ROWS - 3 - CY); const w = 2 + f * (SC / A * 1.1); for (let dx = -w; dx <= w; dx += 1) { const e = clamp(1 - Math.abs(dx) / w); const v = e * (1 - f) * 0.14 * flick; if (v < 0.02) continue; g.set(CX + dx, y, '·', 10 * v, 120 * v, 150 * v, 1); } }

    // scanlines
    for (let y = 0; y < ROWS; y += 2) for (let x = 0; x < COLS; x++) g.setI(y * COLS + x, ASCII.gi('·'), 4, 20, 26);

    // draw the model's polylines
    const P = MODELS[S.model];
    for (const line of P) {
      let prev = null;
      for (const pt of line) {
        const q = proj(pt);
        if (prev) {
          const n = Math.max(2, Math.hypot((q[0] - prev[0]) * A, q[1] - prev[1]) | 0);
          for (let k = 0; k <= n; k++) {
            const f = k / n, z = mix(prev[2], q[2], f);
            const depth = clamp(0.4 + (z + 1) / 2 * 0.6);     // nearer = brighter
            let X = mix(prev[0], q[0], f), Y = mix(prev[1], q[1], f);
            if ((Y | 0) === glitchY) X += glitchDx;           // glitch slice
            const v = depth * flick;
            g.set(X, Y, '•', 70 * v, 220 * v, 255 * v, 5 + depth);
          }
        }
        prev = q;
      }
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, frame, weight: 'bold',
    hint: 'drag to rotate · tap to switch the model',
    bloom: { strength: 1.5, knee: 0.3, weights: [0.7, 1.0, 0.9, 0.7], exposure: 1.15, spread: 1.4 },
  };
})());
