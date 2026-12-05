/* "Flock" — a swarm that steers itself by three rules: separate, align, cohere.
   Move the pointer and the flock chases it; press and hold to scatter them instead. */
ASCII.register('boids', (() => {
  const { rng, clamp, mix } = ASCII.util;
  const COLS = 150, ROWS = 70, A = 0.5, LOOP = 1e9, NUM = 120;
  const r = rng(55);
  const DIRS = '>v<^';   // crude heading glyphs

  function frame(t0, g, I = ASCII.newInput(), S = {}) {
    let b = S.b;
    if (!b) { b = S.b = Array.from({ length: NUM }, () => ({ x: r() * COLS, y: r() * ROWS, vx: (r() * 2 - 1) * 10, vy: (r() * 2 - 1) * 10 })); }
    const dt = Math.min(I.dt, 0.05);
    const mx = I.over ? I.x : COLS / 2, my = I.over ? I.y : ROWS / 2;
    const repel = I.down;

    for (let i = 0; i < NUM; i++) {
      const me = b[i];
      let ax = 0, ay = 0, cxs = 0, cys = 0, avx = 0, avy = 0, n = 0;
      for (let j = 0; j < NUM; j++) {
        if (j === i) continue;
        const dx = (b[j].x - me.x) * A, dy = b[j].y - me.y, d2 = dx * dx + dy * dy;
        if (d2 > 64) continue;
        n++; cxs += b[j].x; cys += b[j].y; avx += b[j].vx; avy += b[j].vy;
        if (d2 < 7) { ax -= dx / (d2 + 0.1); ay -= dy / (d2 + 0.1); }   // separation
      }
      if (n) {
        ax += ((cxs / n - me.x) * A) * 0.02 + (avx / n - me.vx) * 0.05;   // cohesion + alignment
        ay += (cys / n - me.y) * 0.02 + (avy / n - me.vy) * 0.05;
      }
      // pointer attract / repel
      const px = (mx - me.x) * A, py = my - me.y, pd = Math.hypot(px, py) + 0.1;
      const pull = repel ? -2.4 : 0.9;
      ax += px / pd * pull; ay += py / pd * pull;
      me.vx += ax * dt * 8; me.vy += ay * dt * 8;
      const sp = Math.hypot(me.vx * A, me.vy); const MAX = 26;
      if (sp > MAX) { me.vx *= MAX / sp; me.vy *= MAX / sp; }
      me.x += me.vx * dt; me.y += me.vy * dt;
      if (me.x < 0) me.x += COLS; if (me.x >= COLS) me.x -= COLS;
      if (me.y < 0) me.y += ROWS; if (me.y >= ROWS) me.y -= ROWS;
      const ang = Math.atan2(me.vy, me.vx * A);
      const di = (Math.round(ang / (Math.PI / 2)) + 4) % 4;
      const sp01 = clamp(sp / MAX);
      const R = mix(120, 255, sp01), Gc = mix(210, 150, sp01), B = mix(255, 110, sp01);
      g.set(me.x, me.y, DIRS[di], R, Gc, B, 1);
    }
  }

  return { cols: COLS, rows: ROWS, loop: 30, still: 1.5, sim: true, frame, weight: 'bold', hint: 'move to lead them · hold to scatter',
    bloom: { strength: 0.9, knee: 0.4, weights: [0.5, 0.7, 0.6, 0.4], exposure: 1.0, spread: 1.0 } };
})());
