/* "Tetris" — an AI that never tires. Every piece is placed by weighing height, holes, bumpiness and
   cleared lines across all rotations and columns, then slid into place. Tap to hard-drop. */
ASCII.register('tetris', (() => {
  const W = 10, H = 20, BX = 3, BY = 2;
  const COLS = 50, ROWS = H + 4;
  const SHAPES = {
    I: [[0, 1], [1, 1], [2, 1], [3, 1]], O: [[1, 0], [2, 0], [1, 1], [2, 1]], T: [[1, 0], [0, 1], [1, 1], [2, 1]],
    S: [[1, 0], [2, 0], [0, 1], [1, 1]], Z: [[0, 0], [1, 0], [1, 1], [2, 1]], J: [[0, 0], [0, 1], [1, 1], [2, 1]], L: [[2, 0], [0, 1], [1, 1], [2, 1]],
  };
  const COLOR = { I: [80, 230, 255], O: [255, 225, 70], T: [200, 110, 255], S: [100, 255, 120], Z: [255, 80, 90], J: [80, 130, 255], L: [255, 160, 60] };
  const KEYS = Object.keys(SHAPES);

  function rot(cells, r) {
    let c = cells;
    for (let k = 0; k < r; k++) c = c.map(([x, y]) => [-y, x]);
    const mx = Math.min(...c.map((p) => p[0])), my = Math.min(...c.map((p) => p[1]));
    return c.map(([x, y]) => [x - mx, y - my]);
  }
  const ROT = {}; for (const k of KEYS) ROT[k] = [0, 1, 2, 3].map((r) => rot(SHAPES[k], r));

  const fits = (b, cells, px, py) => cells.every(([x, y]) => { const X = px + x, Y = py + y; return X >= 0 && X < W && Y < H && (Y < 0 || !b[Y * W + X]); });
  function dropY(b, cells, px) { let y = -2; if (!fits(b, cells, px, y)) return null; while (fits(b, cells, px, y + 1)) y++; return y; }

  function evaluate(b) {
    const hts = new Array(W).fill(0); let holes = 0;
    for (let x = 0; x < W; x++) { let seen = false; for (let y = 0; y < H; y++) { if (b[y * W + x]) { if (!seen) { hts[x] = H - y; seen = true; } } else if (seen) holes++; } }
    let agg = 0, bump = 0; for (let x = 0; x < W; x++) { agg += hts[x]; if (x) bump += Math.abs(hts[x] - hts[x - 1]); }
    return { agg, holes, bump, maxH: Math.max(...hts) };
  }
  function clearLines(b) {
    let n = 0;
    for (let y = H - 1; y >= 0; y--) {
      let full = true; for (let x = 0; x < W; x++) if (!b[y * W + x]) { full = false; break; }
      if (full) { n++; b.copyWithin(W, 0, y * W); b.fill(0, 0, W); y++; }
    }
    return n;
  }
  function plan(b, key) {
    let best = null;
    for (let r = 0; r < 4; r++) {
      const cells = ROT[key][r], wd = Math.max(...cells.map((p) => p[0])) + 1;
      for (let px = 0; px + wd <= W; px++) {
        const py = dropY(b, cells, px); if (py == null) continue;
        const nb = b.slice(); let over = false;
        for (const [x, y] of cells) { if (py + y < 0) over = true; else nb[(py + y) * W + px + x] = 1; }
        if (over) continue;
        const lines = clearLines(nb), e = evaluate(nb);
        const s = -0.51 * e.agg + 0.76 * lines - 0.36 * e.holes - 0.18 * e.bump;
        if (!best || s > best.s) best = { s, r, px };
      }
    }
    return best;
  }

  function bag(S) { if (!S.bag.length) { S.bag = KEYS.slice(); for (let i = S.bag.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [S.bag[i], S.bag[j]] = [S.bag[j], S.bag[i]]; } } return S.bag.pop(); }
  function spawn(S) {
    S.key = S.next || bag(S); S.next = bag(S);
    S.r = 0; S.px = 3; S.py = -2; S.fall = 0; S.move = 0;
    S.target = plan(S.b, S.key);
    if (!S.target || !fits(S.b, ROT[S.key][0], S.px, S.py)) { S.over = 1; }
  }
  function init(S) { S.b = new Uint8Array(W * H); S.col = new Uint8Array(W * H); S.bag = []; S.next = null; S.lines = 0; S.score = 0; S.flash = []; S.over = 0; spawn(S); }

  function lock(S) {
    const cells = ROT[S.key][S.r], ci = KEYS.indexOf(S.key) + 1;
    for (const [x, y] of cells) if (S.py + y >= 0) { S.b[(S.py + y) * W + S.px + x] = 1; S.col[(S.py + y) * W + S.px + x] = ci; }
    // find full rows for flash, then clear (colors move with blocks)
    const full = [];
    for (let y = 0; y < H; y++) { let f = true; for (let x = 0; x < W; x++) if (!S.b[y * W + x]) { f = false; break; } if (f) full.push(y); }
    if (full.length) {
      S.flash = full.map((y) => [y, 0.35]);
      for (const y of full) { S.b.copyWithin(W, 0, y * W); S.b.fill(0, 0, W); S.col.copyWithin(W, 0, y * W); S.col.fill(0, 0, W); }
      S.lines += full.length; S.score += [0, 100, 300, 500, 800][full.length];
    }
    if (S.lines >= 300) { init(S); return; }
    spawn(S);
  }

  function cell(g, x, y, R, G, B, z, ghost) {
    const sx = BX + x * 2, sy = BY + y;
    if (ghost) { g.set(sx, sy, '.', R * 0.35, G * 0.35, B * 0.35, z); g.set(sx + 1, sy, '.', R * 0.35, G * 0.35, B * 0.35, z); return; }
    g.set(sx, sy, '[', R, G, B, z); g.set(sx + 1, sy, ']', R * 0.85, G * 0.85, B * 0.85, z);
  }
  function txt(g, x, y, s, R, G, B) { for (let i = 0; i < s.length; i++) g.set(x + i, y, s[i], R, G, B, 6); }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (!S.b) init(S);
    const dt = Math.min(I.dt, 0.1);
    if (S.over) { S.over += dt; if (S.over > 2) init(S); }
    else {
      // slide toward plan, then fall
      S.move += dt;
      while (S.move > 0.028 && S.target) {
        S.move -= 0.028;
        if (S.r !== S.target.r && fits(S.b, ROT[S.key][(S.r + 1) % 4], S.px, S.py)) S.r = (S.r + 1) % 4;
        else if (S.px < S.target.px && fits(S.b, ROT[S.key][S.r], S.px + 1, S.py)) S.px++;
        else if (S.px > S.target.px && fits(S.b, ROT[S.key][S.r], S.px - 1, S.py)) S.px--;
        else break;
      }
      const aligned = S.target && S.r === S.target.r && S.px === S.target.px;
      if (I.taps.length || S.hard) { S.hard = 0; const y = dropY(S.b, ROT[S.key][S.r], S.px); if (y != null) S.py = y; lock(S); }
      else {
        S.fall += dt * (aligned ? 40 : 6);
        while (S.fall >= 1) {
          S.fall -= 1;
          if (fits(S.b, ROT[S.key][S.r], S.px, S.py + 1)) S.py++; else { lock(S); break; }
        }
      }
    }

    // well
    for (let y = BY; y <= BY + H; y++) { g.set(BX - 1, y, '|', 90, 110, 150, 1); g.set(BX + W * 2, y, '|', 90, 110, 150, 1); }
    for (let x = BX - 1; x <= BX + W * 2; x++) g.set(x, BY + H, '=', 90, 110, 150, 1);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!S.b[y * W + x] && x % 2 === 0) g.set(BX + x * 2 + 1, BY + y, '.', 26, 30, 44, 0);
    // stack
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (S.b[y * W + x]) {
      const [R, G, B] = COLOR[KEYS[S.col[y * W + x] - 1] || 'I'];
      const dim = S.over ? 0.35 : 1;
      cell(g, x, y, R * dim, G * dim, B * dim, 3);
    }
    // flashing cleared rows
    S.flash = S.flash.filter((f) => (f[1] -= dt) > 0);
    for (const [y, k] of S.flash) for (let x = 0; x < W * 2; x++) g.set(BX + x, BY + y, '=', 255, 255, 255 * k * 3, 7);
    // active piece + ghost
    if (!S.over) {
      const cells = ROT[S.key][S.r], [R, G, B] = COLOR[S.key];
      const gy = dropY(S.b, cells, S.px);
      if (gy != null) for (const [x, y] of cells) if (gy + y >= 0) cell(g, S.px + x, gy + y, R, G, B, 2, true);
      for (const [x, y] of cells) if (S.py + y >= 0) cell(g, S.px + x, S.py + y, R, G, B, 5);
    }
    // side panel
    const PX = BX + W * 2 + 4;
    txt(g, PX, BY, 'NEXT', 170, 180, 220);
    const [nR, nG, nB] = COLOR[S.next];
    for (const [x, y] of ROT[S.next][0]) { g.set(PX + x * 2, BY + 2 + y, '[', nR, nG, nB, 5); g.set(PX + x * 2 + 1, BY + 2 + y, ']', nR, nG, nB, 5); }
    txt(g, PX, BY + 6, 'LINES', 170, 180, 220); txt(g, PX, BY + 7, String(S.lines).padStart(5, '0'), 255, 255, 255);
    txt(g, PX, BY + 9, 'SCORE', 170, 180, 220); txt(g, PX, BY + 10, String(S.score).padStart(6, '0'), 255, 225, 120);
    txt(g, PX, BY + 12, 'LEVEL', 170, 180, 220); txt(g, PX, BY + 13, String(1 + (S.lines / 10 | 0)).padStart(2, '0'), 140, 255, 170);
    if (S.over) txt(g, BX + 5, BY + (H >> 1), 'GAME OVER', 255, 90, 90);
  }

  return { cols: COLS, rows: ROWS, still: 20, sim: true, frame, weight: 'bold', hint: 'tap to hard-drop',
    bloom: { strength: 1.15, knee: 0.42, weights: [0.55, 0.85, 0.75, 0.5], exposure: 1.08, spread: 1.1 } };
})());
