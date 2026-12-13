/* "Gears" — a train of toothed wheels biting into each other and turning, hubs and spokes catching
   a raking light. Drag to crank them faster; tap to throw the train into reverse. */
ASCII.register('gears', (() => {
  const { clamp, mix } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 116, ROWS = 54;
  // meshing train: each gear's angular speed ∝ ±1/R, teeth ∝ R so they stay in mesh
  const G = [
    { x: 30, y: 30, R: 15, col: [150, 170, 210] },
    { x: 61, y: 24, R: 16, col: [210, 170, 120] },
    { x: 92, y: 32, R: 14, col: [150, 200, 180] },
    { x: 68, y: 46, R: 9,  col: [200, 150, 190] },
  ];
  const TPU = 1.1;                                     // teeth per unit radius

  function init(S) { S.t = 0; S.spd = 1; S.dir = 1; }

  function drawGear(g, gear, A) {
    const { x: cx, y: cy, R, col } = gear, teeth = Math.round(R * TPU), th = 1.8, rim = R * 0.42;
    for (let yy = -R - 2; yy <= R + 2; yy++) for (let xx = -(R + 2) * 2; xx <= (R + 2) * 2; xx++) {
      const px = xx / 2, py = yy, rr = Math.hypot(px, py); if (rr > R + th + 0.5) continue;
      const ang = Math.atan2(py, px);
      const tooth = Math.cos((ang - A) * teeth) > 0.2 ? th : 0;          // square-ish teeth
      const outer = R + tooth;
      let draw = false, v = 0, ch = '#';
      if (rr <= outer && rr >= R - rim) { draw = true; v = clamp(0.45 + 0.4 * Math.cos(ang - A - 0.6)); }   // rim + teeth, lit from upper-left
      else if (rr < R * 0.26) { draw = true; v = 0.6; ch = 'O'; }                                           // hub
      else {                                                                                                 // spokes
        const spoke = Math.abs(((ang - A) % (Math.PI / 2))); if (Math.min(spoke, Math.PI / 2 - spoke) < 0.12) { draw = true; v = 0.4; ch = '|'; }
      }
      if (!draw) continue;
      g.set(cx + xx, cy + yy, ch === '#' ? (v > 0.7 ? '#' : ramp(0.4 + v * 0.5)) : ch, col[0] * v + 20, col[1] * v + 20, col[2] * v + 25, 4);
    }
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.t == null) init(S);
    const dt = Math.min(I.dt, 0.1);
    if (I.down) S.spd = clamp(0.3 + Math.abs(I.ny - 0.5) * 6, 0.2, 4) * 1.6;
    else S.spd = mix(S.spd, 1, clamp(dt * 1.5));
    if (I.taps.length) S.dir *= -1;
    S.t += dt * S.spd * S.dir;
    const base = S.t;
    for (let i = 0; i < G.length; i++) {
      const sign = i % 2 ? -1 : 1;                     // neighbours spin opposite
      const A = sign * base * (16 / G[i].R);           // smaller gear spins faster
      drawGear(g, G[i], A);
    }
  }

  return { cols: COLS, rows: ROWS, still: 1.0, sim: true, frame, weight: 'bold',
    hint: 'drag to crank · tap to reverse',
    bloom: { strength: 1.2, knee: 0.4, weights: [0.6, 1.0, 0.8, 0.5], exposure: 1.05, spread: 1.1 } };
})());
