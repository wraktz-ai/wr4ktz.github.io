/* "Vinyl" — a record spinning under a tonearm, grooves catching a slow band of light, the label
   turning at the centre. Drag left/right to scratch it back and forth; tap to lift or drop the needle. */
ASCII.register('vinyl', (() => {
  const { clamp, mix, h01 } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 108, ROWS = 56, CX = COLS / 2 - 4, CY = ROWS / 2, R = 24;

  function init(S) { S.t = 0; S.ang = 0; S.vel = 2.2; S.needle = 1; S.lastx = null; S.scrub = 0; }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.t == null) init(S);
    const dt = Math.min(I.dt, 0.1); S.t += dt;
    // scratch: dragging adds angular velocity; otherwise ease back to a steady 33rpm-ish spin
    if (I.down && S.lastx != null) { S.scrub = (I.x - S.lastx) * 0.22; S.vel = mix(S.vel, S.scrub / dt * 0.02, clamp(dt * 8)); }
    else S.vel = mix(S.vel, S.needle ? 2.2 : 0, clamp(dt * 2));
    S.lastx = I.down ? I.x : null;
    S.ang += S.vel * dt;
    if (I.taps.length) S.needle ^= 1;
    const A = S.ang, spinning = Math.abs(S.vel) > 0.3;

    // the disc
    const sweep = S.t * 0.6;                                   // moving sheen angle
    for (let y = CY - R; y <= CY + R; y++) {
      for (let x = CX - 2 * R; x <= CX + 2 * R; x++) {
        const nx = (x - CX) / 2, ny = y - CY, rr = Math.hypot(nx, ny);
        if (rr > R + 0.5) continue;
        const th = Math.atan2(ny, nx);
        if (rr < R * 0.28) {                                   // centre label
          const lab = 0.5 + 0.5 * Math.sin(th * 6 + A * 2);
          const spk = Math.abs(((th + A) % (Math.PI / 3)) - Math.PI / 6) < 0.09;   // turning spokes
          g.set(x, y, rr < 1.6 ? 'o' : spk ? '/' : ramp(0.5 + 0.3 * lab),
            mix(120, 255, lab), mix(150, 210, lab) * 0.7, mix(60, 90, lab), 5);
          continue;
        }
        // grooves: fine concentric rings, plus a rotating specular band
        const groove = 0.5 + 0.5 * Math.sin(rr * 2.3);
        const spec = Math.max(0, Math.cos(th - sweep)) ** 3 + Math.max(0, Math.cos(th - sweep - Math.PI)) ** 3;
        let v = 0.12 + 0.12 * groove + 0.6 * spec * (0.4 + 0.6 * groove);
        if (rr > R - 1) v *= 0.4;                               // rim
        v = clamp(v);
        const b = 30 + 200 * spec;
        g.set(x, y, v > 0.25 ? ramp(clamp(0.2 + v)) : '.', b * 0.8 + 18, b * 0.85 + 20, b + 26, 3);
      }
    }
    // spindle hole
    g.set(CX, CY, 'O', 10, 12, 16, 6);

    // tonearm: pivots top-right, rests out near the rim when the needle is down
    const pivX = CX + 2 * R + 6, pivY = CY - R - 2;
    const rest = S.needle ? -0.62 : -0.30;
    const targX = CX + 2 * (R - 2) * Math.cos(2.4), targY = CY + (R - 2) * Math.sin(2.4);
    const steps = 46;
    for (let i = 0; i <= steps; i++) {
      const k = i / steps;
      const ax = mix(pivX, targX, k * (S.needle ? 1 : 0.86));
      const ay = mix(pivY, targY, k * (S.needle ? 1 : 0.86)) + Math.sin(k * Math.PI) * rest * 3;
      g.set(ax, ay, i > steps - 3 ? 'V' : '=', 150, 158, 170, 8);
    }
    g.set(pivX, pivY, '#', 120, 128, 140, 8);

    // dust / crackle sparks when spinning
    if (spinning) for (let i = 0; i < 10; i++) {
      const a = h01(i * 7, (S.t * 9 | 0)) * 6.28, r = R * (0.35 + 0.6 * h01(i * 3 + 1, (S.t * 9 | 0)));
      if (h01(i, (S.t * 20 | 0)) > 0.6) g.set(CX + 2 * r * Math.cos(a + A), CY + r * Math.sin(a + A), '.', 180, 190, 210, 7);
    }
  }

  return { cols: COLS, rows: ROWS, still: 2.0, sim: true, frame, weight: 'bold',
    hint: 'drag to scratch · tap to lift the needle',
    bloom: { strength: 1.2, knee: 0.4, weights: [0.6, 1.0, 0.8, 0.5], exposure: 1.05, spread: 1.1 } };
})());
