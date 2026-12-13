/* "Pinball" — a steel ball loose on a table, cracking off bumpers that flash and rack up the score,
   two flippers guarding the drain. Tap (or drag) to fire the flippers; the ball relaunches itself. */
ASCII.register('pinball', (() => {
  const { clamp, mix, h01 } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 80, ROWS = 56;
  const WP = COLS / 2, HP = ROWS;                        // physics space (x in units; draw x*2)
  const R = 1.5, GRAV = 40;
  const BUMP = [{ x: WP * 0.5, y: 16, r: 4 }, { x: WP * 0.3, y: 26, r: 3.3 }, { x: WP * 0.7, y: 26, r: 3.3 }];
  const PIV_L = { x: WP * 0.32, y: HP - 7 }, PIV_R = { x: WP * 0.68, y: HP - 7 }, FLEN = 7;

  function reset(S) { S.bx = WP - 2; S.by = 10; S.vx = (Math.random() - 0.5) * 6; S.vy = 0; }
  function init(S) { S.t = 0; S.score = 0; S.flip = 0; reset(S); BUMP.forEach(b => b.flash = 0); }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.t == null) init(S);
    const dt = Math.min(I.dt, 0.05); S.t += dt;
    if (I.taps.length || I.down) S.flip = 1;
    S.flip = Math.max(0, S.flip - dt * 4);
    const active = S.flip > 0.3;

    // integrate (substeps for stability)
    const steps = 3, h = dt / steps;
    for (let s = 0; s < steps; s++) {
      S.vy += GRAV * h; S.bx += S.vx * h; S.by += S.vy * h;
      // walls
      if (S.bx < R) { S.bx = R; S.vx = Math.abs(S.vx) * 0.9; }
      if (S.bx > WP - R) { S.bx = WP - R; S.vx = -Math.abs(S.vx) * 0.9; }
      if (S.by < R + 2) { S.by = R + 2; S.vy = Math.abs(S.vy) * 0.9; }
      // bumpers
      for (const b of BUMP) {
        const dx = S.bx - b.x, dy = S.by - b.y, d = Math.hypot(dx, dy);
        if (d < b.r + R) {
          const nx = dx / (d || 1), ny = dy / (d || 1);
          S.bx = b.x + nx * (b.r + R); S.by = b.y + ny * (b.r + R);
          const dot = S.vx * nx + S.vy * ny;
          S.vx = (S.vx - 2 * dot * nx) * 1.04 + nx * 6; S.vy = (S.vy - 2 * dot * ny) * 1.04 + ny * 6;
          b.flash = 1; S.score += 10;
        }
      }
      // flippers: bounce in the bottom zone
      if (S.by > HP - 9 && S.vy > 0) {
        const onLeft = S.bx < WP * 0.5, piv = onLeft ? PIV_L : PIV_R;
        if (S.bx > WP * 0.16 && S.bx < WP * 0.84) {
          const surf = piv.y - (active ? 3 : 0);
          if (S.by > surf - R) {
            S.by = surf - R;
            S.vy = -Math.abs(S.vy) * 0.85 - (active ? 26 : 7);
            S.vx += (onLeft ? 1 : -1) * (active ? 10 : 3);   // kick toward centre-up
          }
        }
      }
      // drain
      if (S.by > HP + 2) { reset(S); }
    }
    for (const b of BUMP) b.flash = Math.max(0, b.flash - dt * 3);

    // ---- draw ----
    // border
    for (let x = 0; x < COLS; x++) { g.set(x, 1, '=', 90, 100, 130, 3); }
    for (let y = 1; y < ROWS; y++) { g.set(0, y, '|', 90, 100, 130, 3); g.set(COLS - 1, y, '|', 90, 100, 130, 3); }
    // bumpers
    for (const b of BUMP) {
      const fl = b.flash;
      for (let yy = -b.r - 1; yy <= b.r + 1; yy++) for (let xx = -(b.r + 1) * 2; xx <= (b.r + 1) * 2; xx++) {
        const d = Math.hypot(xx / 2, yy); if (d > b.r) continue;
        const v = clamp(0.4 + 0.5 * (1 - d / b.r) + fl);
        g.set(b.x * 2 + xx, b.y + yy, d > b.r - 1 ? 'O' : ramp(0.4 + v * 0.4), mix(60, 255, v), mix(120, 220, v) * (1 - 0.3 * fl) + fl * 60, mix(200, 120, v), 5);
      }
    }
    // flippers
    for (const [piv, dir] of [[PIV_L, 1], [PIV_R, -1]]) {
      const ang = (active ? -0.5 : 0.5) * dir;              // up when active
      for (let k = 0; k <= FLEN; k++) {
        const fx = piv.x + dir * k * Math.cos(ang), fy = piv.y + k * Math.sin(ang) * 0.5 + (active ? -k * 0.3 : k * 0.2);
        g.set(fx * 2, fy, '#', active ? 255 : 180, active ? 220 : 150, 120, 6);
      }
      g.set(piv.x * 2, piv.y, 'O', 150, 150, 170, 6);
    }
    // ball with a highlight
    for (let yy = -1; yy <= 1; yy++) for (let xx = -2; xx <= 2; xx++) { const d = Math.hypot(xx / 2, yy); if (d > 1.3) continue; const spec = clamp(1 - Math.hypot((xx + 0.6) / 2, yy + 0.4) / 1.2); g.set(S.bx * 2 + xx, S.by + yy, spec > 0.6 ? '@' : '#', mix(150, 255, spec), mix(155, 255, spec), mix(175, 255, spec), 8); }
    // score
    const txt = 'SCORE ' + String(S.score).padStart(5, '0');
    for (let i = 0; i < txt.length; i++) g.set(3 + i, 3, txt[i], 120, 200, 255, 5);
  }

  return { cols: COLS, rows: ROWS, still: 1.0, sim: true, frame, weight: 'bold',
    hint: 'tap to fire the flippers',
    bloom: { strength: 1.4, knee: 0.3, weights: [0.7, 1.0, 0.9, 0.6], exposure: 1.1, spread: 1.25 } };
})());
