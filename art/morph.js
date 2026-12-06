/* "Morph" — a cloud of points flowing between a sphere, a cube, a torus and a star,
   turning as it goes. Drag to rotate; tap to morph to the next shape. */
ASCII.register('morph', (() => {
  const { rng, clamp, mix, smooth } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 118, ROWS = 86, A = 0.5;
  const CX = COLS / 2, CY = ROWS / 2, SC = Math.min(CX * A, CY) * 0.78;
  const r = rng(99), N = 1000;
  const COLORS = [[120, 200, 255], [255, 170, 80], [255, 110, 200], [150, 255, 170]];
  // build N points for each shape (same index ↔ corresponding point)
  const sphere = [], cube = [], torus = [], star = [];
  for (let i = 0; i < N; i++) {
    const u = r(), v = r();
    const ph = Math.acos(2 * u - 1), th = 2 * Math.PI * v;
    sphere.push([Math.sin(ph) * Math.cos(th), Math.sin(ph) * Math.sin(th), Math.cos(ph)]);
    const fc = (r() * 6) | 0, a = r() * 2 - 1, b = r() * 2 - 1, s = [[1, a, b], [-1, a, b], [a, 1, b], [a, -1, b], [a, b, 1], [a, b, -1]][fc];
    cube.push(s);
    const tu = r() * 6.2832, tv = r() * 6.2832, R = 0.7, rr = 0.33;
    torus.push([(R + rr * Math.cos(tv)) * Math.cos(tu), rr * Math.sin(tv), (R + rr * Math.cos(tv)) * Math.sin(tu)]);
    const la = Math.acos(2 * r() - 1), lo = r() * 6.2832, spike = 0.6 + 0.6 * Math.pow(Math.abs(Math.sin(lo * 2.5)) * Math.abs(Math.cos(la * 2.5)), 0.5);
    star.push([Math.sin(la) * Math.cos(lo) * spike * 1.3, Math.cos(la) * spike * 1.3, Math.sin(la) * Math.sin(lo) * spike * 1.3]);
  }
  const SHAPES = [sphere, cube, torus, star];

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.ry ??= 0.4; S.rx ??= 0.3; S.vy ??= 0.4; S.a ??= 0; S.b ??= 1; S.mix ??= 0; S.auto ??= 0;
    const dt = Math.min(I.dt, 0.05);
    for (const _ of I.taps) S.auto = 2.5;                   // tap hurries the morph
    S.mix += dt * (0.25 + (S.auto > 0 ? 0.9 : 0)); S.auto = Math.max(0, S.auto - dt);
    if (S.mix >= 1) { S.mix = 0; S.a = S.b; S.b = (S.b + 1) % SHAPES.length; }
    if (I.down && I.over) { S.vy = clamp(-I.dx * 0.012, -2.5, 2.5); S.rx = clamp(S.rx + I.dy * 0.01, -1.2, 1.2); }
    else S.vy += (0.4 - S.vy) * 0.02;
    S.ry += S.vy * dt;
    const m = smooth(0, 1, S.mix), A0 = SHAPES[S.a], B0 = SHAPES[S.b], CA = COLORS[S.a], CB = COLORS[S.b];
    const cy = Math.cos(S.ry), sy = Math.sin(S.ry), cx = Math.cos(S.rx), sx = Math.sin(S.rx);

    for (let i = 0; i < N; i++) {
      const a = A0[i], b = B0[i];
      const x = mix(a[0], b[0], m), y = mix(a[1], b[1], m), z = mix(a[2], b[2], m);
      const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
      const depth = clamp((z2 + 1.6) / 3.2);
      const v = 0.35 + depth * 0.85;
      const R = mix(CA[0], CB[0], m), G = mix(CA[1], CB[1], m), B = mix(CA[2], CB[2], m);
      g.set(CX + x1 * SC / A, CY - y1 * SC, depth > 0.7 ? '●' : depth > 0.4 ? '•' : '·', R * v, G * v, B * v, z2);
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, frame, weight: 'bold',
    hint: 'drag to rotate · tap to morph',
    bloom: { strength: 1.2, knee: 0.38, weights: [0.6, 0.9, 0.8, 0.6], exposure: 1.05, spread: 1.25 },
  };
})());
