/* "Snake" — the arcade classic, playing itself. A pathfinding snake hunts food across a neon board,
   checking every move so it never boxes itself in. Tap anywhere to drop extra food. */
ASCII.register('snake', (() => {
  const { clamp } = ASCII.util;
  const BW = 36, BH = 26;                 // logical board (each cell = 2 columns wide)
  const COLS = BW * 2 + 4, ROWS = BH + 4;
  const OX = 2, OY = 3;
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const STEP = 1 / 22;

  function reset(S) {
    const cx = BW >> 2, cy = BH >> 1;
    S.body = []; for (let i = 0; i < 9; i++) S.body.push([cx + 4 - i, cy]);
    S.food = [];
    S.acc = 0; S.dead = 0; S.score = 0; S.flash = 0;
    addFood(S); addFood(S); addFood(S);
  }
  function occupied(S) {
    const o = new Uint8Array(BW * BH);
    for (const [x, y] of S.body) o[y * BW + x] = 1;
    return o;
  }
  function addFood(S, fx, fy) {
    const o = occupied(S);
    for (const f of S.food) o[f[1] * BW + f[0]] = 2;
    if (fx != null && fx >= 0 && fy >= 0 && fx < BW && fy < BH && !o[fy * BW + fx]) { S.food.push([fx, fy, 0]); return; }
    for (let k = 0; k < 400; k++) {
      const x = (Math.random() * BW) | 0, y = (Math.random() * BH) | 0;
      if (!o[y * BW + x]) { S.food.push([x, y, 0]); return; }
    }
  }
  // flood-fill area reachable from (x,y) given occupancy
  function area(o, x, y, cap) {
    if (x < 0 || y < 0 || x >= BW || y >= BH || o[y * BW + x]) return 0;
    const seen = new Uint8Array(BW * BH), st = [y * BW + x]; seen[st[0]] = 1; let n = 0;
    while (st.length && n < cap) {
      const i = st.pop(); n++;
      const ix = i % BW, iy = (i / BW) | 0;
      for (const [dx, dy] of DIRS) {
        const nx = ix + dx, ny = iy + dy;
        if (nx < 0 || ny < 0 || nx >= BW || ny >= BH) continue;
        const j = ny * BW + nx;
        if (!seen[j] && !o[j]) { seen[j] = 1; st.push(j); }
      }
    }
    return n;
  }
  // BFS first step toward nearest food
  function bfsStep(S, o) {
    const [hx, hy] = S.body[0];
    const prev = new Int32Array(BW * BH).fill(-1), start = hy * BW + hx;
    const goal = new Uint8Array(BW * BH);
    for (const f of S.food) goal[f[1] * BW + f[0]] = 1;
    const q = [start]; prev[start] = start;
    for (let qi = 0; qi < q.length; qi++) {
      const i = q[qi];
      if (goal[i]) { let c = i; while (prev[c] !== start) c = prev[c]; return [c % BW - hx, ((c / BW) | 0) - hy]; }
      const ix = i % BW, iy = (i / BW) | 0;
      for (const [dx, dy] of DIRS) {
        const nx = ix + dx, ny = iy + dy;
        if (nx < 0 || ny < 0 || nx >= BW || ny >= BH) continue;
        const j = ny * BW + nx;
        if (prev[j] === -1 && !o[j]) { prev[j] = i; q.push(j); }
      }
    }
    return null;
  }
  function step(S) {
    const o = occupied(S);
    const tail = S.body[S.body.length - 1];
    o[tail[1] * BW + tail[0]] = 0;             // tail moves away this tick
    const [hx, hy] = S.body[0];
    const need = S.body.length;
    let mv = bfsStep(S, o);
    if (mv && area(o, hx + mv[0], hy + mv[1], need + 2) < need) mv = null;
    if (!mv) {                                 // survival mode: most open neighbour
      let best = -1;
      for (const d of DIRS) { const a = area(o, hx + d[0], hy + d[1], BW * BH); if (a > best) { best = a; mv = d; } }
      if (best <= 0) { S.dead = 1; return; }
    }
    const nh = [hx + mv[0], hy + mv[1]];
    S.body.unshift(nh);
    const fi = S.food.findIndex((f) => f[0] === nh[0] && f[1] === nh[1]);
    if (fi >= 0) {
      S.food.splice(fi, 1); S.score += 10; S.flash = 1;
      if (S.food.length < 3) addFood(S);
    } else S.body.pop();
    if (S.body.length > BW * BH * 0.45) S.dead = 1;     // board's full: start a fresh round
  }

  function txt(g, x, y, s, r, gg, b, z = 6) { for (let i = 0; i < s.length; i++) g.set(x + i, y, s[i], r, gg, b, z); }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (!S.body) reset(S);
    for (const tp of I.taps) addFood(S, ((tp.x - OX) / 2) | 0, (tp.y - OY) | 0);
    if (S.dead) { S.dead += I.dt * 1.4; if (S.dead > 2.2) reset(S); }
    else { S.acc += Math.min(I.dt, 0.1); let n = 0; while (S.acc >= STEP && n++ < 6 && !S.dead) { S.acc -= STEP; step(S); } }
    S.flash = Math.max(0, S.flash - I.dt * 3);

    // frame + grid
    for (let x = 0; x < COLS; x++) { g.set(x, OY - 1, '-', 40, 120, 90, 1); g.set(x, OY + BH, '-', 40, 120, 90, 1); }
    for (let y = OY - 1; y <= OY + BH; y++) { g.set(0, y, '|', 40, 120, 90, 1); g.set(COLS - 1, y, '|', 40, 120, 90, 1); }
    for (const [cx, cy] of [[0, OY - 1], [COLS - 1, OY - 1], [0, OY + BH], [COLS - 1, OY + BH]]) g.set(cx, cy, '+', 80, 200, 150, 2);
    for (let y = 0; y < BH; y += 2) for (let x = 0; x < BW; x += 2) g.set(OX + x * 2, OY + y, '.', 22, 44, 38, 0);
    const best = Math.max(S.best || 0, S.score); S.best = best;
    txt(g, 2, 1, `SCORE ${String(S.score).padStart(5, '0')}`, 120, 255, 190);
    txt(g, COLS - 13, 1, `HI ${String(best).padStart(5, '0')}`, 255, 210, 120);
    txt(g, (COLS >> 1) - 5, 1, `LEN ${S.body.length}`, 90, 170, 140);

    // food
    for (const f of S.food) {
      f[2] += I.dt;
      const p = 0.6 + 0.4 * Math.sin(f[2] * 8 + t * 2);
      const x = OX + f[0] * 2, y = OY + f[1];
      g.set(x, y, '@', 255, 60 + 80 * p, 90 * p, 5); g.set(x + 1, y, '*', 255 * p, 90 * p, 60, 5);
    }
    // snake
    const n = S.body.length, fade = S.dead ? clamp(1 - S.dead / 2) : 1;
    for (let i = n - 1; i >= 0; i--) {
      const [bx, by] = S.body[i], k = i / Math.max(1, n - 1);
      const x = OX + bx * 2, y = OY + by;
      const fl = S.flash * (1 - k);
      let R = (60 + 120 * fl + (S.dead ? 200 : 0)) * fade + (1 - fade) * 40;
      let G = (255 - 120 * k) * fade, B = (150 + 80 * k + 100 * fl) * fade;
      if (i === 0) { g.set(x, y, '(', 230 * fade + 25, 255 * fade, 235 * fade, 7); g.set(x + 1, y, ')', 230 * fade + 25, 255 * fade, 235 * fade, 7); continue; }
      g.set(x, y, '[', R, G, B, 4); g.set(x + 1, y, ']', R * 0.85, G * 0.85, B * 0.85, 4);
    }
    if (S.dead) txt(g, (COLS >> 1) - 5, OY + (BH >> 1), 'GAME  OVER', 255, 90, 90, 9);
  }

  return { cols: COLS, rows: ROWS, still: 9, sim: true, frame, weight: 'bold', hint: 'tap to drop food',
    bloom: { strength: 1.2, knee: 0.4, weights: [0.6, 0.9, 0.8, 0.55], exposure: 1.1, spread: 1.15 } };
})());
