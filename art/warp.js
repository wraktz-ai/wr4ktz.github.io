/* "Warp" — flying through a starfield at relativistic speed.
   Move the pointer to steer; press and hold to jump to light speed and streak the stars. */
ASCII.register('warp', (() => {
  const { rng, clamp, mix } = ASCII.util;
  const COLS = 150, ROWS = 70, A = 0.5, LOOP = 1e9, NUM = 460;
  const CX = COLS / 2, CY = ROWS / 2;
  const r = rng(99);
  const field = Array.from({ length: NUM }, () => ({ x: (r() * 2 - 1), y: (r() * 2 - 1), z: r(), c: r() }));

  function frame(t0, g, I = ASCII.newInput(), S = {}) {
    S.sp ??= 0.2; S.cx ??= 0; S.cy ??= 0;
    const target = I.down ? 2.4 : 0.55;
    S.sp += (target - S.sp) * (1 - Math.pow(0.02, Math.min(I.dt, 0.05)));
    const tx = I.over ? (I.nx - 0.5) * 0.9 : 0, ty = I.over ? (I.ny - 0.5) * 0.9 : 0;
    S.cx += (tx - S.cx) * (1 - Math.pow(0.1, I.dt)); S.cy += (ty - S.cy) * (1 - Math.pow(0.1, I.dt));
    const dt = Math.min(I.dt, 0.05);

    const FX = COLS * 0.46, FY = ROWS * 0.46;
    const px = S.cx, py = S.cy;
    const proj = (sx, sy, z) => [CX + (sx / z - px) * FX, CY + (sy / z - py) * FY];
    for (const s of field) {
      const zPrev = s.z;
      s.z -= S.sp * dt;
      if (s.z <= 0.03) { s.x = r() * 2 - 1; s.y = r() * 2 - 1; s.z = 1; s.c = r(); continue; }
      const [x1, y1] = proj(s.x, s.y, s.z);
      if (x1 < -4 || y1 < -4 || x1 >= COLS + 4 || y1 >= ROWS + 4) continue;
      const [x0, y0] = proj(s.x, s.y, Math.min(1, zPrev + S.sp * dt * 2));   // where it was → streak tail
      const near = clamp(1 - s.z);
      const R = mix(255, 180, s.c), Gc = mix(220, 215, s.c), B = mix(160, 255, s.c);
      const steps = Math.max(1, Math.round(Math.hypot((x1 - x0) * A, y1 - y0)));
      for (let k = 0; k <= steps; k++) {
        const f = k / steps, b = (0.35 + 0.65 * f) * (0.5 + 0.5 * near);
        g.set(mix(x0, x1, f), mix(y0, y1, f), k === steps ? (near > 0.5 ? '@' : '*') : '.', R * b, Gc * b, B * b, near);
      }
    }
  }

  return { cols: COLS, rows: ROWS, loop: 30, still: 1, frame, weight: 'bold', hint: 'move to steer · hold for light speed',
    bloom: { strength: 1.3, knee: 0.35, weights: [0.6, 0.9, 0.85, 0.6], exposure: 1.05, spread: 1.25 } };
})());
