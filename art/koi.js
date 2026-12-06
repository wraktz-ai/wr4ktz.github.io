/* "Koi Pond" — koi gliding under a green pond, lily pads above, light rippling on the water.
   Drag to trail ripples across the surface; tap to drop food and watch the koi swarm to it. */
ASCII.register('koi', (() => {
  const { rng, clamp, mix, fbm } = ASCII.util;
  const COLS = 150, ROWS = 76, A = 0.5;
  const r = rng(55);
  const PAL = [[255, 120, 40], [255, 255, 255], [255, 180, 60], [230, 60, 40], [250, 230, 230]];
  const mk = (i) => ({ x: r() * COLS, y: r() * ROWS, a: r() * 6.28, sp: 7 + r() * 5, len: 7 + (r() * 4 | 0), col: PAL[i % PAL.length], wig: r() * 6.28 });
  const PADS = Array.from({ length: 4 }, () => ({ x: 14 + r() * (COLS - 28), y: 10 + r() * (ROWS - 20), r: 3 + r() * 2.2, fl: r() < 0.6 }));

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.koi ??= Array.from({ length: 9 }, (_, i) => mk(i)); S.food ??= []; S.rings ??= [];
    const dt = Math.min(I.dt, 0.05);
    for (const tp of I.taps) { S.food.push({ x: tp.x, y: tp.y, life: 10 }); S.rings.push({ x: tp.x, y: tp.y, t }); }
    if (I.down && I.over && (I.dx || I.dy)) { S.rings.push({ x: I.x, y: I.y, t }); if (S.rings.length > 40) S.rings.shift(); }

    // water: green depth with caustic shimmer + ripple rings
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      let caust = fbm(x * 0.09 + t * 0.3, y * 0.14 - t * 0.2, 3);
      let rip = 0;
      for (const rg of S.rings) { const age = t - rg.t; if (age < 0 || age > 2.2) continue; const d = Math.hypot((x - rg.x) * A, y - rg.y); rip += Math.cos(d * 0.8 - age * 6) * clamp(1 - age / 2.2) * clamp(1 - Math.abs(d - age * 16) / 6); }
      const v = clamp(caust * 0.45 + 0.24 + rip * 0.4);
      const R = mix(5, 28, v) + rip * 50, G = mix(26, 92, v) + rip * 45, B = mix(40, 106, v) + rip * 40;
      g.setI(y * COLS + x, ASCII.ramp(0.13 + v * 0.32), R, G, B);
    }
    // koi
    for (const k of S.koi) {
      // steer toward nearest food, else wander
      let tx = null, td = 1e9;
      for (const f of S.food) { const d = Math.hypot(f.x - k.x, f.y - k.y); if (d < td) { td = d; tx = f; } }
      if (tx) { const want = Math.atan2(tx.y - k.y, tx.x - k.x); k.a += Math.atan2(Math.sin(want - k.a), Math.cos(want - k.a)) * clamp(dt * 4); if (td < 3) { tx.life = 0; S.rings.push({ x: tx.x, y: tx.y, t }); } }
      else k.a += (fbm(k.x * 0.03, k.y * 0.03 + t * 0.2, 2) - 0.5) * 3 * dt * 6;
      const speed = k.sp * (tx ? 1.5 : 1);
      k.x += Math.cos(k.a) * speed * dt; k.y += Math.sin(k.a) * speed * dt;
      if (k.x < -k.len) k.x += COLS + k.len * 2; if (k.x > COLS + k.len) k.x -= COLS + k.len * 2;
      if (k.y < -k.len) k.y += ROWS + k.len * 2; if (k.y > ROWS + k.len) k.y -= ROWS + k.len * 2;
      k.wig += dt * 10;
      for (let s = 0; s < k.len; s++) {
        const f = s / k.len, back = k.a + Math.PI;
        const wig = Math.sin(k.wig - s * 0.9) * f * 1.6;
        const px = k.x + Math.cos(back) * s + Math.cos(back + 1.57) * wig;
        const py = k.y + Math.sin(back) * s + Math.sin(back + 1.57) * wig;
        const w = s === 0 ? 1 : s < k.len - 2 ? 0.85 : 0.4;   // head bright, tail thin
        const ch = s === 0 ? '◆' : s < k.len - 2 ? '●' : '·';
        const sh = 0.72 + 0.28 * w;
        g.set(px, py, ch, k.col[0] * sh, k.col[1] * sh, k.col[2] * sh, 3 + w);
        if (s < k.len - 2 && s > 0) { g.set(px + Math.cos(back + 1.57), py + Math.sin(back + 1.57), '·', k.col[0] * 0.5, k.col[1] * 0.5, k.col[2] * 0.5, 3); }
      }
    }
    S.food.forEach((f) => { f.life -= dt; }); S.food = S.food.filter((f) => f.life > 0);
    for (const f of S.food) g.set(f.x, f.y, '•', 240, 220, 120, 7);
    // lily pads float on top
    for (const p of PADS) {
      for (let a = 0; a < 6.28; a += 0.3) for (let rr = 0; rr < p.r; rr += 1.2) {
        const x = p.x + Math.cos(a) * rr, y = p.y + Math.sin(a) * rr * 0.9;
        const edge = rr > p.r - 1.5;
        g.set(x, y, edge ? '▒' : '▓', 12 + edge * 18, 52 + edge * 30, 24, 8);
      }
      // notch + flower
      g.set(p.x + p.r * 0.7, p.y - p.r * 0.5, '·', 10, 50, 20, 9);
      if (p.fl) { g.set(p.x, p.y, '✦', 255, 180, 210, 9); g.set(p.x, p.y - 1, '•', 255, 150, 190, 9); }
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 3, sim: true, frame, weight: 'bold',
    hint: 'drag to ripple the water · tap to feed the koi',
    bloom: { strength: 1.1, knee: 0.4, weights: [0.6, 0.8, 0.7, 0.5], exposure: 1.05, spread: 1.2 },
  };
})());
