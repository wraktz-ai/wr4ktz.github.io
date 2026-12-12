/* "Pong" — 1972, rebuilt in glyphs. Two AI paddles rally a ball that speeds up with every hit.
   Hover over the court to take the left paddle yourself; tap to serve a fresh ball. */
ASCII.register('pong', (() => {
  const { clamp } = ASCII.util;
  const COLS = 120, ROWS = 42, TOP = 2, BOT = ROWS - 2, PH = 7, LX = 4, RX = COLS - 5;
  const FONT = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001',
                '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];

  function serve(S, dir) {
    const a = (Math.random() - 0.5) * 0.9;
    S.bx = COLS / 2; S.by = (TOP + BOT) / 2; S.sp = 46;
    S.vx = Math.cos(a) * S.sp * dir; S.vy = Math.sin(a) * S.sp * 0.5;
    S.wait = 0.7; S.trail = [];
  }
  function init(S) {
    S.ly = S.ry = (TOP + BOT) / 2; S.sl = 0; S.sr = 0; S.hit = 0; S.err = [0, 0];
    serve(S, Math.random() < 0.5 ? -1 : 1);
  }
  // where will the ball cross column cx? (reflecting off walls)
  function predict(S, cx) {
    if ((cx - S.bx) * S.vx <= 0) return (TOP + BOT) / 2;
    const tt = (cx - S.bx) / S.vx; let y = S.by + S.vy * tt - TOP; const h = BOT - TOP - 1;
    y = ((y % (2 * h)) + 2 * h) % (2 * h); if (y > h) y = 2 * h - y;
    return y + TOP;
  }
  function digit(g, n, ox, oy, R, G, B) {
    const s = String(n);
    for (let k = 0; k < s.length; k++) {
      const f = FONT[+s[k]];
      for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (f[r * 3 + c] === '1') {
        g.set(ox + k * 8 + c * 2, oy + r, '#', R, G, B, 1); g.set(ox + k * 8 + c * 2 + 1, oy + r, '#', R, G, B, 1);
      }
    }
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.ly == null) init(S);
    const dt = Math.min(I.dt, 0.05);
    if (I.taps.length) serve(S, S.vx > 0 ? 1 : -1);

    // paddles
    const human = I.over && I.y >= 0;
    if (S.vx < 0 && Math.random() < dt * 0.8) S.err[0] = (Math.random() - 0.5) * 6;
    if (S.vx > 0 && Math.random() < dt * 0.8) S.err[1] = (Math.random() - 0.5) * 6;
    const tl = human ? I.y : (S.vx < 0 ? predict(S, LX + 1) + S.err[0] : (TOP + BOT) / 2);
    const tr = S.vx > 0 ? predict(S, RX - 1) + S.err[1] : (TOP + BOT) / 2;
    const mv = (cur, tgt, spd) => cur + clamp(tgt - cur, -spd * dt, spd * dt);
    S.ly = clamp(mv(S.ly, tl, human ? 400 : 34), TOP + PH / 2, BOT - PH / 2);
    S.ry = clamp(mv(S.ry, tr, 34), TOP + PH / 2, BOT - PH / 2);

    // ball
    if (S.wait > 0) S.wait -= dt;
    else {
      const sub = 4;
      for (let k = 0; k < sub; k++) {
        S.bx += S.vx * dt / sub; S.by += S.vy * dt / sub;
        if (S.by < TOP) { S.by = 2 * TOP - S.by; S.vy = Math.abs(S.vy); }
        if (S.by > BOT - 1) { S.by = 2 * (BOT - 1) - S.by; S.vy = -Math.abs(S.vy); }
        for (const [px, py, dir] of [[LX, S.ly, 1], [RX, S.ry, -1]]) {
          if (Math.sign(S.vx) === -dir && Math.abs(S.bx - px) < 1 && Math.abs(S.by - py) < PH / 2 + 0.6) {
            const off = (S.by - py) / (PH / 2);
            S.sp = Math.min(S.sp * 1.06, 120);
            const a = off * 0.85;
            S.vx = Math.cos(a) * S.sp * dir; S.vy = Math.sin(a) * S.sp * 0.5;
            S.bx = px + dir; S.hit = 1;
          }
        }
        if (S.bx < 0) { S.sr++; serve(S, 1); break; }
        if (S.bx > COLS) { S.sl++; serve(S, -1); break; }
      }
      S.trail.push([S.bx, S.by]); if (S.trail.length > 10) S.trail.shift();
    }
    if (S.sl > 9 || S.sr > 9) { S.sl = 0; S.sr = 0; }
    S.hit = Math.max(0, S.hit - dt * 4);

    // court
    for (let x = 0; x < COLS; x++) { g.set(x, TOP - 1, '=', 70, 90, 120, 0); g.set(x, BOT, '=', 70, 90, 120, 0); }
    for (let y = TOP; y < BOT; y++) if (y % 2 === 0) g.set(COLS >> 1, y, '|', 60, 80, 110, 0);
    digit(g, S.sl, (COLS >> 1) - 14, TOP + 2, 150, 200, 255);
    digit(g, S.sr, (COLS >> 1) + 8, TOP + 2, 255, 170, 140);

    // paddles
    for (const [px, py, R, G, B] of [[LX, S.ly, 120, 210, 255], [RX, S.ry, 255, 150, 120]]) {
      for (let k = -PH / 2 + 0.5; k < PH / 2; k++) {
        const y = Math.round(py + k);
        g.set(px, y, '#', R, G, B, 4); g.set(px + (px < COLS / 2 ? -1 : 1), y, '|', R * 0.5, G * 0.5, B * 0.5, 3);
      }
    }
    // trail + ball
    for (let i = 0; i < S.trail.length; i++) {
      const [x, y] = S.trail[i], k = i / S.trail.length;
      g.set(x, y, ASCII.ramp(0.2 + k * 0.4), 80 * k, 160 * k, 200 * k, 2);
    }
    if (S.wait <= 0 || (t * 6 | 0) % 2) {
      const w = 200 + 55 * S.hit;
      g.set(S.bx, S.by, '@', w, w, 255, 6); g.set(S.bx + 1, S.by, 'O', w * 0.7, w * 0.7, 230, 5);
    }
    if (human) g.set(1, Math.round(I.y), '>', 255, 255, 255, 6);
  }

  return { cols: COLS, rows: ROWS, still: 4, sim: true, frame, weight: 'bold', wide: true, hint: 'hover to take the left paddle · tap to serve',
    bloom: { strength: 1.25, knee: 0.38, weights: [0.6, 0.9, 0.8, 0.55], exposure: 1.1, spread: 1.15 } };
})());
