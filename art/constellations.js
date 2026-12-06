/* "Constellations" — a turning night sky, the great star patterns drawn in light:
   Orion, the Big Dipper, Cassiopeia, Cygnus and Lyra, stars twinkling throughout.
   Drag to wheel the sky; tap to light up the next constellation by name. */
ASCII.register('constellations', (() => {
  const { rng, clamp, mix } = ASCII.util;
  const COLS = 176, ROWS = 84, A = 0.5;
  const CX = COLS / 2, CY = ROWS / 2;
  const r = rng(7);
  const BG = Array.from({ length: 200 }, () => ({ x: r() * COLS, y: r() * ROWS, b: 0.25 + r() * 0.7 }));
  const CONS = [
    { name: 'ORION', at: [0.22, 0.55], sc: [30, 22], s: [[-.4, -.6], [.4, -.6], [-.15, .05], [0, 0], [.15, -.05], [-.35, .6], [.35, .6]], e: [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [5, 6]] },
    { name: 'BIG DIPPER', at: [0.72, 0.3], sc: [34, 20], s: [[-.5, -.1], [-.2, -.15], [0, -.05], [.2, 0], [.2, .3], [-.0, .35], [-.25, .2]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
    { name: 'CASSIOPEIA', at: [0.5, 0.16], sc: [26, 15], s: [[-.5, 0], [-.25, .3], [0, 0], [.25, .3], [.5, 0]], e: [[0, 1], [1, 2], [2, 3], [3, 4]] },
    { name: 'CYGNUS', at: [0.84, 0.64], sc: [24, 20], s: [[0, 0], [0, -.5], [0, .5], [-.45, .1], [.45, .1]], e: [[1, 0], [0, 2], [3, 0], [0, 4]] },
    { name: 'LYRA', at: [0.12, 0.26], sc: [18, 16], s: [[0, -.4], [-.15, 0], [.15, -.05], [.2, .3], [-.1, .35]], e: [[0, 1], [0, 2], [1, 2], [2, 3], [3, 4], [4, 1]] },
  ];
  const text = (g, x, y, str, R, G, B, z) => { for (let i = 0; i < str.length; i++) g.set(x + i, y, str[i], R, G, B, z); };

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.hi ??= 0; S.rot ??= 0; S.vel ??= 0.02;
    for (const _ of I.taps) S.hi = (S.hi + 1) % CONS.length;
    if (I.down && I.over) S.vel = clamp(-I.dx * 0.01, -1, 1); else S.vel = mix(S.vel, 0.02, 0.03);
    S.rot += S.vel * (Math.min(I.dt, 0.05));
    const co = Math.cos(S.rot), si = Math.sin(S.rot);
    const rotp = (px, py) => { const ax = (px - CX) * A, ay = py - CY; return [CX + (ax * co - ay * si) / A, CY + (ax * si + ay * co)]; };

    // background stars, twinkling and wheeling with the sky
    for (const s of BG) { const [px, py] = rotp(s.x, s.y); const tw = 0.45 + 0.55 * Math.sin(t * 2 + s.x * 0.3 + s.y); const v = s.b * (0.6 + tw * 0.6); g.set(px, py, s.b > 0.82 ? '✦' : '·', 180 * v + 20, 195 * v + 20, 235 * v + 25, 1); }

    CONS.forEach((C, ci) => {
      const hi = ci === S.hi;
      const pts = C.s.map(([lx, ly]) => rotp(C.at[0] * COLS + lx * C.sc[0], C.at[1] * ROWS + ly * C.sc[1]));
      // lines
      for (const [a, b] of C.e) {
        const [x0, y0] = pts[a], [x1, y1] = pts[b];
        const n = Math.max(2, Math.hypot((x1 - x0) * A, y1 - y0) | 0);
        for (let k = 0; k <= n; k++) { const f = k / n; const lv = hi ? 0.9 : 0.3; g.set(mix(x0, x1, f), mix(y0, y1, f), hi ? '─' : '·', (hi ? 90 : 60) * lv, (hi ? 200 : 90) * lv, (hi ? 255 : 150) * lv, hi ? 4 : 2); }
      }
      // stars of the constellation, brighter
      for (const [px, py] of pts) { const tw = 0.6 + 0.4 * Math.sin(t * 3 + px + py); const v = (hi ? 1 : 0.75) * tw; g.set(px, py, hi ? '★' : '✦', 230 * v + 25, 235 * v + 20, 255 * v, 6); }
      // name label under the highlighted one
      if (hi) { const cxp = pts.reduce((a, p) => a + p[0], 0) / pts.length, byp = Math.max(...pts.map((p) => p[1])); text(g, (cxp - C.name.length / 2) | 0, (byp + 2) | 0, C.name, 120, 220, 255, 7); }
    });
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, wide: true, frame, weight: 'bold',
    hint: 'drag to wheel the sky · tap to name the next constellation',
    bloom: { strength: 1.3, knee: 0.35, weights: [0.65, 0.9, 0.8, 0.6], exposure: 1.1, spread: 1.3 },
  };
})());
