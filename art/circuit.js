/* "Circuit" — a printed board of traces and solder pads with signal pulses racing along
   the copper, lighting pads as they arrive and branching onward, past a few chips.
   Tap near a pad to inject a pulse of your own. */
ASCII.register('circuit', (() => {
  const { rng, clamp, mix } = ASCII.util;
  const COLS = 166, ROWS = 84, A = 0.5;
  const r = rng(512);
  const NX = 11, NY = 7, MX = 12, MY = 11, OX = 10, OY = 7;
  const nodes = [];
  for (let gy = 0; gy < NY; gy++) for (let gx = 0; gx < NX; gx++) nodes.push({ x: OX + gx * MX, y: OY + gy * MY, gx, gy, edges: [] });
  const at = (gx, gy) => (gx >= 0 && gx < NX && gy >= 0 && gy < NY) ? gy * NX + gx : -1;
  const edges = [];
  const addEdge = (ai, bi) => {
    const a = nodes[ai], b = nodes[bi], cells = [], corners = [];
    if (a.y === b.y) { for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) cells.push([x, a.y, '─']); }
    else if (a.x === b.x) { for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++) cells.push([a.x, y, '│']); }
    else { for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) cells.push([x, a.y, '─']); cells.push([b.x, a.y, '+']); for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++) cells.push([b.x, y, '│']); }
    const e = { a: ai, b: bi, cells }; edges.push(e); a.edges.push(edges.length - 1); b.edges.push(edges.length - 1);
  };
  for (let gy = 0; gy < NY; gy++) for (let gx = 0; gx < NX; gx++) { const i = at(gx, gy); if (gx < NX - 1 && r() < 0.72) addEdge(i, at(gx + 1, gy)); if (gy < NY - 1 && r() < 0.72) addEdge(i, at(gx, gy + 1)); if (gx < NX - 1 && gy < NY - 1 && r() < 0.18) addEdge(i, at(gx + 1, gy + 1)); }
  const CHIPS = [{ gx: 2, gy: 1, w: 3, h: 2 }, { gx: 7, gy: 4, w: 2, h: 2 }, { gx: 5, gy: 2, w: 2, h: 1 }];

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.sig ??= []; S.flash ??= {}; S.next ??= 0;
    const dt = Math.min(I.dt, 0.05);
    const launch = (ni) => { const n = nodes[ni]; if (!n.edges.length) return; const ei = n.edges[(r() * n.edges.length) | 0]; const e = edges[ei]; S.sig.push({ e: ei, fwd: e.a === ni, p: 0, sp: 0.5 + r() * 0.7, c: [60 + r() * 60, 200 + r() * 55, 150 + r() * 60] }); };
    for (const tp of I.taps) { let best = 0, bd = 1e9; nodes.forEach((n, i) => { const d = Math.hypot((n.x - tp.x) * A, n.y - tp.y); if (d < bd) { bd = d; best = i; } }); S.flash[best] = 1; for (const ei of nodes[best].edges) { const e = edges[ei]; S.sig.push({ e: ei, fwd: e.a === best, p: 0, sp: 0.6 + r() * 0.6, c: [255, 230, 120] }); } }
    S.next -= dt; if (S.next <= 0 && S.sig.length < 40) { S.next = 0.25 + r() * 0.4; launch((r() * nodes.length) | 0); }

    // board substrate
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) g.setI(y * COLS + x, ASCII.gi('·'), 6, 16, 12);
    // traces (copper)
    for (const e of edges) for (const [x, y, ch] of e.cells) g.set(x, y, ch, 34, 112, 74, 2);
    // signals
    const live = [];
    for (const s of S.sig) {
      s.p += s.sp * dt;
      const e = edges[s.e], cells = e.cells, N = cells.length;
      const idx = (s.fwd ? s.p : 1 - s.p) * (N - 1);
      for (let k = 0; k < N; k++) { const d = Math.abs(k - idx); if (d > 4) continue; const v = clamp(1 - d / 4); const [x, y, ch] = cells[k]; g.set(x, y, ch, s.c[0] * v + 20, s.c[1] * v + 30, s.c[2] * v + 20, 3 + v); }
      if (s.p >= 1) { const tgt = s.fwd ? e.b : e.a; S.flash[tgt] = 1; if (S.sig.length + live.length < 46 && r() < 0.85) { const nn = nodes[tgt], opts = nn.edges.filter((x) => x !== s.e); if (opts.length) { const ei = opts[(r() * opts.length) | 0], ne = edges[ei]; live.push({ e: ei, fwd: ne.a === tgt, p: 0, sp: s.sp, c: s.c }); } } }
      else live.push(s);
    }
    S.sig = live;
    // pads (nodes), flashing when a signal arrives
    for (let i = 0; i < nodes.length; i++) { const n = nodes[i]; const f = S.flash[i] || 0; S.flash[i] = Math.max(0, f - dt * 1.5); const v = 0.3 + f; g.set(n.x, n.y, f > 0.3 ? '◆' : '◇', 60 * v + 20, 200 * v + 20, 150 * v + 20, 5); }
    // chips
    for (const c of CHIPS) { const x0 = OX + c.gx * MX - 2, y0 = OY + c.gy * MY - 1, w = c.w * MX, h = c.h * MY;
      for (let x = x0; x <= x0 + w; x++) for (let y = y0; y <= y0 + h; y++) { const edge = x === x0 || x === x0 + w || y === y0 || y === y0 + h; g.set(x, y, edge ? '▓' : '█', edge ? 50 : 18, edge ? 60 : 24, edge ? 70 : 30, 6); }
      for (let x = x0 + 1; x < x0 + w; x += 2) { g.set(x, y0 - 1, '│', 120, 150, 90, 6); g.set(x, y0 + h + 1, '│', 120, 150, 90, 6); }       // pins
      g.set(x0 + 1, y0 + 1, '●', 180, 200, 120, 7);
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, sim: true, wide: true, frame, weight: 'bold',
    hint: 'tap near a pad to inject a pulse',
    bloom: { strength: 1.3, knee: 0.34, weights: [0.6, 0.9, 0.8, 0.6], exposure: 1.1, spread: 1.25 },
  };
})());
